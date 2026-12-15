import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { Tour } from "@/lib/types";
import { formatMoney } from "@/lib/format";

interface TourCardProps {
  tour: Tour;
  basePath: string;
  /** Sadece admin tur kataloğu kartlarında `true` geçilir — acente
   * kataloğu pasif turu zaten hiç almadığı için bu prop'u kullanmaz. */
  showActiveBadge?: boolean;
}

export function TourCard({ tour, basePath, showActiveBadge }: TourCardProps) {
  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-primary-container transition-all hover:-translate-y-0.5 hover:border-secondary/60">
      <div className="relative h-48 shrink-0 overflow-hidden">
        <Image
          src={tour.coverImage}
          alt={tour.name}
          fill
          sizes="(min-width:1280px) 33vw, (min-width:768px) 50vw, 100vw"
          unoptimized
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 top-0 flex justify-between p-3">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-white/10 bg-surface/90 px-3 py-1 text-[10px] font-label-sm font-semibold uppercase tracking-wider text-on-surface shadow-sm">
              {tour.region}
            </span>
            {showActiveBadge && !tour.isActive && (
              <span className="rounded-full bg-error px-3 py-1 text-[10px] font-label-sm font-bold uppercase tracking-wider text-white shadow-sm">
                Pasif
              </span>
            )}
          </div>
          <span className="rounded-full bg-brand px-3 py-1 text-[10px] font-label-sm font-bold uppercase tracking-wider text-primary-container shadow-sm">
            {tour.nights} Gece {tour.days} Gün
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="mb-2 text-headline-sm font-headline-sm font-semibold leading-tight text-on-surface">
          {tour.name}
        </h3>
        <p className="mb-4 line-clamp-2 text-table-data text-on-surface-variant">
          {tour.summary}
        </p>
        <div className="mt-auto flex items-end justify-between border-t border-outline-variant pt-4">
          <div>
            <p className="mb-1 text-[10px] font-label-sm uppercase tracking-wider text-on-surface-variant">
              Başlangıç Fiyatı
            </p>
            <p className="text-headline-sm font-headline-sm font-bold text-secondary">
              {formatMoney(tour.startingPrice, tour.currency)}
            </p>
          </div>
          <Link
            href={`${basePath}/${tour.id}`}
            className="flex items-center gap-1 rounded-lg border-[1.5px] border-brand-dark px-3 py-2 text-label-sm font-label-sm font-semibold text-secondary transition-colors hover:bg-secondary/15"
          >
            Detaylar
            <Icon name="arrow_forward" className="text-[16px] transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </div>
  );
}
