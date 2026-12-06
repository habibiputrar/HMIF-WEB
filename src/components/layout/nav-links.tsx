"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCurtain } from "@/components/motion/route-curtain";
import { isActive, transitionFor, type NavItem } from "./nav";

export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const curtain = useCurtain();
  return <NavLinksList items={items} pathname={pathname} onGo={curtain?.go} />;
}

/** Versi tanpa hook, dipakai juga sebagai fallback Suspense pada prerender. */
export function NavLinksList({
  items,
  pathname,
  onGo,
}: {
  items: NavItem[];
  pathname: string | null;
  onGo?: (href: string, label: string) => void;
}) {
  return (
    <nav aria-label="Menu utama" className="hidden md:block">
    <ul className="flex items-center gap-1">
      {items.map((item) => {
        const active = pathname !== null && isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              transitionTypes={pathname ? transitionFor(items, pathname, item.href) : undefined}
              onNavigate={(e) => {
                if (!onGo) return;
                e.preventDefault();
                onGo(item.href, item.label);
              }}
              aria-current={active ? "page" : undefined}
              className={`relative inline-flex h-10 items-center rounded-full px-4 text-[15px] font-semibold transition-colors ${
                active
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
    </nav>
  );
}
