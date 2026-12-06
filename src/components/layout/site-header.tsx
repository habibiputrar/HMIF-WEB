import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getSite } from "@/features/organization/public-data";
import { HeaderShell } from "./header-shell";
import { MobileNav } from "./mobile-nav";
import { buildNav } from "./build-nav";
import { NavLinks, NavLinksList } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const site = await getSite();
  const items = buildNav(site);

  return (
    <HeaderShell>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        Lewati ke konten
      </a>
      <div className="mx-auto flex h-[72px] w-full max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-5 md:px-8 lg:px-10">
        <Link href="/" className="flex min-h-11 items-center gap-3 rounded-md" aria-label="HMIF Universitas Andalas, beranda">
          <Image
            src="/assets/logos/hmif/hmif-primary.png"
            alt=""
            width={40}
            height={40}
            priority
            className="size-10 rounded-full dark:ring-1 dark:ring-white/20"
          />
          <span className="flex flex-col leading-tight">
            <span className="font-heading text-base font-extrabold tracking-tight">HMIF</span>
            <span className="text-xs text-muted-foreground">Universitas Andalas</span>
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <Suspense fallback={<NavLinksList items={items} pathname={null} />}>
            <NavLinks items={items} />
          </Suspense>
          <ThemeToggle />
          <Suspense fallback={<span className="inline-flex size-11 md:hidden" aria-hidden="true" />}>
            <MobileNav items={items} />
          </Suspense>
        </div>
      </div>
    </HeaderShell>
  );
}
