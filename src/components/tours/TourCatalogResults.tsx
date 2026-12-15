"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { TourCard } from "@/components/tours/TourCard";
import { TourFilters } from "@/components/tours/TourFilters";
import { normalizeForSearch } from "@/lib/format";
import type { Tour } from "@/lib/types";

interface TourCatalogResultsProps {
  /** Bölge (ve acente için aktiflik) filtresi sunucuda uygulanmış liste. */
  tours: Tour[];
  regions: string[];
  basePath: string;
  showActiveBadge?: boolean;
}

/**
 * Tur kataloğunun filtre çubuğu + kart listesi. Üst bardaki arama (`q`)
 * burada, istemcide süzülür: arama kutusu URL'yi `history.replaceState` ile
 * günceller, sayfa sunucudan yeniden yüklenmez, kutu odağını kaybetmez.
 * Eşleşme kuralı `repository.listTours` ile aynı (başlık + bölge + kısa
 * açıklama, Türkçe karakter ve büyük/küçük harf duyarsız).
 */
export function TourCatalogResults({ tours, regions, basePath, showActiveBadge }: TourCatalogResultsProps) {
  const query = useSearchParams().get("q")?.trim() ?? "";

  const visibleTours = useMemo(() => {
    const term = normalizeForSearch(query);
    if (!term) return tours;
    return tours.filter((tour) =>
      normalizeForSearch(`${tour.name} ${tour.region} ${tour.summary}`).includes(term),
    );
  }, [tours, query]);

  return (
    <>
      <TourFilters basePath={basePath} resultCount={visibleTours.length} regions={regions} />
      <div className="grid grid-cols-1 gap-6 pb-10 md:grid-cols-2 xl:grid-cols-3">
        {visibleTours.map((tour) => (
          <TourCard key={tour.id} tour={tour} basePath={basePath} showActiveBadge={showActiveBadge} />
        ))}
      </div>
    </>
  );
}
