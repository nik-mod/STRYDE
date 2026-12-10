import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { accountDestination, googleConfig, googleCookieOptions, googleVerifierCookie } from "@/lib/google-oauth";
import { loginGoogleCustomer } from "@/lib/customer";
import { CommerceError } from "@/lib/medusa";

const exchangeResult = z.object({
  access_token: z.string().min(1).max(8192),
  user: z.object({
    email: z.email().max(254),
    user_metadata: z.object({
      given_name: z.string().optional(),
      family_name: z.string().optional(),
      full_name: z.string().optional(),
    }).optional(),
  }),
});

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const jar = await cookies();
  const [verifier, destination] = (jar.get(googleVerifierCookie)?.value ?? "").split(":");
  const next = accountDestination(destination);
  const code = query.get("code");

  function finish(error?: string) {
    const location = error ? `/account?google=${error}` : next;
    // Same-origin relative destination, including when the app is behind a proxy.
    const response = new NextResponse(null, {
      status: 303,
      headers: { Location: location, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
    response.cookies.set(googleVerifierCookie, "", { ...googleCookieOptions(), maxAge: 0 });
    return response;
  }

  if (query.has("error")) return finish(query.get("error") === "access_denied" ? "cancelled" : "unavailable");
  if (!code || code.length > 2048 || !verifier || !/^[\w-]{43}$/.test(verifier)) return finish("expired");

  try {
    const config = googleConfig();
    if (!config) return finish("unavailable");
    const exchange = await fetch(new URL("/auth/v1/token?grant_type=pkce", config.url), {
      method: "POST",
      headers: { apikey: config.key, "Content-Type": "application/json" },
      body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!exchange.ok) return finish(exchange.status >= 500 ? "unavailable" : "expired");

    const { access_token, user } = exchangeResult.parse(await exchange.json());
    const metadata = user.user_metadata;
    const names = metadata?.full_name?.trim().split(/\s+/) ?? [];
    await loginGoogleCustomer(access_token, {
      email: user.email.toLowerCase(),
      first_name: (metadata?.given_name?.trim() || names[0])?.slice(0, 100),
      last_name: (metadata?.family_name?.trim() || names.slice(1).join(" ") || undefined)?.slice(0, 100),
    });
    return finish();
  } catch (error) {
    return finish(error instanceof CommerceError && error.status === 409 ? "existing" : "unavailable");
  }
}
