/**
 * Creates the administrator account, or resets an existing one:
 *   npm run admin:create
 *
 * It asks for the email and password here in the terminal (the password is not shown or stored),
 * gives the account the admin role, sets up the authenticator app and prints one-time recovery
 * codes. Needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and
 * SUPABASE_SERVICE_ROLE_KEY in .env.local. Never run it on a shared computer.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import readline from "node:readline";
import { Writable } from "node:stream";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import QRCode from "qrcode";
import { generateRecoveryCodes, hashRecoveryCode } from "../src/lib/auth/recovery-codes.ts";

const ADMIN_PASSWORD_MIN = 14;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(ROOT, ".env.local");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const fail = (message) => {
  console.error(`\n${message}`);
  process.exit(1);
};

const url = process.env["NEXT_PUBLIC_SUPABASE_URL"];
const anonKey = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];
const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
if (!url || !anonKey || !serviceKey) {
  fail(
    "Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY in .env.local first.",
  );
}
if (!process.stdin.isTTY) fail("Run this in an interactive terminal.");

// One readline for the whole script; output is muted while a password is typed.
let muted = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!muted) process.stdout.write(chunk, encoding);
    done();
  },
});
const terminal = readline.createInterface({ input: process.stdin, output, terminal: true });
terminal.on("SIGINT", () => fail("Cancelled. Nothing further was changed."));
const ask = (question) =>
  new Promise((resolve) => terminal.question(question, (answer) => resolve(answer.trim())));
const askSecret = (question) =>
  new Promise((resolve) => {
    process.stdout.write(question);
    muted = true;
    terminal.question("", (answer) => {
      muted = false;
      process.stdout.write("\n");
      resolve(answer);
    });
  });
const yes = async (question) => /^y(es)?$/i.test(await ask(`${question} (y/N) `));

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, serviceKey, options);
const must = (result, what) => {
  if (result.error) fail(`${what}: ${result.error.message}`);
  return result.data;
};

async function findUser(email) {
  for (let page = 1; ; page += 1) {
    const { users } = must(
      await service.auth.admin.listUsers({ page, perPage: 1000 }),
      "Could not list users",
    );
    const match = users.find((user) => user.email?.toLowerCase() === email);
    if (match || users.length < 1000) return match ?? null;
  }
}

async function newPassword() {
  for (;;) {
    const password = await askSecret(`Password (at least ${ADMIN_PASSWORD_MIN} characters): `);
    if (password.length < ADMIN_PASSWORD_MIN || password.length > 72) {
      console.log(`Use ${ADMIN_PASSWORD_MIN} to 72 characters.`);
    } else if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      console.log("Include letters and numbers.");
    } else if ((await askSecret("Repeat the password: ")) !== password) {
      console.log("The two do not match.");
    } else {
      return password;
    }
  }
}

console.log("AI Power Enterprises: administrator setup\n");
const email = (await ask("Admin email: ")).toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("That is not an email address.");

let user = await findUser(email);
let password;
if (user) {
  console.log("This account already exists.");
  if (!(await yes("Give it the admin role and continue?"))) fail("Nothing was changed.");
  if (await yes("Set a new password?")) {
    password = await newPassword();
    must(
      await service.auth.admin.updateUserById(user.id, { password, email_confirm: true }),
      "Could not set the password",
    );
  } else {
    password = await askSecret("Current password (needed to set up the authenticator): ");
  }
} else {
  password = await newPassword();
  user = must(
    await service.auth.admin.createUser({ email, password, email_confirm: true }),
    "Could not create the account",
  ).user;
}

// The role is given only after the password has been proven, so a mistyped password, or an
// account someone else registered with this address, is never promoted.
const session = createClient(url, anonKey, options);
const signedIn = await session.auth.signInWithPassword({ email, password });
if (signedIn.error) {
  fail(`Could not sign in: ${signedIn.error.message}. Run again and set a new password.`);
}

must(
  await service.from("user_roles").upsert({ user_id: user.id, role: "admin" }),
  "Could not set the admin role (has supabase/master.sql been run?)",
);
console.log("Admin role set.");

// ── authenticator ────────────────────────────────────────────────────
const factors = must(
  await service.auth.admin.mfa.listFactors({ userId: user.id }),
  "Could not read the authenticator settings",
).factors;
const verified = factors.filter((factor) => factor.status === "verified");
let setUp = verified.length === 0;
if (verified.length) setUp = await yes("An authenticator is already set up. Replace it?");

if (setUp) {
  for (const factor of factors) {
    must(
      await service.auth.admin.mfa.deleteFactor({ id: factor.id, userId: user.id }),
      "Could not remove the old authenticator",
    );
  }
  // Signed in again: removing a factor can end the earlier session.
  must(await session.auth.signInWithPassword({ email, password }), "Could not sign in");
  const factor = must(
    await session.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Authenticator ${new Date().toISOString().slice(0, 16)}`,
    }),
    "Could not start authenticator setup",
  );
  console.log("\nScan with Google Authenticator, Microsoft Authenticator or 1Password:\n");
  console.log(await QRCode.toString(factor.totp.uri, { type: "terminal", small: true }));
  console.log(`Or type this key into the app: ${factor.totp.secret}\n`);

  let done = false;
  for (let attempt = 1; attempt <= 3 && !done; attempt += 1) {
    const code = (await ask("6-digit code from the app: ")).replace(/\s/g, "");
    const { error } = await session.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (error) console.log("That code was not accepted.");
    else done = true;
  }
  if (!done) {
    fail("Authenticator not set up. You will be asked to set it up at your first admin sign-in.");
  }
  console.log("Authenticator is set up.");
}

await session.auth.signOut({ scope: "local" });

// ── recovery codes ───────────────────────────────────────────────────
if (setUp || (await yes("Create new recovery codes? The old ones stop working."))) {
  const codes = generateRecoveryCodes();
  const hashes = await Promise.all(codes.map(hashRecoveryCode));
  must(
    await service.from("mfa_recovery_codes").delete().eq("user_id", user.id),
    "Could not remove old recovery codes",
  );
  must(
    await service
      .from("mfa_recovery_codes")
      .insert(hashes.map((code_hash) => ({ user_id: user.id, code_hash }))),
    "Could not store the recovery codes",
  );
  console.log(
    "\nRecovery codes. Write them down and keep them offline; they are not shown again:\n",
  );
  for (const code of codes) console.log(`  ${code}`);
}

const logged = await service.from("admin_activity_log").insert({
  actor_id: user.id,
  action: setUp ? "admin.mfa.enrolled" : "admin.recovery.generated",
  entity: "auth",
  entity_id: user.id,
  details: { source: "create-admin script" },
});
if (logged.error) console.warn("The activity log was not written.");

const adminPathValue = (process.env["ADMIN_PATH"] ?? "").replace(/^\/+|\/+$/g, "");
console.log(
  adminPathValue
    ? "\nDone. Sign in at your site address followed by the ADMIN_PATH value."
    : "\nDone. Set ADMIN_PATH (in .env.local and Vercel) to switch the admin area on.",
);
terminal.close();
