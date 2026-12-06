import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar, Breadcrumbs, Chip, Container, SectionHeading, StatusBadge } from "@/components/editorial/primitives";
import { Reveal } from "@/components/motion/reveal";
import { getPersonProfile } from "@/features/organization/public-data";
import { publicMediaUrl } from "@/lib/data/public-rpc";
import { PageTransition } from "@/components/motion/page-transition";
import { FORWARD } from "@/components/motion/page-transition";

type Props = PageProps<"/pengurus/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const person = await getPersonProfile(slug);
  if (!person) return { title: "Pengurus tidak ditemukan" };
  const latest = person.history[0];
  // Metadata hanya dari data publik: nama dan jabatan, tanpa NIM/kode PDH/username.
  return {
    title: person.name,
    description: latest
      ? `${latest.title} ${latest.unitName}, Kabinet ${latest.cabinetName} ${latest.periodLabel}.`
      : undefined,
  };
}

async function PersonContent({ params }: { params: Props["params"] }) {
  const { slug } = await params;
  const person = await getPersonProfile(slug);
  if (!person) notFound();
  const latest = person.history[0];
  const cabinets = new Set(person.history.map((h) => h.cabinetSlug)).size;

  return (
    <>
      <header className="relative isolate -mt-[72px] overflow-hidden border-b border-border pt-[72px]">
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
        <Container className="pb-14 pt-8 md:pb-20 md:pt-12">
          <Breadcrumbs
            items={[{ href: "/", label: "Beranda" }, { href: "/kabinet", label: "Arsip Kabinet" }, { label: person.name }]}
          />
          <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end">
            <div className="animate-rise">
              <Avatar name={person.name} src={publicMediaUrl(person.photo)} size={128} tone="bold" />
            </div>
            <div className="min-w-0">
              {latest && (
                <p className="animate-rise text-xs font-bold uppercase tracking-[0.14em] text-accent-text">
                  {latest.title}
                </p>
              )}
              <h1 className="text-display animate-rise mt-3 text-[44px] [animation-delay:80ms] sm:text-6xl md:text-7xl">
                {person.name}
              </h1>
              <div className="animate-rise mt-6 flex flex-wrap gap-2 [animation-delay:160ms]">
                <Chip tone="solid">{person.history.length} jabatan</Chip>
                <Chip>{cabinets} kabinet</Chip>
              </div>
            </div>
          </div>
          {person.bio && <p className="mt-8 max-w-2xl text-lg">{person.bio}</p>}
        </Container>
      </header>

      <Container className="py-16 md:py-24">
        <SectionHeading index="01" title="Riwayat kepengurusan" />
        <ol className="relative mt-12 max-w-4xl">
          <span aria-hidden="true" className="absolute bottom-6 left-[27px] top-6 w-px bg-border" />
          {person.history.map((h, i) => (
            <Reveal as="li" key={`${h.periodSlug}-${h.unitSlug}-${h.title}`} delay={i * 80} className="relative pb-6 pl-20 last:pb-0">
              <span
                aria-hidden="true"
                className={`absolute left-0 top-4 inline-flex size-14 items-center justify-center rounded-2xl font-heading text-sm font-extrabold tabular-nums ${
                  h.periodStatus === "active" ? "bg-accent-cyan text-[#101a33]" : "border border-border bg-surface text-muted-foreground"
                }`}
              >
                {String(person.history.length - i).padStart(2, "0")}
              </span>
              <div className="group relative rounded-3xl border border-border bg-surface p-6 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-accent-teal/60">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <StatusBadge status={h.periodStatus} />
                  <span className="font-heading text-sm font-bold text-muted-foreground">{h.periodLabel}</span>
                </div>
                <Link
                  href={`/kabinet/${h.cabinetSlug}/${h.periodSlug}`} transitionTypes={FORWARD}
                  className="mt-4 flex items-start justify-between gap-3 font-heading text-2xl font-extrabold tracking-tight after:absolute after:inset-0 after:rounded-3xl"
                >
                  Kabinet {h.cabinetName}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-hover:rotate-45 group-hover:text-foreground"
                  />
                </Link>
                <p className="mt-2 text-muted-foreground">
                  <span className="font-semibold text-foreground">{h.title}</span>, {h.unitName}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </>
  );
}

export default function PersonPage(props: Props) {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <Container className="py-16">
            <p className="text-muted-foreground">Memuat profil</p>
          </Container>
        }
      >
        <PersonContent params={props.params} />
      </Suspense>
    </PageTransition>
  );
}
