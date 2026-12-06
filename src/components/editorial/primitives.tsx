import { ArrowUpRight, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BACK } from "@/components/motion/page-transition";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1240px] px-4 sm:px-5 md:px-8 lg:px-10 ${className}`}>{children}</div>;
}

export interface Crumb {
  href?: string;
  label: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />}
            {item.href ? (
              <Link href={item.href} transitionTypes={BACK} className="rounded hover:text-foreground hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-foreground">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Label kecil berhuruf kapital untuk konteks di atas judul. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent-text">
      <span aria-hidden="true" className="h-px w-8 bg-accent-teal" />
      {children}
    </span>
  );
}

/** Chip info; dipakai sebagai pengganti pemisah titik di tengah teks. */
export function Chip({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "accent" | "solid" }) {
  const styles = {
    neutral: "border-border bg-surface text-foreground",
    accent: "border-accent-teal/40 bg-accent-teal/10 text-accent-text",
    solid: "border-foreground bg-foreground text-background",
  } as const;
  return (
    <span className={`inline-flex h-8 items-center rounded-full border px-3 text-sm font-semibold ${styles[tone]}`}>
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  eyebrow,
  description,
  breadcrumbs,
  chips,
  children,
}: {
  title: string;
  eyebrow?: ReactNode;
  description?: ReactNode;
  breadcrumbs?: Crumb[];
  chips?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="relative isolate -mt-[72px] overflow-hidden border-b border-border pt-[72px]">
      <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="absolute -right-24 -top-24 -z-10 size-[420px] rotate-12 rounded-[64px] border border-accent-teal/25"
      />
      <Container className="pb-12 pt-8 md:pb-16 md:pt-12">
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
        {eyebrow && <div className="mt-8">{eyebrow}</div>}
        <h1
          className={`animate-rise text-display ${eyebrow ? "mt-4" : "mt-8"} max-w-5xl text-[44px] sm:text-6xl md:text-7xl lg:text-[88px]`}
        >
          {title}
        </h1>
        {chips && <div className="animate-rise mt-6 flex flex-wrap gap-2 [animation-delay:100ms]">{chips}</div>}
        {description && (
          <div className="animate-rise mt-6 max-w-2xl text-lg text-muted-foreground [animation-delay:160ms]">
            {description}
          </div>
        )}
        {children}
      </Container>
    </header>
  );
}

export function SectionHeading({
  id,
  index,
  title,
  description,
  action,
}: {
  id?: string;
  index?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        {index && <p className="font-heading text-sm font-bold tabular-nums text-accent-text">{index}</p>}
        <h2 id={id} className="text-display mt-2 text-[40px] md:text-6xl">
          {title}
        </h2>
        {description && <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-11 items-center gap-1.5 font-semibold text-link underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}

export function ArrowButton({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost";
}) {
  const base =
    "group inline-flex min-h-14 items-center gap-3 rounded-full pl-6 pr-2 text-base font-bold transition-[transform,background-color] duration-200 hover:-translate-y-0.5 active:translate-y-0";
  const styles =
    variant === "primary"
      ? "bg-foreground text-background"
      : "border border-border bg-surface text-foreground hover:bg-surface-muted";
  return (
    <Link href={href} className={`${base} ${styles}`}>
      {children}
      <span
        aria-hidden="true"
        className={`inline-flex size-10 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-45 ${
          variant === "primary" ? "bg-accent-cyan text-[#101a33]" : "bg-foreground text-background"
        }`}
      >
        <ArrowUpRight className="size-5" />
      </span>
    </Link>
  );
}

export function StatusBadge({ status }: { status: "active" | "archived" }) {
  return status === "active" ? (
    <span className="inline-flex h-7 items-center rounded-full bg-accent-cyan px-3 text-xs font-bold uppercase tracking-wider text-[#101a33]">
      Aktif
    </span>
  ) : (
    <span className="inline-flex h-7 items-center rounded-full border border-border px-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
      Arsip
    </span>
  );
}

function initials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\s-]/gu, " ")
    .split(/\s+/)
    .filter((p) => p.length > 1 || /\p{Lu}/u.test(p));
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase() || "?";
}

export function Avatar({
  name,
  src,
  size = 48,
  tone = "muted",
}: {
  name: string;
  src: string | null;
  size?: number;
  tone?: "muted" | "bold";
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-2xl object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl font-heading font-extrabold ${
        tone === "bold" ? "bg-[#1a2b57] text-white dark:bg-accent-cyan dark:text-[#101a33]" : "bg-surface-muted text-primary ring-1 ring-border"
      }`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {initials(name)}
    </span>
  );
}
