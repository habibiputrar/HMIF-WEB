import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SitePageView } from "@/components/editorial/site-page-view";
import { getSitePage } from "@/features/organization/public-data";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getSitePage("privasi");
  return { title: page?.title ?? "Kebijakan Privasi" };
}

// Isi hanya dari halaman CMS yang sudah diterbitkan; tidak ada teks pengganti.
export default async function Page() {
  const page = await getSitePage("privasi");
  if (!page) notFound();
  return <SitePageView page={page} />;
}
