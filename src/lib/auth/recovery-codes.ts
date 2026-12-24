/**
 * One-time codes for an admin who has lost the authenticator. Used by the app and by
 * scripts/create-admin.mjs, so it depends on Node only.
 */
import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

export const RECOVERY_CODE_COUNT = 10;

// No 0/O, 1/I/L, so a code copied from paper is not misread.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const KEY_LENGTH = 32;
const COST = { N: 16384, r: 8, p: 1 };

/** 16 random characters in groups of four, about 79 bits each. */
export function generateRecoveryCodes(count = RECOVERY_CODE_COUNT): string[] {
  return Array.from({ length: count }, () =>
    Array.from({ length: 16 }, () => ALPHABET[randomInt(ALPHABET.length)])
      .join("")
      .replace(/(.{4})(?=.)/g, "$1-"),
  );
}

export const normalizeRecoveryCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");

const derive = (code: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(normalizeRecoveryCode(code), salt, KEY_LENGTH, COST, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });

export async function hashRecoveryCode(code: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(code, salt)).toString("base64")}`;
}

export async function verifyRecoveryCode(code: string, stored: string): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await derive(code, Buffer.from(salt, "base64"));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
