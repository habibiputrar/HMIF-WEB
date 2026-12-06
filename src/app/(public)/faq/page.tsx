import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container, PageHeader } from "@/components/editorial/primitives";
import { getFaq } from "@/features/organization/public-data";
import { PageTransition } from "@/components/motion/page-transition";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Pertanyaan yang sering diajukan tentang HMIF Universitas Andalas.",
};

export default async function FaqPage() {
  const items = await getFaq();
  if (items.length === 0) notFound();

  const categories = [...new Set(items.map((i) => i.category))];

  return (
    <PageTransition>
      <>
        <PageHeader title="Pertanyaan yang sering diajukan" breadcrumbs={[{ href: "/", label: "Beranda" }, { label: "FAQ" }]} />
        <Container className="space-y-12 py-12 md:py-16">
          {categories.map((category) => (
            <section key={category} aria-label={category} className="max-w-3xl">
              <h2 className="text-xl font-bold">{category}</h2>
              <div className="mt-4 divide-y divide-border rounded-lg border border-border bg-surface">
                {items
                  .filter((i) => i.category === category)
                  .map((item) => (
                    <details key={item.question} className="group px-5 py-4">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-medium">
                        {item.question}
                        <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-45">
                          +
                        </span>
                      </summary>
                      <p className="mt-2 whitespace-pre-line text-muted-foreground">{item.answer}</p>
                    </details>
                  ))}
              </div>
            </section>
          ))}
        </Container>
      </>
    </PageTransition>
  );
}
