import { NextResponse } from "next/server";
import { z } from "zod";
import { beginGoogleOAuth, googleConfig, googleCookieOptions, googleVerifierCookie } from "@/lib/google-oauth";
import { body, guardMutation, RequestError } from "@/lib/security";

const unavailable = "Google sign-in is temporarily unavailable.";
const providerSettings = z.object({ external: z.object({ google: z.boolean() }) });

export async function POST(request: Request) {
  try {
    guardMutation(request);
    const { next } = await body(request, z.object({ next: z.string().max(100) }).strict());
    const config = googleConfig();
    if (!config) throw new RequestError(unavailable, 503);

    // Check on each attempt so enabling Google in Supabase takes effect without a restart.
    const settings = await fetch(new URL("/auth/v1/settings", config.url), {
      headers: { apikey: config.key },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!settings.ok) throw new RequestError(unavailable, 503);
    const { external } = providerSettings.parse(await settings.json());
    if (!external.google) throw new RequestError("Google sign-in is not enabled for this store yet.", 503);

    const { cookieValue, authorize } = beginGoogleOAuth(config.url, request.headers.get("origin")!, next);
    const result = NextResponse.json({ url: authorize });
    result.cookies.set(googleVerifierCookie, cookieValue, { ...googleCookieOptions(), maxAge: 600 });
    return result;
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof RequestError ? error.message : unavailable },
      { status: error instanceof RequestError ? error.status : 503 },
    );
  }
}
