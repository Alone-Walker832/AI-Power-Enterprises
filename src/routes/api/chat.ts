import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { systemPrompt } from "@/lib/assistant.server";

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "bot"]), text: z.string().trim().min(1).max(1000) }))
    .min(1)
    .max(8),
});

// Best-effort limit per server instance. A shared store is needed for a hard limit.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const hits = new Map<string, number[]>();

function isRateLimited(client: string): boolean {
  const now = Date.now();
  const recent = (hits.get(client) ?? []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(client, recent);
  return recent.length > MAX_PER_WINDOW;
}

// A null reply tells the browser to use its built-in answers.
const reply = (text: string | null, status = 200) =>
  Response.json({ reply: text }, { status, headers: { "cache-control": "no-store" } });

async function handleChat(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return reply(null, 403);

  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (isRateLimited(client)) return reply(null, 429);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply(null, 400);

  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) return reply(null);
  const model = process.env["GEMINI_MODEL"] || "gemini-3.8-flash";

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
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

export const Route = createFileRoute("/api/chat")({
  server: { handlers: { POST: ({ request }) => handleChat(request) } },
});
