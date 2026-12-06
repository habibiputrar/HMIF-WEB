"use client";

import { useState } from "react";
import { HexNetwork } from "./hex-network";

/**
 * Intro pembuka, sekali per sesi tab. Markup ikut dirender server dan
 * menghilang sendiri lewat animasi CSS (tetap hilang walau JS gagal).
 * Skrip kecil menandai <html data-intro-seen> bila intro sudah pernah tampil.
 * Klik di mana saja untuk melewati. prefers-reduced-motion: tidak ditampilkan.
 */
const SEEN_SCRIPT = `try{if(sessionStorage.getItem("hmif-intro")){document.documentElement.setAttribute("data-intro-seen","")}else{sessionStorage.setItem("hmif-intro","1")}}catch(e){document.documentElement.setAttribute("data-intro-seen","")}`;

const LETTERS = ["H", "M", "I", "F"];

export function IntroSplash() {
  const [skipped, setSkipped] = useState(false);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SEEN_SCRIPT }} />
      <div
        aria-hidden="true"
        data-skipped={skipped || undefined}
        onClick={() => setSkipped(true)}
        onAnimationEnd={(e) => {
          // Intro selesai: animasi halaman berikutnya tidak perlu ditunda lagi.
          if (e.target === e.currentTarget) document.documentElement.setAttribute("data-intro-seen", "");
        }}
        className="intro-splash fixed inset-0 z-[80] flex cursor-pointer items-center justify-center overflow-hidden bg-[#101a33] text-white"
      >
        <div className="bg-grid absolute inset-0 opacity-50 [--foreground:#ffffff]" />
        <div className="relative flex flex-col items-center px-6">
          <div className="intro-mark w-40 [--foreground:#ffffff] [--primary:#1a2b57] sm:w-52">
            <HexNetwork />
          </div>
          <p className="text-display mt-4 flex overflow-hidden text-[88px] leading-none sm:text-[140px]">
            {LETTERS.map((l, i) => (
              <span key={l} className="intro-letter inline-block" style={{ animationDelay: `${250 + i * 90}ms` }}>
                {l}
              </span>
            ))}
          </p>
          <p className="intro-sub mt-3 text-sm font-bold uppercase tracking-[0.35em] text-accent-cyan">
            Universitas Andalas
          </p>
          <div className="mt-10 h-1 w-56 overflow-hidden rounded-full bg-white/15">
            <div className="intro-progress h-full w-full origin-left bg-accent-cyan" />
          </div>
        </div>
        <span className="absolute bottom-8 text-xs font-medium text-white/50">Ketuk untuk melewati</span>
      </div>
    </>
  );
}
