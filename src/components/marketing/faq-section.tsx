import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import type { Faq } from "@/lib/public-data";
import { reveal } from "@/lib/reveal";

/** Questions and answers: a heading that stays in view beside a one-at-a-time accordion. */
export function FaqSection({
  items,
  intro,
  title = "Frequently Asked",
  accent = "Questions",
}: {
  items: readonly Faq[];
  intro: string;
  title?: string;
  accent?: string;
}) {
  if (items.length === 0) return null;
  return (
    <section
      aria-labelledby="faq-heading"
      className="border-t border-border/70 bg-section py-14 sm:py-16 lg:py-24"
    >
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:px-8">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="faq-heading" className="font-display text-3xl font-bold text-balance lg:text-4xl">
            {title} <span className="text-gradient">{accent}</span>
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">{intro}</p>
          <Link
            href="/contact#request"
            className="group mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"
          >
            Ask us another question
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="space-y-3">
          {items.map((faq, index) => (
            <details
              key={faq.question}
              name="faq"
              className="faq-item surface-card group [&_summary::-webkit-details-marker]:hidden"
              {...reveal({ y: 10, delay: Math.min(index, 6) * 0.04 })}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[inherit] p-5">
                <h3 className="text-left text-sm font-semibold sm:text-base">{faq.question}</h3>
                <span
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition-all duration-300 group-open:rotate-45 group-open:bg-primary group-open:text-primary-foreground"
                  aria-hidden="true"
                >
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
