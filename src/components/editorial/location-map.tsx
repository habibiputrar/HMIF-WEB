import { ArrowUpRight, MapPin, Navigation } from "lucide-react";
import { FTI_LOCATION, mapsEmbedUrl, mapsSearchUrl } from "@/features/organization/location";

/**
 * Peta lokasi FTI: embed Google Maps langsung tampil. loading="lazy" membuat iframe
 * baru dimuat saat mendekati viewport sehingga tidak membebani muatan awal halaman.
 */
export function LocationMap({ tall = false }: { tall?: boolean }) {
  return (
    <div className="grid overflow-hidden rounded-[28px] border border-border bg-surface lg:grid-cols-12">
      <div className="flex flex-col p-7 md:p-10 lg:col-span-5">
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-accent-cyan text-[#101a33]">
          <MapPin className="size-7" aria-hidden="true" />
        </span>
        <h3 className="text-display mt-8 text-3xl md:text-4xl">{FTI_LOCATION.short}</h3>
        <address className="mt-5 space-y-1 text-lg not-italic text-muted-foreground">
          {FTI_LOCATION.addressLines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
        <p className="mt-5 border-l-2 border-accent-teal pl-4 text-sm text-muted-foreground">{FTI_LOCATION.landmark}</p>
        <div className="mt-auto flex flex-wrap gap-3 pt-10">
          <a
            href={mapsSearchUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-foreground px-5 font-bold text-background transition-transform hover:-translate-y-0.5"
          >
            <Navigation className="size-4" aria-hidden="true" />
            Petunjuk arah
            <ArrowUpRight className="size-4 transition-transform group-hover:rotate-45" aria-hidden="true" />
            <span className="sr-only">(membuka Google Maps di tab baru)</span>
          </a>
        </div>
      </div>

      <div className={`relative lg:col-span-7 ${tall ? "min-h-[420px]" : "min-h-[340px]"} border-t border-border bg-surface-muted lg:border-l lg:border-t-0`}>
        <iframe
          src={mapsEmbedUrl()}
          title={`Peta lokasi ${FTI_LOCATION.name}`}
          className="absolute inset-0 size-full"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
    </div>
  );
}
