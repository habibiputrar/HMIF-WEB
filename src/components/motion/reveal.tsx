"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

/**
 * Muncul saat di-scroll. Server merender konten terlihat; setelah mount, elemen
 * yang masih di bawah layar disembunyikan lalu dimunculkan sekali saat 15% terlihat.
 * Tanpa JS atau dengan prefers-reduced-motion, konten langsung terlihat.
 */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9) return; // sudah terlihat: jangan disembunyikan

    el.dataset.reveal = "hidden";
    el.style.transitionDelay = `${delay}ms`;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.dataset.reveal = "shown";
            observer.disconnect();
          }
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [delay]);

  return (
    <Tag ref={ref} data-reveal="" className={className}>
      {children}
    </Tag>
  );
}
