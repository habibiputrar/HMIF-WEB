import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MemberCard, MemberRow, splitMembers } from "@/components/editorial/members";
import { ArrowButton, Chip, Container, PageHeader, SectionHeading, StatusBadge } from "@/components/editorial/primitives";
import { Reveal } from "@/components/motion/reveal";
import { getUnitDetail } from "@/features/organization/public-data";
import { PageTransition } from "@/components/motion/page-transition";

type Props = PageProps<"/divisi/[period]/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { period, slug } = await params;
  const detail = await getUnitDetail(period, slug);
  if (!detail) return { title: "Divisi tidak ditemukan" };
  return {
    title: `${detail.unit.name}, Kabinet ${detail.cabinet.name} ${detail.period.label}`,
    description: `Pengurus ${detail.unit.name} Kabinet ${detail.cabinet.name} periode ${detail.period.label}.`,
  };
}

async function UnitContent({ params }: { params: Props["params"] }) {
  const { period, slug } = await params;
  // Tidak ada fallback diam-diam ke periode lain: unit dicari per slug + periode.
  const detail = await getUnitDetail(period, slug);
  if (!detail) notFound();
  const { leads, staff } = splitMembers(detail.members);
  const periodHref = `/kabinet/${detail.cabinet.slug}/${detail.period.slug}`;

  return (
    <>
      <PageHeader
        title={detail.unit.name}
        chips={
          <>
            <Chip tone="solid">Kabinet {detail.cabinet.name}</Chip>
            <Chip>{detail.period.label}</Chip>
            <StatusBadge status={detail.period.status} />
          </>
        }
        description={detail.unit.description ?? undefined}
        breadcrumbs={[
          { href: "/", label: "Beranda" },
          { href: "/kabinet", label: "Arsip Kabinet" },
          { href: periodHref, label: `${detail.cabinet.name} ${detail.period.label}` },
          { label: detail.unit.name },
        ]}
      />
      <Container className="space-y-20 py-16 md:py-24">
        {detail.members.length === 0 ? (
          <p className="text-lg text-muted-foreground">Data pengurus divisi ini belum diterbitkan.</p>
        ) : (
          <>
            {leads.length > 0 && (
              <section aria-labelledby="pimpinan-divisi">
                <SectionHeading id="pimpinan-divisi" index="01" title="Pimpinan divisi" />
                <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {leads.map((m, i) => (
                    <Reveal as="li" key={m.slug + m.title} delay={i * 90} className="relative">
                      <MemberCard member={m} index={i + 1} />
                    </Reveal>
                  ))}
                </ul>
              </section>
            )}
            {staff.length > 0 && (
              <section aria-labelledby="anggota-divisi">
                <SectionHeading id="anggota-divisi" index={leads.length > 0 ? "02" : "01"} title={`Anggota (${staff.length})`} />
                <Reveal>
                  <ul className="mt-10 max-w-3xl rounded-3xl border border-border bg-surface px-5">
                    {staff.map((m) => (
                      <MemberRow key={m.slug + m.title} member={m} />
                    ))}
                  </ul>
                </Reveal>
              </section>
            )}
          </>
        )}
        <ArrowButton href={periodHref} variant="ghost">
          Struktur kabinet lengkap
        </ArrowButton>
      </Container>
    </>
  );
}

export default function UnitPage(props: Props) {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <Container className="py-16">
            <p className="text-muted-foreground">Memuat data divisi</p>
          </Container>
        }
      >
        <UnitContent params={props.params} />
      </Suspense>
    </PageTransition>
  );
}
