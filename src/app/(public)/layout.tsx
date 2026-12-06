import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { IntroSplash } from "@/components/motion/intro-splash";
import { RouteCurtainProvider } from "@/components/motion/route-curtain";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <RouteCurtainProvider>
      <IntroSplash />
      <SiteHeader />
      <main id="konten" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </RouteCurtainProvider>
  );
}
