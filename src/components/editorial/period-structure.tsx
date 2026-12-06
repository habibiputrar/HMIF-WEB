import { Reveal } from "@/components/motion/reveal";
import type { PeriodDetail } from "@/features/organization/public-data";
import { groupUnits } from "@/features/organization/public-data";
import { MemberCard, UnitBlock } from "./members";
import { Container, SectionHeading } from "./primitives";

/** Struktur satu periode: visi misi, pengurus inti, DPP, lalu divisi. */
export function PeriodStructure({ detail }: { detail: PeriodDetail }) {
  const { core, dpp, divisions } = groupUnits(detail.units);
  const coreMembers = core.flatMap((u) => u.members);
  const sections = [dpp.some((u) => u.members.length > 0), divisions.length > 0];
  let n = coreMembers.length > 0 ? 1 : 0;

  return (
    <Container className="space-y-20 py-16 md:space-y-28 md:py-24">
      {(detail.period.vision || detail.period.mission) && (
        <Reveal as="section" className="grid gap-10 md:grid-cols-2">
          <h2 className="sr-only">Visi dan misi periode</h2>
          {detail.period.vision && (
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent-text">Visi</p>
              <p className="mt-3 whitespace-pre-line font-heading text-2xl font-bold leading-snug">{detail.period.vision}</p>
            </div>
          )}
          {detail.period.mission && (
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent-text">Misi</p>
              <p className="mt-3 whitespace-pre-line text-lg text-muted-foreground">{detail.period.mission}</p>
            </div>
          )}
        </Reveal>
      )}

      {coreMembers.length > 0 && (
        <section aria-labelledby="pengurus-inti">
          <SectionHeading id="pengurus-inti" index="01" title="Pengurus inti" />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {coreMembers.map((m, i) => (
              <Reveal as="li" key={m.slug + m.title} delay={i * 80} className="relative">
                <MemberCard member={m} index={i + 1} />
              </Reveal>
            ))}
          </ul>
        </section>
      )}

      {sections[0] && (
        <section aria-labelledby="dpp" className="space-y-8">
          <SectionHeading id="dpp" index={String(++n).padStart(2, "0")} title="Dewan Penasihat" />
          {dpp.map((u, i) => (
            <UnitBlock key={u.slug} unit={u} periodSlug={detail.period.slug} index={i + 1} showLink={false} />
          ))}
        </section>
      )}

      {sections[1] && (
        <section aria-labelledby="divisi" className="space-y-6">
          <SectionHeading
            id="divisi"
            index={String(++n).padStart(2, "0")}
            title="Divisi"
            description={`${divisions.length} divisi pada periode ${detail.period.label}.`}
          />
          {divisions.map((u, i) => (
            <UnitBlock key={u.slug} unit={u} periodSlug={detail.period.slug} index={i + 1} />
          ))}
        </section>
      )}

      {detail.units.every((u) => u.members.length === 0) && (
        <p className="text-lg text-muted-foreground">Data kepengurusan periode ini belum diterbitkan.</p>
      )}
    </Container>
  );
}
