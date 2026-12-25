"use client";

import { MessageCircle, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const SEEN = "ape-welcome-seen";

/**
 * Shown once per browser, a few seconds after the first visit. It does not block the page or take
 * the keyboard focus.
 */
export function FirstVisitNotice({ whatsappHref }: { whatsappHref: string }) {
  const [open, setOpen] = useState(false);
  // The contact page is already what the notice offers.
  const onContact = usePathname() === "/contact";

  useEffect(() => {
    try {
      if (localStorage.getItem(SEEN)) return;
    } catch {
      return;
    }
    const timer = setTimeout(() => setOpen(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(SEEN, "1");
    } catch {
      // Private mode: it simply shows again next time.
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || onContact) return null;

  return (
    <aside
      aria-labelledby="welcome-title"
      className="fixed inset-x-3 bottom-[9.5rem] z-[45] animate-in rounded-2xl border border-primary/25 bg-card p-5 shadow-2xl shadow-primary/20 duration-500 fade-in slide-in-from-bottom-4 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-80"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close this message"
        className="absolute top-2 right-2 flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
      <h2 id="welcome-title" className="pr-8 font-display text-base font-bold">
        Need a quotation?
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Tell us your requirement and our engineering team will reply with a proposal.
      </p>
      <div className="mt-4 flex gap-2">
        <Button asChild className="h-11 flex-1 rounded-xl">
          <Link href="/contact#request" onClick={close}>
            Request a quote
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-11 rounded-xl">
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" onClick={close}>
            <MessageCircle aria-hidden="true" /> WhatsApp
          </a>
        </Button>
      </div>
    </aside>
  );
}
