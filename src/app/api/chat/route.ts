import { z } from "zod";
import { systemPrompt } from "@/lib/assistant.server";
import { clientIp } from "@/lib/auth/client-ip";
import { throttle } from "@/lib/auth/throttle";
import { createRateLimiter, isCrossOrigin } from "@/lib/request-guard";

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "bot"]), text: z.string().trim().min(1).max(1000) }))
    .min(1)
    .max(8),
});

const isRateLimited = createRateLimiter(10);

// A null reply tells the browser to use its built-in answers.
const reply = (text: string | null, status = 200) =>
  Response.json({ reply: text }, { status, headers: { "cache-control": "no-store" } });

export async function POST(request: Request): Promise<Response> {
  if (isCrossOrigin(request)) return reply(null, 403);
  if (isRateLimited(request)) return reply(null, 429);

  const raw = await request.text();
  if (raw.length > 20_000) return reply(null, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(null, 400);
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return reply(null, 400);

  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) return reply(null);
  // The limit above is per server instance. These two are shared, and protect the AI quota.
  const limited = await throttle([
    { scope: "chat:ip", subject: clientIp(request.headers), max: 30, windowSeconds: 600 },
    { scope: "chat:all", subject: "site", max: 1500, windowSeconds: 86_400 },
  ]);
  if (limited) return reply(null, 429);
  const model = process.env["GEMINI_MODEL"] || "gemini-3.8-flash";

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: await systemPrompt() }] },
          contents: parsed.data.messages.map((message) => ({
            role: message.role === "bot" ? "model" : "user",
            parts: [{ text: message.text }],
          })),
          generationConfig: { maxOutputTokens: 1024 },
        }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!response.ok) {
      console.error(`Gemini request failed with status ${response.status}`);
      return reply(null);
    }
    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("")
      .trim();
    return reply(text || null);
  } catch (error) {
    console.error("Gemini request error", error instanceof Error ? error.name : "unknown");
    return reply(null);
  }
}
