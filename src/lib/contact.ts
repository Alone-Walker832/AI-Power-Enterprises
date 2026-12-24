import { z } from "zod";

/** Limits match the constraints on public.contact_requests. */
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().min(2).max(160),
  email: z
    .string()
    .trim()
    .max(200)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/),
  phone: z.string().trim().min(7).max(40),
  priority: z.string().trim().min(1).max(60),
  message: z.string().trim().min(10).max(4000),
  /** Hidden field that people leave empty and simple bots fill in. */
  website: z.string().max(0).optional(),
});
