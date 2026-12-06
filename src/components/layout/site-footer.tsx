import { ArrowUpRight, AtSign, Mail, MapPin, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Chip } from "@/components/editorial/primitives";
import { SOCIAL_KEYS, getSite, publicContacts } from "@/features/organization/public-data";
import { FTI_LOCATION } from "@/features/organization/location";
import { buildNav } from "./build-nav";

const CONTACT_ICON = { email: Mail, address: MapPin, whatsapp: MessageCircle, line: MessageCircle } as const;

// Tautan resmi institusi. Tambah tautan fakultas/departemen setelah URL resminya dipastikan.
const RELATED_LINKS = [{ href: "https://www.unand.ac.id", label: "Universitas Andalas" }];

function FooterHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{children}</h2>;
}

export async function SiteFooter() {
  const site = await getSite();
  const items = buildNav(site);
  const all = publicContacts(site);
  const contacts = all.filter((c) => !SOCIAL_KEYS.has(c.key));
  const hasAddress = contacts.some((c) => c.key === "address");
  const socials = all.filter((c) => SOCIAL_KEYS.has(c.key));
  const hasPrivacy = site.pages.some((p) => p.slug === "privasi");
  const linkClass = "inline-flex min-h-9 items-center gap-1.5 text-[15px] font-medium hover:text-link hover:underline";

  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto grid w-full max-w-[1240px] gap-12 px-4 py-16 sm:px-5 md:grid-cols-2 md:px-8 lg:grid-cols-12 lg:px-10">
        <div className="lg:col-span-4">
          <div className="flex items-center gap-3">
            <Image
              src="/assets/logos/hmif/hmif-primary.png"
              alt=""
              width={56}
              height={56}
              className="size-14 rounded-full dark:ring-1 dark:ring-white/20"
            />
            <div className="leading-tight">
              <p className="font-heading text-lg font-extrabold">HMIF Universitas Andalas</p>
              <p className="text-sm text-muted-foreground">Himpunan Mahasiswa Informatika</p>
            </div>
          </div>
          {site.activePeriod && (
            <div className="mt-6 flex flex-wrap gap-2">
              <Chip tone="solid">Kabinet {site.activePeriod.cabinetName}</Chip>
              <Chip>{site.activePeriod.label}</Chip>
            </div>
          )}
        </div>

        <nav aria-label="Tautan footer" className="lg:col-span-2">
          <FooterHeading>Jelajahi</FooterHeading>
          <ul className="mt-4 space-y-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
            {hasPrivacy && (
              <li>
                <Link href="/privasi" className={linkClass}>
                  Kebijakan Privasi
                </Link>
              </li>
            )}
          </ul>
        </nav>

        <div className="lg:col-span-2">
          <FooterHeading>Tautan terkait</FooterHeading>
          <ul className="mt-4 space-y-1">
            {RELATED_LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} rel="noopener noreferrer" className={linkClass}>
                  {l.label}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-8 lg:col-span-4">
            {!hasAddress && (
              <div>
                <FooterHeading>Lokasi</FooterHeading>
                <Link href="/kontak#lokasi" className="group mt-4 flex items-start gap-3 text-[15px]">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border group-hover:border-foreground">
                    <MapPin className="size-4" aria-hidden="true" />
                  </span>
                  <span className="pt-1.5">
                    <span className="block font-semibold group-hover:text-link group-hover:underline">{FTI_LOCATION.short}</span>
                    <span className="block text-muted-foreground">{FTI_LOCATION.addressLines.join(", ")}</span>
                  </span>
                </Link>
              </div>
            )}
            {contacts.length > 0 && (
              <div>
                <FooterHeading>Kontak</FooterHeading>
                <ul className="mt-4 space-y-3">
                  {contacts.map((c) => {
                    const Icon = CONTACT_ICON[c.key as keyof typeof CONTACT_ICON] ?? AtSign;
                    return (
                      <li key={c.key} className="flex items-start gap-3 text-[15px]">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="pt-1.5">
                          <span className="sr-only">{c.label}: </span>
                          {c.href ? (
                            <a href={c.href} rel="noopener noreferrer" className="break-words font-medium hover:text-link hover:underline">
                              {c.value}
                            </a>
                          ) : (
                            <span className="text-muted-foreground">{c.value}</span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {socials.length > 0 && (
              <div>
                <FooterHeading>Ikuti kami</FooterHeading>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {socials.map((c) => (
                    <li key={c.key}>
                      <a
                        href={c.href ?? undefined}
                        rel="noopener noreferrer"
                        className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-bold transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
                      >
                        {c.label}
                        <ArrowUpRight className="size-4 transition-transform group-hover:rotate-45" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
        </div>
      </div>
      <div aria-hidden="true" className="overflow-hidden border-t border-border">
        <p className="text-display mx-auto -mb-[0.18em] w-full max-w-[1240px] select-none px-4 pt-6 text-[26vw] text-surface-muted sm:px-5 md:px-8 lg:px-10 lg:text-[300px]">
          HMIF
        </p>
      </div>
    </footer>
  );
}
