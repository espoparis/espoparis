import { createHmac, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const deriveKey = promisify(scrypt);
export const ADMIN_SESSION_SECONDS = 60 * 60 * 4;

export function getAdminPasswordConfig(env: Record<string, string | undefined> = process.env) {
  const email = env.ESPO_ADMIN_EMAIL?.trim().toLowerCase();
  const hash = env.ESPO_ADMIN_PASSWORD_HASH?.trim();
  const sessionSecret = env.ESPO_ADMIN_SESSION_SECRET?.trim() || env.AUTH_SESSION_SECRET;
  if (!email || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (!hash || !/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash) || !sessionSecret || sessionSecret.length < 32) return null;
  const [, salt, key] = hash.split(":");
  // A password or username rotation also invalidates existing password sessions.
  const signingKey = createHmac("sha256", sessionSecret).update(JSON.stringify(["espo-admin-v1", email, hash])).digest("hex");
  return { email, salt, key, signingKey };
}

export async function matchesAdminPassword(password: string, config: NonNullable<ReturnType<typeof getAdminPasswordConfig>>) {
  if (!password || Buffer.byteLength(password) > 256) return false;
  const actual = await deriveKey(password, Buffer.from(config.salt, "hex"), 64) as Buffer;
  return timingSafeEqual(actual, Buffer.from(config.key, "hex"));
}
