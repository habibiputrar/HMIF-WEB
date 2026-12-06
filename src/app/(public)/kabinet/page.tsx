import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Chip, Container, PageHeader, StatusBadge } from "@/components/editorial/primitives";
import { Reveal } from "@/components/motion/reveal";
import { Spotlight } from "@/components/motion/spotlight";
import { getCabinetArchive } from "@/features/organization/public-data";
import { PageTransition } from "@/components/motion/page-transition";
import { FORWARD } from "@/components/motion/page-transition";

export const metadata: Metadata = {
  title: "Arsip Kabinet",
  description: "Arsip kabinet dan periode kepengurusan HMIF Universitas Andalas.",
};

export default async function KabinetArchivePage() {
  const cabinets = await getCabinetArchive();
  const periodCount = cabinets.reduce((n, c) => n + c.periods.length, 0);

  return (
    <PageTransition>
      <>
        <PageHeader
          title="Arsip Kabinet"
          breadcrumbs={[{ href: "/", label: "Beranda" }, { label: "Arsip Kabinet" }]}
          chips={
            cabinets.length > 0 ? (
              <>
                <Chip tone="solid">{cabinets.length} kabinet</Chip>
                <Chip>{periodCount} periode</Chip>
              </>
            ) : undefined
          }
          description="Setiap kepengurusan tercatat per periode dan tetap bisa dibuka setelah purna tugas."
        />
        <Container className="py-16 md:py-24">
          {cabinets.length === 0 ? (
            <p className="text-lg text-muted-foreground">Arsip kabinet belum diterbitkan.</p>
          ) : (
            <ol className="space-y-20">
              {cabinets.map((cabinet, ci) => (
                <Reveal as="li" key={cabinet.slug} className="grid gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-4">
                    <p className="font-heading text-sm font-bold tabular-nums text-accent-text">
                      {String(ci + 1).padStart(2, "0")}
                    </p>
                    <h2 className="text-display mt-3 text-5xl md:text-6xl">{cabinet.name}</h2>
                    {cabinet.description && <p className="mt-4 text-muted-foreground">{cabinet.description}</p>}
                    {cabinet.periods.length > 1 && (
                      <p className="mt-4 text-muted-foreground">Menjabat {cabinet.periods.length} periode</p>
                    )}
                  </div>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
                    {cabinet.periods.map((period) => (
                      <li key={period.slug} className="relative">
                        <Spotlight className="group flex h-full flex-col rounded-3xl border border-border bg-surface p-7 transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-accent-teal/60">
                          <div className="flex items-center justify-between gap-3">
                            <StatusBadge status={period.status} />
                            <ArrowUpRight
                              aria-hidden="true"
                              className="size-6 text-muted-foreground transition-transform duration-300 group-hover:rotate-45 group-hover:text-foreground"
                            />
                          </div>
                          <Link
                            href={`/kabinet/${cabinet.slug}/${period.slug}`} transitionTypes={FORWARD}
                            className="text-display mt-10 text-5xl after:absolute after:inset-0 after:rounded-3xl"
                          >
                            {period.label}
                          </Link>
                          {period.leaders.length > 0 && (
                            <dl className="mt-6 space-y-2 text-sm">
                              {period.leaders.map((l) => (
                                <div key={l.slug + l.title}>
                                  <dt className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{l.title}</dt>
                                  <dd className="mt-0.5 font-semibold">{l.name}</dd>
                                </div>
                              ))}
                            </dl>
                          )}
                          <p className="mt-auto pt-6 text-sm text-muted-foreground">
                            <span className="font-heading text-xl font-extrabold text-foreground">{period.memberCount}</span>{" "}
                            pengurus
                          </p>
                        </Spotlight>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ))}
            </ol>
          )}
        </Container>
      </>
    </PageTransition>
  );
}
