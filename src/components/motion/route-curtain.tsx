"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useRef, useState, type ReactNode } from "react";

/**
 * Tirai antarmenu: panel navy menutup layar dari bawah, navigasi berjalan,
 * lalu panel tersingkap ke atas setelah halaman tujuan siap.
 * - Hanya untuk link menu (dipanggil lewat onNavigate di NavLinks/MobileNav).
 * - Klik dengan Ctrl/Cmd/tengah tidak melewati onNavigate, jadi tetap normal.
 * - prefers-reduced-motion: navigasi langsung tanpa tirai.
 * - Pengaman: bila halaman tidak berganti dalam 6 detik, tirai tetap dibuka.
 */

type Phase = "idle" | "cover" | "wait" | "reveal";
type Curtain = { go: (href: string, label: string) => void };

const CurtainContext = createContext<Curtain | null>(null);

export function useCurtain() {
  return useContext(CurtainContext);
}

function HexGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 2l8.66 5v10L12 22l-8.66-5V7z" fill="currentColor" />
    </svg>
  );
}

interface OverlayProps {
  phase: Phase;
  target: string | null;
  label: string;
  onCovered: () => void;
  onRevealed: () => void;
}

/** Bagian yang membaca pathname; berada di dalam Suspense agar prerender tidak terblokir. */
function CurtainOverlay({ phase, target, label, onCovered, onRevealed }: OverlayProps) {
  const pathname = usePathname();
  const visual: Phase = phase === "wait" && pathname === target ? "reveal" : phase;

  return (
    <div
      aria-hidden="true"
      data-phase={visual}
      onAnimationEnd={(e) => {
        if (e.target !== e.currentTarget) return;
        if (visual === "cover") onCovered();
        else if (visual === "reveal") onRevealed();
      }}
      style={{ viewTransitionName: "route-curtain" }}
      className="route-curtain fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-[#101a33] text-white"
    >
      <div aria-hidden="true" className="bg-grid absolute inset-0 opacity-50 [--foreground:#ffffff]" />
      <div className="absolute inset-x-0 top-0 h-1.5 bg-accent-cyan" />
      <div className="route-curtain-content relative flex flex-col items-center px-6 text-center">
        <span className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.3em] text-accent-cyan">
          <HexGlyph className="size-4" />
          HMIF Universitas Andalas
        </span>
        <span className="text-display mt-5 text-[56px] sm:text-[96px] lg:text-[128px]">{label}</span>
      </div>
    </div>
  );
}

export function RouteCurtainProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [label, setLabel] = useState("");
  const [target, setTarget] = useState<string | null>(null);
  const fallback = useRef<number | undefined>(undefined);

  const go = useCallback(
    (href: string, nextLabel: string) => {
      const path = new URL(href, window.location.href).pathname;
      if (path === window.location.pathname || phase !== "idle") return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(href);
        return;
      }
      setTarget(path);
      setLabel(nextLabel);
      setPhase("cover");
      window.clearTimeout(fallback.current);
      fallback.current = window.setTimeout(() => setPhase((p) => (p === "wait" ? "reveal" : p)), 6000);
    },
    [phase, router],
  );

  return (
    <CurtainContext.Provider value={{ go }}>
      {children}
      <Suspense fallback={null}>
        <CurtainOverlay
          phase={phase}
          target={target}
          label={label}
          onCovered={() => {
            setPhase("wait");
            router.push(target ?? "/", { transitionTypes: ["curtain"] });
          }}
          onRevealed={() => {
            window.clearTimeout(fallback.current);
            setTarget(null);
            setPhase("idle");
          }}
        />
      </Suspense>
    </CurtainContext.Provider>
  );
}
