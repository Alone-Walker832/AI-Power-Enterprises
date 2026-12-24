"use client";

import { useEffect, useRef, useState } from "react";

/** Counts up once when scrolled into view. */
export function AnimatedCounter({ value, label }: { value: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // Only plain figures ("100+", "8", "30 Mins") animate. Anything else, such as
  // "24/7 × 365", is shown exactly as written.
  const [, digits, suffix] = value.match(/^(\d+)(\D*)$/) ?? [];
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !digits) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const startTime = performance.now();
        frame = requestAnimationFrame(function update(time: number) {
          const progress = Math.min(Math.max((time - startTime) / 1500, 0), 1);
          setCount(Math.floor(progress * Number(digits)));
          if (progress < 1) frame = requestAnimationFrame(update);
        });
      },
      { rootMargin: "-40px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [digits]);

  return (
    <div ref={ref} className="text-center">
      <p className="font-display text-2xl font-bold text-primary lg:text-3xl transition-all">
        {count === null ? value : `${count}${suffix}`}
      </p>
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
