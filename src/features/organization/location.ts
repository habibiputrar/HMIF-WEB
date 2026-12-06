/**
 * Lokasi Fakultas Teknologi Informasi Universitas Andalas.
 * Sumber: alamat kampus Unand (Kampus Limau Manis, Pauh, Padang 25163) dan keterangan bahwa
 * gedung FTI berada di sebelah Gedung Pascasarjana. Titik peta ditentukan Google Maps dari
 * nama tempat, bukan koordinat yang ditebak. Pindahkan ke site_settings bila perlu diatur admin.
 */
export const FTI_LOCATION = {
  name: "Fakultas Teknologi Informasi Universitas Andalas",
  short: "FTI Universitas Andalas",
  addressLines: ["Kampus Universitas Andalas, Limau Manis", "Kecamatan Pauh, Kota Padang", "Sumatera Barat 25163"],
  landmark: "Gedung FTI berada di sebelah Gedung Pascasarjana Unand.",
  query: "Fakultas Teknologi Informasi Universitas Andalas, Limau Manis, Padang",
} as const;

export function mapsSearchUrl(query: string = FTI_LOCATION.query) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function mapsEmbedUrl(query: string = FTI_LOCATION.query) {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed&hl=id`;
}
