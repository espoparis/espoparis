import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import { ADMIN_SESSION_SECONDS, getAdminPasswordConfig, matchesAdminPassword } from "./admin-password.ts";
import { createSessionToken, verifySessionToken } from "./session-token.ts";

test("password sign-in is configured independently of Google and rotates its sessions", async () => {
  const password = randomBytes(24).toString("base64url");
  const salt = randomBytes(16);
  const env = {
    ESPO_ADMIN_EMAIL: " Admin@example.test ",
    ESPO_ADMIN_PASSWORD_HASH: `scrypt:${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`,
    AUTH_SESSION_SECRET: randomBytes(32).toString("hex"),
  };
  const config = getAdminPasswordConfig(env);
  assert.ok(config);
  assert.equal(config.email, "admin@example.test");
  assert.equal(await matchesAdminPassword(password, config), true);
  assert.equal(await matchesAdminPassword(password + "x", config), false);
  assert.equal(getAdminPasswordConfig({ ...env, ESPO_ADMIN_PASSWORD_HASH: "" }), null);
  const user = { sub: "admin", email: config.email, role: "admin", provider: "admin-password" } as const;
  const token = createSessionToken(user, config.signingKey, { ttlSeconds: ADMIN_SESSION_SECONDS });
  assert.equal(verifySessionToken(token, config.signingKey)?.provider, "admin-password");
  assert.equal(verifySessionToken(token, env.AUTH_SESSION_SECRET), null);
  const rotated = getAdminPasswordConfig({ ...env, ESPO_ADMIN_EMAIL: "replacement@example.test" });
  assert.ok(rotated);
  assert.equal(verifySessionToken(token, rotated.signingKey), null);
});
