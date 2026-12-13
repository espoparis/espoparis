import { randomBytes, scryptSync } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const email = process.argv[2]?.trim().toLowerCase();
const destination = process.argv[3];
const repo = fileURLToPath(new URL("../", import.meta.url));
if (!email || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !destination || !isAbsolute(destination) ||
    !relative(repo, destination).startsWith("../")) {
  console.error("Usage: node scripts/create-admin-credentials.mjs institutional-email /absolute/new-private-directory-outside-repo");
  process.exit(1);
}

const password = randomBytes(24).toString("base64url");
const salt = randomBytes(16);
const hash = `scrypt:${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
mkdirSync(destination, { mode: 0o700 });
const options = { mode: 0o600, flag: "wx" };
writeFileSync(join(destination, "handover.txt"), `Username: ${email}\nPassword: ${password}\n`, options);
writeFileSync(join(destination, "admin.env"), `ESPO_ADMIN_EMAIL=${email}\nESPO_ADMIN_PASSWORD_HASH=${hash}\n`, options);
process.stdout.write("Created the private password handover and the server environment files.\n");
