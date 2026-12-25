"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { FirstVisitNotice } from "@/components/layout/first-visit-notice";
import { WhatsAppBtn } from "@/components/WhatsAppBtn";
import { siteConfig } from "@/data/companyData";
import type { Contact } from "@/lib/public-map";

// The chat window is large, so it ships as its own chunk. Both buttons are still server rendered.
const AIChatbot = dynamic(() => import("@/components/layout/ai-chatbot").then((m) => m.AIChatbot));

/** Browser-only behaviour shared by every page. */
export function ClientShell({ contact }: { contact: Contact }) {
  // Smooth scroll for in-page anchors, offset for the sticky header.
  useEffect(() => {
    const handleAnchorClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest('a[href^="#"]');
      const href = anchor?.getAttribute("href");
      if (!href || href === "#") return;

      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: "smooth" });
      history.pushState(null, "", href);
    };

    document.addEventListener("click", handleAnchorClick);
    return () => document.removeEventListener("click", handleAnchorClick);
  }, []);

  // Keep the browser theme colour in step with light and dark mode.
  useEffect(() => {
    const update = () => {
      const isDark = document.documentElement.classList.contains("dark");
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", isDark ? "#0A192F" : siteConfig.themeColor);
    };
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    update();
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <WhatsAppBtn href={contact.whatsappHref} />
      <AIChatbot contact={contact} />
      <FirstVisitNotice whatsappHref={contact.whatsappHref} />
    </>
  );
}
