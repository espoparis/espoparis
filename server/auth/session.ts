import { cookies } from "next/headers";
import { getAuthEnv } from "@/lib/env";
import { getAdminPasswordConfig } from "./admin-password";
import { resolveEffectiveStaffRole } from "./staff-role-repository";
import { verifySessionToken } from "./session-token";
import type { AuthConfig, AuthSession } from "./types";

export const SESSION_COOKIE_NAME = process.env.NODE_ENV === "production" ? "__Host-espo_session" : "espo_session";

export const anonymousSession: AuthSession = { authenticated: false, identity: null };

export const authConfig: AuthConfig = { provider: "google-workspace" };

export async function getAuthSession(): Promise<AuthSession> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) return anonymousSession;
  const admin = getAdminPasswordConfig();
  const adminPayload = admin ? verifySessionToken(token, admin.signingKey) : null;
  if (admin && adminPayload?.provider === "admin-password" && adminPayload.email === admin.email && adminPayload.role === "admin") {
    return { authenticated: true, identity: { id: adminPayload.sub, email: admin.email, role: "admin", provider: "admin-password" } };
  }

  const secret = getAuthEnv()?.AUTH_SESSION_SECRET;
  const payload = secret ? verifySessionToken(token, secret) : null;
  if (payload?.provider !== "google-workspace") return anonymousSession;

  // Staff state is re-evaluated on every request so suspensions and departures
  // take effect without waiting for the session cookie to expire.
  const role = await resolveEffectiveStaffRole(payload.email, payload.role);
  return {
    authenticated: true,
    identity: {
      id: payload.sub,
      email: payload.email,
      displayName: payload.name,
      role,
      provider: "google-workspace",
    },
  };
}
