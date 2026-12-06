import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <main id="konten" className="flex flex-1 items-center">
      <div className="mx-auto w-full max-w-[1240px] px-4 py-24 sm:px-5 md:px-8 lg:px-10">
        <Image src="/assets/logos/hmif/hmif-primary.png" alt="" width={56} height={56} className="size-14" />
        <p className="mt-8 text-sm font-medium text-accent-text">404</p>
        <h1 className="mt-2 text-[34px] font-bold leading-tight tracking-tight md:text-5xl">Halaman tidak ditemukan</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Halaman ini tidak tersedia atau belum diterbitkan.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center rounded-lg bg-primary px-5 font-semibold text-primary-text"
          >
            Kembali ke beranda
          </Link>
          <Link
            href="/kabinet"
            className="inline-flex min-h-12 items-center rounded-lg border border-border bg-surface px-5 font-semibold hover:bg-surface-muted"
          >
            Arsip kabinet
          </Link>
        </div>
      </div>
    </main>
  );
}
