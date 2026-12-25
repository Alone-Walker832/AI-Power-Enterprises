/** Server-side validation of the checkout form. Money and status are not part of it. */
import { z } from "zod";
import { PAYMENT_METHODS } from "../admin/order-status.ts";

const text = (label: string, min: number, max: number) =>
  z.string().trim().min(min, `Enter ${label}.`).max(max, `Use at most ${max} characters.`);

const optional = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`);

export const checkoutSchema = z.object({
  name: text("your name", 2, 120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(200)
    .pipe(z.email({ message: "Enter a valid email address." })),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{7,20}$/, "Enter a valid phone number."),
  company: optional(160),
  address: text("your street address", 5, 300),
  city: text("your city", 2, 80),
  note: optional(2000),
  payment_method: z.enum(PAYMENT_METHODS, { message: "Choose a payment method." }),
});

export const CHECKOUT_FIELDS = Object.keys(checkoutSchema.shape) as (keyof z.infer<
  typeof checkoutSchema
>)[];
