import type { TourGroupPriceRow } from "@/lib/types";
import { formatMoney } from "@/lib/format";
import { GROUP_PRICE_CORNER_LABEL, deriveGroupPriceOrder } from "./GroupPricingTab";

interface GroupPriceTableProps {
  rows: TourGroupPriceRow[];
}

/** Read-only "Grup Fiyatları" display for agent/admin tour detail pages.
 * `rows` must already come from `repository.getTourGroupPrices()`, whose
 * RLS policy limits results to admin/approved-and-price-visible-agency
 * sessions — callers never need to re-check that here. Renders nothing at
 * all when there's no price data, so an agent without any (or without
 * price-visibility) simply never sees this section. */
export function GroupPriceTable({ rows }: GroupPriceTableProps) {
  if (rows.length === 0) return null;

  const { rowLabels, columns } = deriveGroupPriceOrder(rows);
  // İlk sütun en uzun PAX etiketine göre (büyük harf ~10px/karakter + dolgu),
  // en az 240px: etiketler (DBL PER PERSON vb.) tek satırda kalır.
  const longestLabel = Math.max(GROUP_PRICE_CORNER_LABEL.length, ...rowLabels.map((label) => label.length));
  const firstColWidth = Math.max(240, longestLabel * 10 + 40);

  function cellFor(rowLabel: string, groupLabel: string) {
    return rows.find((r) => r.rowLabel === rowLabel && r.groupLabel === groupLabel);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-outline-variant bg-primary-container">
      <div className="border-b border-white/5 px-6 py-4">
        <h3 className="text-headline-sm font-headline-sm font-bold text-on-surface">Grup Fiyatları</h3>
      </div>
      <div className="overflow-x-auto p-6">
        {/* table-fixed + ilk sütun sabit: fiyat sütunları eşit genişlikte; değer ve
            başlıklar sola hizalı, her sütunda aynı sol çizgiden başlar. Tablo
            sütun başına en az 84px'e iner, sığmazsa kutu içinde kayar. */}
        <table
          className="w-full table-fixed text-left text-sm"
          style={{ minWidth: `${firstColWidth + columns.length * 84}px` }}
        >
          <thead>
            <tr className="border-b border-secondary/40">
              <th
                className="whitespace-nowrap px-4 py-2 font-medium text-on-surface-variant"
                style={{ width: `${firstColWidth}px` }}
              >
                {GROUP_PRICE_CORNER_LABEL}
              </th>
              {columns.map((col) => (
                <th key={col.label} className="px-4 py-2 text-left font-medium text-on-surface-variant">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {rowLabels.map((rowLabel) => (
              <tr key={rowLabel}>
                <td className="whitespace-nowrap px-4 py-2 font-semibold text-primary">{rowLabel}</td>
                {columns.map((col) => {
                  const cell = cellFor(rowLabel, col.label);
                  return (
                    <td key={col.label} className="px-4 py-2 text-left tabular-nums text-field-text">
                      {cell ? formatMoney(cell.price, cell.currency) : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-on-surface-variant">Fiyatlar kişi başıdır.</p>
      </div>
    </div>
  );
}
