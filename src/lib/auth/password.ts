/** Password rules shared by the sign-up form (strength meter) and the server (enforcement). */

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 72; // bcrypt ignores anything longer

const COMMON = /(password|qwerty|123456|111111|abc123|letmein|welcome|admin|pakistan|karachi)/i;

/** The problem with a new password, or null when it is acceptable. */
export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return "Include letters and numbers.";
  if (/^(.)\1+$/.test(password)) return "Do not repeat a single character.";
  return null;
}

export const STRENGTH_LABELS = ["Too weak", "Weak", "Fair", "Good", "Strong"] as const;

/** 0 to 4, for the meter. It guides the user; passwordProblem() decides what is accepted. */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  let score = 0;
  if (password.length >= PASSWORD_MIN) score += 1;
  if (password.length >= 14) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^a-zA-Z0-9]/.test(password)) score += 1;
  if (COMMON.test(password) || new Set(password).size < 5) score = Math.min(score, 1);
  if (passwordProblem(password)) score = Math.min(score, 1);
  return score as 0 | 1 | 2 | 3 | 4;
}
