"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import {
  Bot,
  Send,
  X,
  Sparkles,
  RefreshCw,
  MessageSquare,
  Phone,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { chatbotFaqs } from "@/data/companyData";
import { BUILT_IN_CONTACT } from "@/lib/built-in-contact";
import { callAction, localAnswer, waAction, type BotAction } from "@/lib/chatbot";
import { localise, type Contact } from "@/lib/public-map";
import { cn } from "@/lib/utils";
import logo from "@/assets/logo.png";

type Message = {
  id: string;
  role: "bot" | "user";
  text: string;
  time: string;
  actions?: BotAction[];
};

const getFormattedTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const initialMessages: Message[] = [
  {
    id: "init-0",
    role: "bot",
    text: "Hello! Welcome to AI Power Enterprises. How can I help with your IT infrastructure today?",
    time: getFormattedTime(),
  },
];

// Returns null whenever the AI service is not configured or unavailable,
// so the built-in rules answer instead.
async function askAssistant(question: string, history: Message[]): Promise<string | null> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        messages: [
          ...history.slice(-6).map((m) => ({ role: m.role, text: m.text.slice(0, 1000) })),
          { role: "user", text: question },
        ],
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { reply?: string | null };
    return data.reply ?? null;
  } catch {
    return null;
  }
}

export function AIChatbot({ contact }: { contact: Contact }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Keyboard users land in the window when it opens and back on its button when it closes.
  useEffect(() => {
    if (open) windowRef.current?.focus();
    else if (wasOpen.current) openerRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (open) scrollToBottom();
  }, [messages, isTyping, open]);

  const processQuery = (userQuery: string) => {
    // Input sanitization
    const sanitized = userQuery.trim().slice(0, 500);
    if (!sanitized || isTyping) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      text: sanitized,
      time: getFormattedTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setHasInteracted(true);
    setIsTyping(true);

    void answer(sanitized);
  };

  const answer = async (query: string) => {
    const reply = await askAssistant(query, messages);
    const local = localAnswer(query);
    // The built-in answers and buttons use the phone, email and address saved in Settings.
    const actions = (list?: BotAction[]) =>
      list?.map((action) => ({
        ...action,
        href:
          action.icon === "phone"
            ? contact.telHref
            : action.icon === "whatsapp"
              ? contact.whatsappHref
              : action.href,
      }));
    const botMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: "bot",
      time: getFormattedTime(),
      text: reply ?? localise(local.text, contact, BUILT_IN_CONTACT),
      actions: actions(reply ? [callAction, waAction] : local.actions) ?? [],
    };
    setMessages((prev) => [...prev, botMsg]);
    setIsTyping(false);
  };

  const handleReset = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: "bot",
        text: "Conversation restarted. Select a topic below or type your question.",
        time: getFormattedTime(),
      },
    ]);
    setHasInteracted(false);
  };

  return (
    <>
      {/* ─── Floating Trigger Button ─── */}
      {!open && (
        <Button
          ref={openerRef}
          onClick={() => setOpen(true)}
          aria-label="Ask AI Assistant"
          className="group fixed bottom-[5.75rem] right-6 z-40 flex h-12 min-h-[48px] w-12 items-center gap-2.5 rounded-full sm:w-auto border border-primary/30 bg-gradient-to-r from-primary to-primary/90 px-0 font-sans sm:px-4 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:shadow-xl hover:shadow-primary/40 active:scale-95"
        >
          <div className="relative flex items-center justify-center">
            <Bot className="size-4.5 transition-transform duration-300 group-hover:rotate-12" />
            <span className="absolute -top-1 -right-1 flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
          </div>
          {/* Icon only on phones, where the full label covers the page. */}
          <span className="hidden tracking-wide sm:inline">Ask AI Assistant</span>
          <Sparkles className="hidden size-3.5 text-primary-foreground/80 opacity-80 group-hover:animate-spin sm:block" />
        </Button>
      )}

      {/* ─── Chat Widget Window ─── */}
      {open && (
        <div
          ref={windowRef}
          role="dialog"
          aria-label="AI Assistant Window"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
          className="fixed bottom-[5.75rem] right-6 z-50 w-[min(22rem,calc(100vw-2rem))] h-[min(32rem,85svh)] animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          <div className="relative h-full w-full rounded-2xl p-[2px] bg-gradient-to-r from-primary via-purple-500 to-primary bg-[length:300%_300%] animate-border-spin">
            <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl bg-background/95 backdrop-blur-xl dark:bg-card/95 shadow-2xl shadow-primary/20">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-primary/20 bg-gradient-to-r from-primary/5 via-background to-primary/5 px-4 py-3 backdrop-blur-sm shrink-0">
                <div className="flex items-center gap-3">
                  <div className="relative flex size-10 items-center justify-center rounded-xl from-primary/20 to-primary/5 p-1 ring-2 ring-primary/20">
                    <Image
                      src={logo}
                      alt="AI Power Enterprises"
                      className="h-full w-full rounded-lg object-contain"
                      width={40}
                      height={40}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-background" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-sm font-bold text-foreground">
                        AI Power Support
                      </span>
                      <Sparkles className="size-3 text-primary animate-pulse" />
                    </div>
                    <p className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                      24/7 Automated SLA
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleReset}
                    className="size-8 rounded-lg text-muted-foreground transition-all hover:bg-primary/10 hover:text-primary"
                    title="Reset Conversation"
                    aria-label="Reset conversation"
                  >
                    <RefreshCw className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setOpen(false)}
                    className="size-8 rounded-lg text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive"
                    title="Close Chat"
                    aria-label="Close chat"
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 px-4 py-3 [&>div]:block">
                <div className="space-y-3" role="log" aria-live="polite">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={cn(
                        "flex flex-col gap-1 max-w-[90%]",
                        message.role === "user" ? "ml-auto items-end" : "items-start",
                      )}
                    >
                      <div
                        className={cn(
                          "rounded-2xl px-4 py-2.5 text-sm font-normal leading-relaxed shadow-sm whitespace-pre-line",
                          message.role === "user"
                            ? "rounded-tr-xs bg-primary text-primary-foreground"
                            : "rounded-tl-xs border border-primary/10 bg-muted/50 text-foreground backdrop-blur-sm",
                        )}
                      >
                        {message.text}
                      </div>

                      {/* Action Buttons */}
                      {message.role === "bot" && message.actions && message.actions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-0.5">
                          {message.actions.map((action) => (
                            <a
                              key={action.label}
                              href={action.href}
                              target={action.icon === "whatsapp" ? "_blank" : undefined}
                              rel={action.icon === "whatsapp" ? "noopener noreferrer" : undefined}
                              className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-semibold text-primary transition-all hover:bg-primary hover:text-primary-foreground hover:border-primary"
                            >
                              {action.icon === "phone" ? (
                                <Phone className="size-3" />
                              ) : (
                                <MessageCircle className="size-3" />
                              )}
                              {action.label}
                            </a>
                          ))}
                        </div>
                      )}

                      <span className="px-1 text-[10px] text-muted-foreground">{message.time}</span>
                    </div>
                  ))}

                  {isTyping && (
                    <div className="flex items-center gap-1.5 max-w-[80%] rounded-2xl rounded-tl-xs border border-primary/10 bg-muted/50 px-4 py-2.5 text-sm backdrop-blur-sm">
                      <span className="size-2 animate-bounce rounded-full bg-primary/80 [animation-delay:-0.32s]" />
                      <span className="size-2 animate-bounce rounded-full bg-primary/80 [animation-delay:-0.16s]" />
                      <span className="size-2 animate-bounce rounded-full bg-primary/80" />
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Bottom Area */}
              <div className="border-t border-primary/10 bg-gradient-to-b from-background to-primary/5 p-3 backdrop-blur-sm shrink-0">
                {!hasInteracted ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 px-1 text-[10px] font-semibold text-muted-foreground">
                      <MessageSquare className="size-3.5 text-primary" />
                      <span>Quick Questions:</span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {chatbotFaqs.slice(0, 5).map((faq) => (
                        <button
                          key={faq.question}
                          type="button"
                          onClick={() => processQuery(faq.question)}
                          className="group flex items-center justify-between rounded-xl border border-primary/10 bg-background/80 px-3 py-2 text-left text-xs font-medium text-foreground transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary active:scale-[0.98]"
                        >
                          <span className="line-clamp-1">{faq.question}</span>
                          <Send className="size-3 shrink-0 opacity-30 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      processQuery(inputValue);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value.slice(0, 500))}
                      maxLength={500}
                      placeholder="Ask a question..."
                      aria-label="Your question"
                      className="flex-1 rounded-full border border-primary/20 bg-background px-4 py-2 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      aria-label="Send"
                      disabled={!inputValue.trim() || isTyping}
                      className="size-9 shrink-0 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-105 hover:shadow-primary/40 active:scale-95 disabled:opacity-50"
                    >
                      <Send className="size-4" />
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
