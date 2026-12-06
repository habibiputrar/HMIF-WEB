import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PeriodStructure } from "@/components/editorial/period-structure";
import { Chip, Container, PageHeader, StatusBadge } from "@/components/editorial/primitives";
import { getPeriodDetail } from "@/features/organization/public-data";
import { PageTransition } from "@/components/motion/page-transition";

type Props = PageProps<"/kabinet/[cabinet]/[period]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cabinet, period } = await params;
  const detail = await getPeriodDetail(cabinet, period);
  if (!detail) return { title: "Kabinet tidak ditemukan" };
  return {
    title: `Kabinet ${detail.cabinet.name} ${detail.period.label}`,
    description: `Struktur kepengurusan Kabinet ${detail.cabinet.name} periode ${detail.period.label}.`,
  };
}

async function PeriodContent({ params }: { params: Props["params"] }) {
  const { cabinet, period } = await params;
  const detail = await getPeriodDetail(cabinet, period);
  if (!detail) notFound();

  return (
    <>
      <PageHeader
        title={`Kabinet ${detail.cabinet.name}`}
        chips={
          <>
            <Chip tone="solid">Periode {detail.period.label}</Chip>
            <StatusBadge status={detail.period.status} />
          </>
        }
        description={detail.cabinet.description ?? undefined}
        breadcrumbs={[
          { href: "/", label: "Beranda" },
          { href: "/kabinet", label: "Arsip Kabinet" },
          { label: `${detail.cabinet.name} ${detail.period.label}` },
        ]}
      >
        {detail.siblings.length > 1 && (
          <nav aria-label="Periode kabinet ini" className="mt-10">
            <p className="mb-3 text-sm font-medium text-muted-foreground">Periode kabinet ini</p>
            <ul className="flex flex-wrap gap-2">
              {detail.siblings.map((s) => {
                const current = s.slug === detail.period.slug;
                return (
                  <li key={s.slug}>
                    <Link
                      href={`/kabinet/${detail.cabinet.slug}/${s.slug}`}
                      aria-current={current ? "page" : undefined}
                      className={`inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold transition-colors ${
                        current
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-surface hover:border-foreground"
                      }`}
                    >
                      {s.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </PageHeader>
      <PeriodStructure detail={detail} />
    </>
  );
}

export default function PeriodPage(props: Props) {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <Container className="py-16">
            <p className="text-muted-foreground">Memuat data kabinet</p>
          </Container>
        }
      >
        <PeriodContent params={props.params} />
      </Suspense>
    </PageTransition>
  );
}
