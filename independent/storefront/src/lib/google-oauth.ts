import { createHash, randomBytes } from "node:crypto";

export const googleVerifierCookie = "stryde_google_verifier";
const accountRoutes = new Set(["/account", "/account/orders", "/account/addresses", "/account/wishlist"]);

export function accountDestination(value: unknown) {
  return typeof value === "string" && accountRoutes.has(value) ? value : "/account";
}

export function googleConfig(env = process.env) {
  const key = env.SUPABASE_PUBLISHABLE_KEY;
  if (!env.SUPABASE_URL || !key) return null;
  const url = URL.parse(env.SUPABASE_URL);
  if (!url || url.protocol !== "https:" || url.username || url.password) return null;
  return { url, key };
}

export function beginGoogleOAuth(project: URL, origin: string, next: unknown) {
  const verifier = randomBytes(32).toString("base64url");
  const callback = new URL("/api/auth/google/callback", origin);
  const authorize = new URL("/auth/v1/authorize", project);
  authorize.search = new URLSearchParams({
    provider: "google",
    redirect_to: callback.toString(),
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "s256",
  }).toString();
  return { verifier, cookieValue: `${verifier}:${accountDestination(next)}`, authorize: authorize.toString() };
}

export function googleCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google/callback",
  };
}
