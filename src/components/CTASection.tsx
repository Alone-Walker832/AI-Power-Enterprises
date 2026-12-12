import { Link } from "@tanstack/react-router";
import { ArrowRight, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CTASection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
      <div className="hero-surface relative overflow-hidden rounded-3xl border border-hero-border px-8 py-14 text-center shadow-xl shadow-primary/5 sm:px-14">
        <div className="grid-pattern absolute inset-0 opacity-15" aria-hidden="true" />
        {/* Radial glow */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" aria-hidden="true" />
        <div className="relative mx-auto max-w-2xl">
          <h2 className="font-display text-3xl font-bold text-hero-foreground sm:text-4xl text-balance">
            Ready to secure your infrastructure with a 30-minute SLA?
          </h2>
          <p className="mt-4 text-hero-muted text-pretty leading-relaxed">
            Talk to our engineering team about servers, CCTV, networking, licensing and managed
            support — nationwide across Pakistan.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 min-h-[48px] px-7 text-base font-semibold glow-ring shadow-lg shadow-primary/30 hover:scale-[1.02] transition-all duration-200 active:scale-[0.98]">
              <Link to="/contact" hash="request">
                Request a Quote
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 min-h-[48px] border-hero-border bg-hero-foreground/5 px-7 text-base font-medium text-hero-foreground hover:bg-hero-foreground/15 hover:text-hero-foreground transition-all duration-200"
            >
              <Link to="/services">
                <PhoneCall className="size-4" aria-hidden="true" />
                View SLA Models
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
