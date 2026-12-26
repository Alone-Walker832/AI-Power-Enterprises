import { z } from "zod";
import { TICKET_PRIORITIES } from "./shared.ts";

export const ticketSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, "Enter a subject of at least 3 characters.")
    .max(200, "Use at most 200 characters."),
  priority: z.enum(TICKET_PRIORITIES, { message: "Choose a priority." }),
  description: z
    .string()
    .trim()
    .min(10, "Describe the problem in at least 10 characters.")
    .max(5000, "Use at most 5000 characters."),
});

export const replySchema = z.object({
  body: z.string().trim().min(1, "Write your reply.").max(5000, "Use at most 5000 characters."),
});
