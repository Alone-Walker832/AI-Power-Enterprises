// Apart from the schemas, so that a form does not download the validation library with it.
import type { FieldErrors } from "./schemas.ts";

/** What a form action returns. Passwords and codes are never echoed back. */
export interface FormState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: FieldErrors;
  values?: Partial<Record<string, string>>;
}

export const IDLE: FormState = { status: "idle" };
