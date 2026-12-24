import { contactSchema } from "@/lib/contact";
import { createRateLimiter, isCrossOrigin } from "@/lib/request-guard";
import { createPublicClient } from "@/lib/supabase/public";

const isRateLimited = createRateLimiter(5);
const MAX_BODY_CHARS = 10_000;

// `saved: true` is returned only after the database has accepted the row.
const answer = (saved: boolean, status: number) =>
  Response.json({ saved }, { status, headers: { "cache-control": "no-store" } });

export async function POST(request: Request): Promise<Response> {
  if (isCrossOrigin(request)) return answer(false, 403);
  if (isRateLimited(request)) return answer(false, 429);

  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) return answer(false, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return answer(false, 400);
  }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return answer(false, 400);

  const supabase = createPublicClient();
  if (!supabase) return answer(false, 503);

  const { website: _honeypot, ...enquiry } = parsed.data;
  // No .select(): visitors may add a request but are not allowed to read any.
  const { error } = await supabase
    .from("contact_requests")
    .insert({ ...enquiry, source: "website" });
  if (error) {
    // The code only: the message can contain what the visitor typed.
    console.error(`Contact request was not saved (${error.code || "network"})`);
    return answer(false, error.message === "too many requests" ? 429 : 502);
  }
  return answer(true, 201);
}
