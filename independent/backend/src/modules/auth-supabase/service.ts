import { AbstractAuthModuleProvider, MedusaError } from "@medusajs/framework/utils";
import type { AuthenticationInput, AuthenticationResponse, AuthIdentityProviderService } from "@medusajs/framework/types";

export class SupabaseAuthService extends AbstractAuthModuleProvider {
  static identifier = "supabase-google";
  static DISPLAY_NAME = "Supabase Google";

  async authenticate(
    request: AuthenticationInput & { actor_type?: string },
    identities: AuthIdentityProviderService,
  ): Promise<AuthenticationResponse> {
    const token = request.body?.accessToken;
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (request.actor_type !== "customer" || typeof token !== "string" ||
        !token || token.length > 8192 || !url || !key) {
      return { success: false, error: "Google authentication unavailable." };
    }

    const endpoint = new URL("/auth/v1/user", url);
    if (endpoint.protocol !== "https:") return { success: false, error: "Google authentication unavailable." };
    const response = await fetch(endpoint, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!response.ok) return { success: false, error: "Invalid Supabase session." };

    const user = await response.json();
    if (typeof user.id !== "string" || typeof user.email !== "string" ||
        !user.email_confirmed_at ||
        !Array.isArray(user.identities) ||
        !user.identities.some((identity: { provider?: string }) => identity?.provider === "google")) {
      return { success: false, error: "A verified Google identity is required." };
    }

    const selector = { entity_id: user.id };
    try {
      return { success: true, authIdentity: await identities.retrieve(selector) };
    } catch (error) {
      if ((error as MedusaError).type !== MedusaError.Types.NOT_FOUND) throw error;
    }

    try {
      const authIdentity = await identities.create({
        ...selector,
        user_metadata: { email: user.email.trim().toLowerCase() },
      });
      return { success: true, authIdentity };
    } catch (error) {
      // A simultaneous first sign-in can create the same identity.
      try {
        return { success: true, authIdentity: await identities.retrieve(selector) };
      } catch {
        throw error;
      }
    }
  }

  async register(): Promise<AuthenticationResponse> {
    return { success: false, error: "Continue with Google to create an account." };
  }
}
