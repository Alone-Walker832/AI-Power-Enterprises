import type { CSSProperties } from "react";

/**
 * Scroll reveal without a client component: spread the result on any element.
 * <RevealObserver> hides what is still below the screen and plays the CSS animation in styles.css.
 */
export function reveal({
  x = 0,
  y = 0,
  scale = 1,
  delay = 0,
}: { x?: number; y?: number; scale?: number; delay?: number } = {}) {
  return {
    "data-reveal": "",
    style: {
      "--rx": `${x}px`,
      "--ry": `${y}px`,
      "--rs": scale,
      "--rd": `${delay}s`,
    } as CSSProperties,
  };
}
