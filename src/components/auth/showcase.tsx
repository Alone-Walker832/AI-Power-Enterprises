import {
  Clock,
  Headset,
  KeyRound,
  MapPin,
  ScrollText,
  Server,
  ShieldCheck,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import datacenter from "@/assets/hero-datacenter.jpg";
import cisco from "@/assets/partners/cisco.jpeg";
import dell from "@/assets/partners/dell.jpeg";
import hp from "@/assets/partners/hp.jpeg";
import microsoft from "@/assets/partners/microsoft.jpeg";
import redhat from "@/assets/partners/redhat.jpeg";
import { company } from "@/data/companyData";
import { cn } from "@/lib/utils";

export type ShowcaseVariant = "login" | "signup" | "console";

type Card = { icon?: LucideIcon; title: string; text: string };

type Content = {
  headline: [string, string];
  intro: string;
  /** Numbered when the cards are steps taken in order. */
  steps?: boolean;
  cards: Card[];
};

const CONTENT: Record<ShowcaseVariant, Content> = {
  login: {
    headline: ["Technology that works.", "Support that lasts."],
    intro:
      "Your saved products, cart and details in one account, with our engineering team a message away.",
    cards: [
      {
        icon: Server,
        title: "Dell and HPE servers",
        text: "Models and specifications, with a quotation on request.",
      },
      {
        icon: Clock,
        title: "30-minute SLA response",
        text: "Initial response on mission-critical contracts.",
      },
      {
        icon: Headset,
        title: "24/7 support desk",
        text: "Round-the-clock cover for critical environments.",
      },
      {
        icon: MapPin,
        title: "Three offices",
        text: "Karachi (Head Office), Islamabad and Lahore.",
      },
    ],
  },
  signup: {
    headline: ["Build your list.", "We confirm the price."],
    intro: "An account keeps what you choose until you are ready to ask us for a quotation.",
    steps: true,
    cards: [
      { title: "Create your account", text: "Confirm your email address once." },
      { title: "Save what you need", text: "Add products to your cart or wishlist." },
      { title: "Send your list", text: "Ask for a quotation from your cart." },
      { title: "Agree the price", text: "Our team confirms availability and price with you." },
    ],
  },
  console: {
    headline: ["Platform console.", "Verified access only."],
    intro: "This area is for administrators of the website.",
    cards: [
      {
        icon: KeyRound,
        title: "Two-step sign-in",
        text: "Password, then a code from your authenticator.",
      },
      { icon: ScrollText, title: "Activity log", text: "Every change is recorded." },
      { icon: UserCheck, title: "Role checked", text: "The database checks each request." },
      {
        icon: ShieldCheck,
        title: "Time limited",
        text: "The code is asked for again after 12 hours.",
      },
    ],
  },
};

const PARTNERS = [
  { name: "Dell Technologies", logo: dell, fit: "object-contain px-1.5" },
  // The square and padded files are cropped or enlarged so the name stays readable.
  { name: "Hewlett Packard Enterprise", logo: hp, fit: "object-cover" },
  { name: "Cisco", logo: cisco, fit: "object-contain p-1" },
  { name: "Microsoft", logo: microsoft, fit: "scale-125 object-contain" },
  { name: "Red Hat", logo: redhat, fit: "object-contain p-0.5" },
];

/** The picture side of the sign-in screens. Always dark, in both themes. Large screens only. */
export function Showcase({ variant, className }: { variant: ShowcaseVariant; className?: string }) {
  const { headline, intro, steps, cards } = CONTENT[variant];
  const List = steps ? "ol" : "ul";

  return (
    <aside
      aria-label={`About ${company.name}`}
      className={cn(
        "relative hidden overflow-hidden bg-[#071428] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-center",
        className,
      )}
    >
      <Image
        src={datacenter}
        alt=""
        fill
        sizes="(max-width: 1023px) 1px, 55vw"
        className="object-cover opacity-30"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(90%_70%_at_85%_0%,rgba(0,183,250,0.28),transparent_60%),linear-gradient(165deg,rgba(10,25,47,0.86),rgba(7,20,40,0.96))]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.14)_1px,transparent_1px)] bg-[size:26px_26px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />

      <div className="relative mx-auto w-full max-w-xl px-10 py-8 xl:px-12">
        <p className="font-display text-3xl leading-[1.15] font-extrabold tracking-tight xl:text-[2.6rem]">
          {headline[0]}
          <span className="block text-[#5ed3ff]">{headline[1]}</span>
        </p>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75 xl:text-base">{intro}</p>

        <List className="mt-8 grid grid-cols-2 gap-3">
          {cards.map(({ icon: Icon, title, text }, index) => (
            <li
              key={title}
              className="animate-in rounded-2xl border border-white/12 bg-white/[0.06] p-4 shadow-lg shadow-black/20 backdrop-blur-md duration-700 fill-mode-both fade-in slide-in-from-bottom-3"
              style={{ animationDelay: `${150 + index * 90}ms` }}
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-[#00b7fa]/15 text-[#5ed3ff] ring-1 ring-[#00b7fa]/30">
                {Icon ? (
                  <Icon className="size-[1.1rem]" aria-hidden="true" />
                ) : (
                  <span className="font-display text-sm font-bold">{index + 1}</span>
                )}
              </span>
              <p className="mt-3 text-sm font-bold">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-white/70">{text}</p>
            </li>
          ))}
        </List>

        {variant !== "console" && (
          <ul className="mt-8 grid grid-cols-5 gap-2" aria-label="Technology partners">
            {PARTNERS.map((partner) => (
              <li key={partner.name} className="h-14 overflow-hidden rounded-xl bg-white">
                <Image
                  src={partner.logo}
                  alt={partner.name}
                  sizes="112px"
                  className={cn("size-full", partner.fit)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
