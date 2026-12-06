import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import { LocationMap } from "@/components/editorial/location-map";
import { ArrowButton, Container, PageHeader, SectionHeading } from "@/components/editorial/primitives";
import { PageTransition } from "@/components/motion/page-transition";
import { Reveal } from "@/components/motion/reveal";
import { Spotlight } from "@/components/motion/spotlight";
import { getFaq, getSite, publicContacts } from "@/features/organization/public-data";

export const metadata: Metadata = {
  title: "Kontak & Lokasi",
  description: "Kontak resmi dan lokasi HMIF di Fakultas Teknologi Informasi Universitas Andalas.",
};

export default async function KontakPage() {
  const [site, faq] = await Promise.all([getSite(), getFaq()]);
  const contacts = publicContacts(site);
  let n = 0;
  const next = () => String(++n).padStart(2, "0");

  return (
    <PageTransition>
      <PageHeader
        title="Kontak & Lokasi"
        description="Kanal resmi dan lokasi HMIF Universitas Andalas."
        breadcrumbs={[{ href: "/", label: "Beranda" }, { label: "Kontak" }]}
      />
      <Container className="space-y-20 py-16 md:space-y-28 md:py-24">
        {contacts.length > 0 && (
          <section aria-labelledby="kanal">
            <SectionHeading id="kanal" index={next()} title="Kanal resmi" />
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {contacts.map((c, i) => (
                <Reveal as="li" key={c.key} delay={i * 80} className="relative">
                  <Spotlight className="group flex h-full flex-col rounded-3xl border border-border bg-surface p-7 transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-accent-teal/60">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent-text">{c.label}</p>
                    {c.href ? (
                      <a
                        href={c.href}
                        rel="noopener noreferrer"
                        className="mt-4 flex items-start justify-between gap-3 break-words font-heading text-2xl font-extrabold after:absolute after:inset-0 after:rounded-3xl"
                      >
                        {c.value}
                        <ArrowUpRight
                          aria-hidden="true"
                          className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-hover:rotate-45 group-hover:text-foreground"
                        />
                      </a>
                    ) : (
                      <p className="mt-4 break-words font-heading text-2xl font-extrabold">{c.value}</p>
                    )}
                  </Spotlight>
                </Reveal>
              ))}
            </ul>
          </section>
        )}

        <section id="lokasi" aria-labelledby="judul-lokasi" className="scroll-mt-28">
          <SectionHeading
            id="judul-lokasi"
            index={next()}
            title="Lokasi"
            description="Fakultas Teknologi Informasi, Kampus Universitas Andalas Limau Manis."
          />
          <Reveal className="mt-10">
            <LocationMap tall />
          </Reveal>
        </section>

        {faq.length > 0 && <ArrowButton href="/faq" variant="ghost">Pertanyaan yang sering diajukan</ArrowButton>}
      </Container>
    </PageTransition>
  );
}
