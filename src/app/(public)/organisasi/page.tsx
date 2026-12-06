import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PeriodStructure } from "@/components/editorial/period-structure";
import { ArrowButton, Chip, PageHeader } from "@/components/editorial/primitives";
import { getPeriodDetail, getSite } from "@/features/organization/public-data";
import { PageTransition } from "@/components/motion/page-transition";

export const metadata: Metadata = {
  title: "Kepengurusan",
  description: "Struktur kepengurusan HMIF Universitas Andalas periode aktif.",
};

export default async function OrganisasiPage() {
  const site = await getSite();
  // 04-publik/02: jika periode aktif belum ada, arahkan ke arsip.
  if (!site.activePeriod) redirect("/kabinet");

  const detail = await getPeriodDetail(site.activePeriod.cabinetSlug, site.activePeriod.slug);
  if (!detail) redirect("/kabinet");

  return (
    <PageTransition>
      <>
        <PageHeader
          title={`Kabinet ${detail.cabinet.name}`}
          breadcrumbs={[{ href: "/", label: "Beranda" }, { label: "Kepengurusan" }]}
          chips={
            <>
              <Chip tone="solid">Periode {detail.period.label}</Chip>
              <Chip tone="accent">Kabinet aktif</Chip>
            </>
          }
          description={detail.cabinet.description ?? undefined}
        >
          <div className="mt-10">
            <ArrowButton href="/kabinet" variant="ghost">
              Arsip kabinet sebelumnya
            </ArrowButton>
          </div>
        </PageHeader>
        <PeriodStructure detail={detail} />
      </>
    </PageTransition>
  );
}
