import { MessageCircle, MessagesSquare, Phone, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { whatsappWith, type Contact } from "@/lib/public-map";
import { cn } from "@/lib/utils";

const COPY = {
  item: {
    title: "Price is discussed privately",
    text: "You can contact our team to discuss price before ordering, or place the order and our team will contact you.",
  },
  quote: {
    title: "Price is discussed privately",
    text: "Contact our team to discuss price and availability and to get a quotation.",
  },
  order: {
    title: "No payment is taken now",
    text: "Prices are discussed privately after you place the order. Our team will contact you to discuss price and payment before approval.",
  },
  placed: {
    title: "Order placed successfully",
    text: "Our team will contact you as soon as possible to discuss price and payment, then approve your order. You can track the status in your account.",
  },
} as const;

/** How pricing works, said plainly and calmly wherever someone is about to order. */
export function PriceNotice({
  kind = "item",
  contact,
  about,
  className,
}: {
  kind?: keyof typeof COPY;
  /** Adds WhatsApp and call buttons. */
  contact?: Contact;
  /** What the visitor is looking at, typed into the WhatsApp message. */
  about?: string;
  className?: string;
}) {
  const { title, text } = COPY[kind];
  const Icon = kind === "placed" ? ShieldCheck : MessagesSquare;
  return (
    <div
      role="note"
      className={cn(
        "price-notice relative overflow-hidden rounded-2xl p-5 text-left sm:p-6",
        className,
      )}
    >
      <div className="flex gap-4">
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/30"
          aria-hidden="true"
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-base font-bold text-foreground">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
          {contact && (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild size="sm">
                <a
                  href={
                    about
                      ? whatsappWith(
                          contact,
                          `Hello, I would like to discuss the price of ${about}.`,
                        )
                      : contact.whatsappHref
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle aria-hidden="true" /> Discuss on WhatsApp
                </a>
              </Button>
              <Button asChild size="sm" variant="outline">
                <a href={contact.telHref}>
                  <Phone aria-hidden="true" /> {contact.phone}
                </a>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
