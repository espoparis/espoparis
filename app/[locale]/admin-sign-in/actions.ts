"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isValidLocale, localizePath } from "@/lib/constants/app";
import { ADMIN_SESSION_SECONDS, getAdminPasswordConfig, matchesAdminPassword } from "@/server/auth/admin-password";
import { SESSION_COOKIE_NAME } from "@/server/auth/session";
import { createSessionToken } from "@/server/auth/session-token";
import { isCmsConfigured, reserveAdminSignInAttempt } from "@/server/content/cms-repository";
import { checkRateLimit } from "@/server/rate-limit";

export async function adminPasswordSignIn(locale: string, data: FormData) {
  if (!isValidLocale(locale)) redirect("/admin-sign-in");
  const signIn = localizePath(locale, "/admin-sign-in");
  const config = getAdminPasswordConfig();
  if (!config || !isCmsConfigured()) redirect(`${signIn}?error=unavailable`);

  const username = data.get("username");
  const password = data.get("password");
  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-vercel-forwarded-for")?.split(",")[0]?.trim().slice(0, 64) || "unknown";
  const localAttempt = checkRateLimit(`admin-password:${ip}`, { limit: 8, windowMs: 60_000 });
  if (!localAttempt.allowed) redirect(`${signIn}?error=invalid`);
  if (typeof username !== "string" || username.length > 200 || username.trim().toLowerCase() !== config.email ||
      typeof password !== "string" || !password || Buffer.byteLength(password) > 256) redirect(`${signIn}?error=invalid`);

  let allowed: boolean;
  try {
    allowed = await reserveAdminSignInAttempt();
  } catch {
    redirect(`${signIn}?error=unavailable`);
  }
  if (!allowed || !await matchesAdminPassword(password, config)) redirect(`${signIn}?error=invalid`);

  const token = createSessionToken(
    { sub: `admin-password:${config.email}`, email: config.email, role: "admin", provider: "admin-password" },
    config.signingKey,
    { ttlSeconds: ADMIN_SESSION_SECONDS },
  );
  (await cookies()).set(SESSION_COOKIE_NAME, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: ADMIN_SESSION_SECONDS,
  });
  redirect(localizePath(locale, "/admin"));
}
