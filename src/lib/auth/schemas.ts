/** Server-side validation for every authentication and account form. */
import { z } from "zod";
import { passwordProblem } from "./password";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email({ message: "Enter a valid email address." }));

/** A password being checked against an account: never validate its shape, only bound it. */
const currentPassword = z.string().min(1, "Enter your password.").max(200);

const newPassword = z.string().superRefine((value, context) => {
  const problem = passwordProblem(value);
  if (problem) context.addIssue({ code: "custom", message: problem });
});

const required = (label: string, min: number, max: number) =>
  z.string().trim().min(min, `Enter ${label}.`).max(max, `Use at most ${max} characters.`);

const optional = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`);

const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s()-]{7,20}$/, "Enter a valid phone number.");

export const loginSchema = z.object({ email, password: currentPassword });
export const signupSchema = z.object({
  fullName: required("your name", 2, 120),
  email,
  password: newPassword,
});
export const emailSchema = z.object({ email });
export const resetSchema = z.object({ password: newPassword });
export const totpSchema = z
  .string()
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, "Enter the 6-digit code."));
export const recoverySchema = z
  .string()
  .trim()
  .min(16, "Enter a full recovery code.")
  .max(40, "Enter a full recovery code.");

export const profileSchema = z.object({
  full_name: required("your name", 2, 120),
  company: optional(160),
  phone: z.union([z.literal(""), phone]),
});

export const addressSchema = z.object({
  label: optional(60),
  full_name: required("the recipient's name", 2, 120),
  phone,
  line1: required("the street address", 3, 200),
  line2: optional(200),
  city: required("the city", 2, 80),
  region: optional(80),
  postal_code: optional(20),
});

export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}

/** What a form action returns. Passwords and codes are never echoed back. */
export interface FormState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: FieldErrors;
  values?: Partial<Record<string, string>>;
}

export const IDLE: FormState = { status: "idle" };

export const formText = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
};
