import { ViewTransition, type ReactNode } from "react";

/**
 * Transisi antarhalaman (View Transitions API lewat React <ViewTransition>).
 * - nav-forward : masuk lebih dalam (kartu ke detail, menu ke kanan)
 * - nav-back    : kembali (breadcrumb, menu ke kiri)
 * - tanpa tipe  : fade dan naik sedikit
 * Dipasang di tiap page.tsx, bukan layout, karena layout tidak ikut enter/exit.
 * Browser tanpa dukungan tetap berpindah halaman normal tanpa animasi.
 */
const TYPES = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  // Navigasi menu memakai tirai (RouteCurtain); animasi halaman dimatikan agar tidak menembus tirai.
  curtain: "none",
  default: "page-fade",
} as const;

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={TYPES} exit={TYPES} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

export const FORWARD = ["nav-forward"];
export const BACK = ["nav-back"];
export const CURTAIN = ["curtain"];
