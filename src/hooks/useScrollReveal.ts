import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

interface Options {
  /** Fraction of the element visible before it reveals. */
  threshold?: number;
  /** Reveal only once, then stop observing. */
  once?: boolean;
}

/**
 * Reveals an element when it scrolls into view via IntersectionObserver.
 * Returns a ref to attach and a boolean `visible`.
 *
 * Respects reduced-motion: when the user prefers less motion, the element
 * is considered visible immediately (no transition to animate).
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>({
  threshold = 0.15,
  once = true,
}: Options = {}) {
  const ref = useRef<T | null>(null);
  const reduced = usePrefersReducedMotion();
  const [visible, setVisible] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        }
      },
      { threshold }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, once, reduced]);

  return { ref, visible } as const;
}
