"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Panel tablolarının kaydırma kabı. Dikeyde ekran yüksekliğiyle sınırlı
 * olduğu için başlık satırı (`.panel-table thead`, sticky) tablo kayarken
 * görünür kalır. Tablo kartın genişliğine sığmazsa yatay kaydırılır ve
 * sağda, daha görülecek sütun olduğunu belli eden hafif bir gölge çıkar.
 */
export function TableScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [moreRight, setMoreRight] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setMoreRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="relative">
      <div ref={ref} className="panel-table-scroll">
        {children}
      </div>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[rgb(11_67_52/0.14)] to-transparent transition-opacity duration-150 ${
          moreRight ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
