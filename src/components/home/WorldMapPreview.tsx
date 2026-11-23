"use client";

import { useRef, type MouseEvent } from "react";

export interface MapPinData {
  id: string;
  name: string;
  xPosition: number;
  yPosition: number;
  isActive: boolean;
}

/**
 * Site'nin ana sayfasındaki Harita bölümü (`homepage.tsx`), görselin altına
 * aynı `mt-4` tek satırlık açıklama paragrafını ekliyor ve pin katmanını
 * (`absolute inset-0`) görsel + bu paragrafı birlikte içeren kutuya göre
 * boyutlandırıyor. Masaüstünde bu paragraf görsel yüksekliğine ~%4,1 ekstra
 * yükseklik katıyor (≈40px / ≈973px — bkz. oturum raporu). Panelde tıklayarak
 * konum seçerken aynı oranı uygulamazsak, panelde seçilen nokta sitede farklı
 * bir yere denk gelir.
 */
export const MAP_EXTRA_HEIGHT_RATIO = 0.041;

function clampPercent(value: number): number {
  return Math.round(Math.min(100, Math.max(0, value)) * 10) / 10;
}

interface WorldMapPreviewProps {
  locations: MapPinData[];
  pendingPin?: { xPosition: number; yPosition: number } | null;
  onPick?: (xPosition: number, yPosition: number) => void;
  className?: string;
}

/**
 * Sitedeki `/worldd.svg` haritasının admin panelindeki birebir eşdeğeri —
 * aynı görsel, aynı oran, aynı açıklama paragrafı. `onPick` verildiğinde
 * görsele tıklanan nokta, görselin KENDİ `getBoundingClientRect()`'ine göre
 * ölçülüp `MAP_EXTRA_HEIGHT_RATIO` ile siteki toplam kutuya çevrilir; pin
 * katmanı ise (sitedeki gibi) görsel+paragraf kutusunun tamamına göre
 * `absolute inset-0` ile konumlanır.
 */
export function WorldMapPreview({ locations, pendingPin, onPick, className }: WorldMapPreviewProps) {
  const imgRef = useRef<HTMLImageElement>(null);

  function handleClick(event: MouseEvent<HTMLImageElement>) {
    if (!onPick || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const xPercent = ((event.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((event.clientY - rect.top) / (rect.height * (1 + MAP_EXTRA_HEIGHT_RATIO))) * 100;
    onPick(clampPercent(xPercent), clampPercent(yPercent));
  }

  return (
    <div className={className}>
      <div className="relative overflow-hidden rounded-lg border border-outline-variant/30 bg-surface-deep">
        {/* Tıklama konumunu doğrudan DOM ölçüsünden (getBoundingClientRect) okumak için
            düz <img> — next/image'ın sarmaladığı eleman bu ölçüm için gerekli değil. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src="/worldd.svg"
          width={2000}
          height={1600}
          alt="Dünya haritası"
          onClick={onPick ? handleClick : undefined}
          className={`block h-auto w-full ${onPick ? "cursor-crosshair" : ""}`}
        />
        <div className="pointer-events-none absolute inset-0">
          {locations.map((loc) => (
            <div
              key={loc.id}
              title={loc.name}
              className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ${
                loc.isActive ? "bg-secondary" : "bg-on-surface-variant"
              }`}
              style={{ left: `${loc.xPosition}%`, top: `${loc.yPosition}%` }}
            />
          ))}
          {pendingPin && (
            <div
              className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand shadow-lg"
              style={{ left: `${pendingPin.xPosition}%`, top: `${pendingPin.yPosition}%` }}
            />
          )}
        </div>
        {/* Sitedeki açıklama paragrafının kapladığı alanın yerini tutar (genişliğin
            %3,28'i = görsel yüksekliğinin %4,1'i), metinsiz — pin katmanının
            `absolute inset-0` ile sitedekiyle aynı toplam kutuya göre ölçeklenmesi için. */}
        <div aria-hidden style={{ paddingBottom: "3.28%" }} />
      </div>
    </div>
  );
}
