"use client";

import { useEffect } from "react";

/** One IntersectionObserver for every [data-reveal] element on the page. */
export function RevealObserver() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Content already on screen is left alone, so it never flashes and LCP is not delayed.
    // Without JavaScript nothing is hidden at all.
    const below = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]")).filter(
      (element) => element.getBoundingClientRect().top > window.innerHeight,
    );
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset["state"] = "shown";
        observer.unobserve(entry.target);
      }
    });
    for (const element of below) {
      element.dataset["state"] = "hidden";
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
      for (const element of below) delete element.dataset["state"];
    };
  }, []);

  return null;
}
