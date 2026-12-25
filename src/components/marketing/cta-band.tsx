import { ArrowRight, Mail, MessageCircle, PhoneCall } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Contact } from "@/lib/public-map";

export type CtaLink = { href: string; label: string };

const chip =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 text-sm text-white/85 backdrop-blur transition-colors hover:border-white/35 hover:bg-white/[0.14] hover:text-white";

/** The closing call to action of a page, with the ways to reach the team. Always a dark panel. */
export function CtaBand({
  title,
  text,
  primary,
  secondary,
  contact,
}: {
  title: string;
  text: string;
  primary: CtaLink;
  secondary?: CtaLink;
  contact: Contact;
}) {
  // A phone or chat link leaves the site's router.
  const external = !primary.href.startsWith("/");
  const label = (
    <>
      {primary.label}
      <ArrowRight className="size-4" aria-hidden="true" />
    </>
  );
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <div className="cta-panel relative isolate overflow-hidden rounded-3xl px-6 py-12 text-center text-white sm:px-12 sm:py-16">
        <div className="relative mx-auto max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-balance sm:text-3xl lg:text-4xl">
            {title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/75">{text}</p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="bg-white text-[#0a192f] shadow-xl shadow-black/25 hover:bg-white/90"
            >
              {external ? (
                <a href={primary.href}>{label}</a>
              ) : (
                <Link href={primary.href}>{label}</Link>
              )}
            </Button>
            {secondary && (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:border-white/60 hover:bg-white/10 hover:text-white"
              >
                {secondary.href.startsWith("/") ? (
                  <Link href={secondary.href}>{secondary.label}</Link>
                ) : (
                  <a href={secondary.href} target="_blank" rel="noopener noreferrer">
                    {secondary.label}
                  </a>
                )}
              </Button>
            )}
          </div>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            <li>
              <a href={contact.telHref} className={chip} aria-label={`Call ${contact.phone}`}>
                <PhoneCall className="size-4" aria-hidden="true" />
                {contact.phone}
              </a>
            </li>
            <li>
              <a
                href={contact.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className={chip}
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                WhatsApp
              </a>
            </li>
            <li>
              <a href={`mailto:${contact.emailSales}`} className={chip}>
                <Mail className="size-4" aria-hidden="true" />
                <span className="break-all">{contact.emailSales}</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
