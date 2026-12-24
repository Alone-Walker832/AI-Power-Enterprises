"use client";

import Image, { type StaticImageData } from "next/image";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import slaImage from "@/assets/hero-sla.jpg";
import serversImage from "@/assets/hero-servers.jpg";
import storageImage from "@/assets/hero-storage.jpg";
import networkingImage from "@/assets/hero-networking.jpg";
import cctvImage from "@/assets/hero-cctv.jpg";
import managedImage from "@/assets/hero-managed.jpg";

const SERVICES = [
  { label: "SLA Support", image: slaImage },
  { label: "Servers", image: serversImage },
  { label: "Storage", image: storageImage },
  { label: "Networking", image: networkingImage },
  { label: "CCTV", image: cctvImage },
  { label: "Managed Services", image: managedImage },
];

const TYPING_MS = 55;
const DELETING_MS = 25;
const PAUSE_MS = 2500;

// The context changes once per word, so only the headline word re-renders while typing.
const RotatorContext = createContext<{
  active: number;
  show: (index: number) => void;
}>({ active: 0, show: () => {} });

export function HeroRotator({ children }: { children: ReactNode }) {
  const [active, show] = useState(0);
  return <RotatorContext value={{ active, show }}>{children}</RotatorContext>;
}

/** Typewriter line of the hero headline. */
export function RotatingWord() {
  const { show } = useContext(RotatorContext);
  const [{ text, index, deleting }, setState] = useState({ text: "", index: 0, deleting: false });
  const service = SERVICES[index]!;
  const complete = !deleting && text === service.label;

  useEffect(() => {
    if (complete) show(index);
  }, [complete, index, show]);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        if (complete) return setState({ text, index, deleting: true });
        const next = service.label.slice(0, text.length + (deleting ? -1 : 1));
        if (deleting && !next) {
          return setState({ text: "", index: (index + 1) % SERVICES.length, deleting: false });
        }
        setState({ text: next, index, deleting });
      },
      complete ? PAUSE_MS : deleting ? DELETING_MS : TYPING_MS,
    );
    return () => clearTimeout(timer);
  }, [text, index, deleting, complete, service]);

  return (
    <span className="relative after:content-['|'] after:animate-blink after:ml-1 bg-gradient-to-r from-primary via-sky-500 to-sky-400 bg-clip-text text-transparent">
      {text}
    </span>
  );
}

/**
 * Hero picture that follows the headline word. The next picture is already loaded, hidden,
 * so each change is a real cross-fade instead of an image popping in late.
 */
export function RotatingImage() {
  const { active } = useContext(RotatorContext);
  const [shown, setShown] = useState<{ active: number; previous: number | null }>({
    active,
    previous: null,
  });
  if (shown.active !== active) setShown({ active, previous: shown.active });

  const next = (shown.active + 1) % SERVICES.length;
  // Keys keep one <img> per picture, so "next" turns into "current" without reloading.
  const layers = [...new Set([shown.previous, shown.active, next])].filter(
    (index): index is number => index !== null,
  );

  return (
    <>
      {layers.map((index) => {
        const { image, label } = SERVICES[index]!;
        const current = index === shown.active;
        const first = current && shown.previous === null;
        return (
          <Image
            key={image.src}
            src={image}
            sizes="(max-width: 1024px) 100vw, 50vw"
            preload={index === 0 && first}
            loading={index === 0 && first ? undefined : "eager"}
            fetchPriority={current ? "high" : "low"}
            alt={current ? `Enterprise IT Service: ${label}` : ""}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-[opacity,scale] duration-500 ease-out ${
              current
                ? "z-[2] scale-100 opacity-100"
                : index === shown.previous
                  ? "z-[1] scale-100 opacity-100"
                  : "z-0 scale-95 opacity-0"
            }`}
          />
        );
      })}
    </>
  );
}
