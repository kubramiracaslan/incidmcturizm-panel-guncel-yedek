import { Icon } from "./Icon";

export type StatCardTone = "highlight" | "default" | "pending" | "success" | "revision";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  hint?: string;
  /**
   * Sets the icon circle: "highlight" / "success" = light green,
   * "default" / "pending" / "revision" = light gold. Icon colors follow the
   * request StatusBadge (warning / secondary / tertiary) so a status reads
   * as the same color everywhere in the app.
   */
  tone?: StatCardTone;
}

const toneStyles: Record<StatCardTone, { iconWrap: string; icon: string }> = {
  default: { iconWrap: "bg-gold/15", icon: "text-gold-text" },
  highlight: { iconWrap: "bg-secondary/15", icon: "text-secondary" },
  pending: { iconWrap: "bg-gold/15", icon: "text-warning" },
  success: { iconWrap: "bg-secondary/15", icon: "text-secondary" },
  revision: { iconWrap: "bg-gold/15", icon: "text-tertiary" },
};

export function StatCard({ label, value, icon, hint, tone = "default" }: StatCardProps) {
  const style = toneStyles[tone];

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-surface-variant p-5">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gold" />
      <div className="mb-4 flex items-start justify-between gap-3">
        <p className="pt-1 text-label-sm font-label-sm uppercase text-on-surface-variant">{label}</p>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${style.iconWrap}`}
        >
          <Icon name={icon} className={`text-xl ${style.icon}`} />
        </span>
      </div>
      <h3 className="text-headline-lg font-headline-lg font-bold text-primary">{value}</h3>
      {hint && <p className="mt-2 text-xs text-on-surface-variant">{hint}</p>}
    </div>
  );
}
