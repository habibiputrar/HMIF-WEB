import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Font lokal (SIL OFL 1.1), subset latin, variable weight.
const heading = localFont({
  src: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-heading",
  weight: "200 800",
  display: "swap",
});

const body = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-body",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HMIF Universitas Andalas",
    template: "%s | HMIF Universitas Andalas",
  },
  description: "Himpunan Mahasiswa Informatika Universitas Andalas",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
