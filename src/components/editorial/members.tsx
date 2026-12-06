import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { Spotlight } from "@/components/motion/spotlight";
import type { PublicMember, PublicUnit } from "@/features/organization/public-data";
import { publicMediaUrl } from "@/lib/data/public-rpc";
import { Avatar } from "./primitives";
import { FORWARD } from "@/components/motion/page-transition";

const LEAD_POSITIONS = new Set([
  "ketua_himpunan",
  "wakil_ketua_himpunan",
  "sekretaris_umum",
  "bendahara_umum",
  "ketua_dpp",
  "wakil_ketua_dpp",
  "koordinator",
  "sekretaris_bendahara",
  "sekretaris",
  "bendahara",
]);

export function splitMembers(members: PublicMember[]) {
  return {
    leads: members.filter((m) => LEAD_POSITIONS.has(m.positionKey)),
    staff: members.filter((m) => !LEAD_POSITIONS.has(m.positionKey)),
  };
}

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Kartu pimpinan: besar, bernomor, sorotan mengikuti kursor. Tidak pernah memuat NIM. */
export function MemberCard({ member, index }: { member: PublicMember; index?: number }) {
  return (
    <Spotlight className="group h-full rounded-3xl border border-border bg-surface p-6 transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-accent-teal/60">
      <div className="flex items-start justify-between">
        <Avatar name={member.name} src={publicMediaUrl(member.photo)} size={72} tone="bold" />
        {index !== undefined && (
          <span className="font-heading text-sm font-bold tabular-nums text-muted-foreground">{pad(index)}</span>
        )}
      </div>
      <p className="mt-8 text-xs font-bold uppercase tracking-[0.12em] text-accent-text">{member.title}</p>
      <Link
        href={`/pengurus/${member.slug}`} transitionTypes={FORWARD}
        className="mt-2 flex items-start justify-between gap-3 font-heading text-xl font-extrabold leading-tight tracking-tight after:absolute after:inset-0 after:rounded-3xl"
      >
        <span>{member.name}</span>
        <ArrowUpRight
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
        />
      </Link>
    </Spotlight>
  );
}

export function MemberRow({ member }: { member: PublicMember }) {
  return (
    <li className="group relative flex min-h-14 items-center gap-3 border-b border-border py-2.5 last:border-b-0">
      <Avatar name={member.name} src={publicMediaUrl(member.photo)} size={40} />
      <Link
        href={`/pengurus/${member.slug}`} transitionTypes={FORWARD}
        className="min-w-0 flex-1 font-semibold after:absolute after:inset-0 group-hover:text-link"
      >
        {member.name}
      </Link>
      <span className="text-sm text-muted-foreground">{member.title}</span>
    </li>
  );
}

export function UnitBlock({
  unit,
  periodSlug,
  index,
  showLink = true,
}: {
  unit: PublicUnit;
  periodSlug: string;
  index: number;
  showLink?: boolean;
}) {
  const { leads, staff } = splitMembers(unit.members);
  if (unit.members.length === 0) return null;

  return (
    <Reveal as="section" className="rounded-[28px] border border-border bg-surface p-6 md:p-10">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-heading text-sm font-bold tabular-nums text-accent-text">{pad(index)}</p>
          <h3 id={`unit-${unit.slug}`} className="text-display mt-3 text-4xl md:text-5xl">
            {unit.name}
          </h3>
          <p className="mt-4 text-muted-foreground">
            <span className="font-heading text-2xl font-extrabold text-foreground">{unit.members.length}</span> pengurus
          </p>
          {unit.description && <p className="mt-3 text-muted-foreground">{unit.description}</p>}
          {showLink && unit.kind === "division" && (
            <Link
              href={`/divisi/${periodSlug}/${unit.slug}`} transitionTypes={FORWARD}
              className="group mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-bold hover:border-foreground"
            >
              Detail divisi
              <ArrowUpRight className="size-4 transition-transform group-hover:rotate-45" aria-hidden="true" />
            </Link>
          )}
        </div>
        <div className="space-y-6 lg:col-span-8">
          {leads.length > 0 && (
            <ul className="grid gap-4 sm:grid-cols-2">
              {leads.map((m) => (
                <li key={m.slug + m.title} className="relative">
                  <MemberCard member={m} />
                </li>
              ))}
            </ul>
          )}
          {staff.length > 0 && (
            <ul className="rounded-2xl border border-border px-4">
              {staff.map((m) => (
                <MemberRow key={m.slug + m.title} member={m} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </Reveal>
  );
}
