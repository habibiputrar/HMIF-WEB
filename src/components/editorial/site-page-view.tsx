import type { SitePage } from "@/features/organization/public-data";
import { Container, PageHeader } from "./primitives";
import { PageTransition } from "@/components/motion/page-transition";

/**
 * Render isi halaman CMS dari blok terstruktur (bukan HTML mentah), sehingga tidak
 * ada markup arbitrer yang dieksekusi. Blok yang tidak dikenal diabaikan.
 */
export function SitePageView({ page }: { page: SitePage }) {
  const blocks = page.body?.blocks ?? [];
  return (
    <PageTransition>
      <PageHeader title={page.title} breadcrumbs={[{ href: "/", label: "Beranda" }, { label: page.title }]} />
      <Container className="py-12 md:py-16">
        <div className="max-w-[68ch] space-y-5 text-[17px] leading-relaxed">
          {blocks.map((block, i) => {
            switch (block.type) {
              case "heading":
                return (
                  <h2 key={i} className="pt-4 text-2xl font-bold tracking-tight">
                    {block.text}
                  </h2>
                );
              case "paragraph":
                return <p key={i}>{block.text}</p>;
              case "list":
                return (
                  <ul key={i} className="space-y-2">
                    {(block.items ?? []).map((item, j) => (
                      <li key={j} className="border-l-2 border-accent-teal pl-4">
                        {item}
                      </li>
                    ))}
                  </ul>
                );
              default:
                return null;
            }
          })}
        </div>
      </Container>
    </PageTransition>
  );
}
