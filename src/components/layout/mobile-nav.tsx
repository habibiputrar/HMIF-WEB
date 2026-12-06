"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useCurtain } from "@/components/motion/route-curtain";
import { isActive, transitionFor, type NavItem } from "./nav";

/**
 * Drawer mobile memakai <dialog> modal: fokus terkurung di dalam, Esc menutup,
 * dan fokus kembali ke tombol pembuka. Klik di luar panel juga menutup.
 */
export function MobileNav({ items }: { items: NavItem[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const curtain = useCurtain();

  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  const open = () => dialogRef.current?.showModal();
  const close = () => {
    dialogRef.current?.close();
    triggerRef.current?.focus();
  };

  return (
    <div className="md:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={open}
        className="inline-flex size-11 items-center justify-center rounded-md text-foreground hover:bg-surface-muted"
        aria-label="Buka menu"
        aria-haspopup="dialog"
      >
        <Menu className="size-6" aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu utama"
        onClick={(e) => {
          if (e.target === dialogRef.current) close();
        }}
        className="m-0 ml-auto h-dvh max-h-none w-[min(22rem,88vw)] max-w-none bg-surface p-0 text-foreground backdrop:bg-black/40 open:animate-[rise-in_200ms_var(--ease-entrance)]"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <span className="font-heading text-base font-semibold">Menu</span>
            <button
              type="button"
              onClick={close}
              className="inline-flex size-11 items-center justify-center rounded-md hover:bg-surface-muted"
              aria-label="Tutup menu"
            >
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-2 py-3">
            <ul className="space-y-1">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      transitionTypes={transitionFor(items, pathname, item.href)}
                      onNavigate={(e) => {
                        if (!curtain) return;
                        e.preventDefault();
                        dialogRef.current?.close();
                        curtain.go(item.href, item.label);
                      }}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-12 items-center rounded-md px-3 text-base font-medium ${
                        active ? "bg-surface-muted text-foreground" : "text-muted-foreground hover:bg-surface-muted"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </dialog>
    </div>
  );
}
