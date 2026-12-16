import Link from "next/link";
import type { ButtonHTMLAttributes } from "react";
import { Icon } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger-ghost";
export type ButtonSize = "md" | "sm";

const variantClasses: Record<ButtonVariant, string> = {
  // Ana buton (#10b981 dolgu, koyu yazı, hafif gölge) — birincil eylemler:
  // "Yeni ... Ekle", "Turu Düzenle", pencere/form "Kaydet" butonları.
  primary:
    "bg-brand text-primary-container hover:bg-brand-dark font-semibold shadow-[0_2px_8px_rgba(16,185,129,0.28)] hover:shadow-[0_4px_14px_rgba(16,185,129,0.32)] hover:-translate-y-0.5",
  // Outlined mint button — secondary actions ("İptal", "Dışa Aktar").
  secondary:
    "border-[1.5px] border-brand-dark text-secondary hover:bg-secondary/15",
  // Text-only, low-priority actions.
  ghost: "text-on-surface-variant hover:text-secondary hover:bg-surface-container",
  // Text-only, destructive actions ("Çıkış Yap").
  "danger-ghost": "text-on-surface-variant hover:text-error hover:bg-error/10",
};

// Yazı iki satıra kırılmaz; yükseklik sabittir (bkz. sizeClasses).
const sharedClasses =
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none";

// Sabit yükseklik: ikonlu, ikonsuz ve kenarlı butonlar aynı boyda kalır
// (ikon glyph'i 24px; padding'le yükseklik verilince ikonlu buton uzuyordu).
const sizeClasses: Record<ButtonSize, string> = {
  md: "h-10 gap-2 text-body-md font-body-md px-5",
  // Kart içi küçük eylemler (ör. Ana sayfa yönetimi bölüm butonları).
  sm: "h-7 gap-1.5 text-xs px-3",
};

/** Küçük ana buton: kalkma efekti yok, daha hafif gölge. */
const primarySmClasses =
  "bg-brand text-primary-container hover:bg-brand-dark font-semibold shadow-[0_1px_4px_rgba(16,185,129,0.25)] hover:shadow-[0_2px_8px_rgba(16,185,129,0.3)]";

/**
 * Ortak buton sınıfları. `<Button>` bileşeni de bunu kullanır; bileşen
 * kullanılamayan yerlerde (ör. içeriği "Kaydediliyor..." diye değişen submit
 * butonları) doğrudan `className={buttonClassName("primary")}` verilir, böylece
 * tüm ana butonlar aynı yükseklik, radius, renk ve gölgede kalır.
 */
export function buttonClassName(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = ""): string {
  const variantClass = variant === "primary" && size === "sm" ? primarySmClasses : variantClasses[variant];
  return `${sharedClasses} ${sizeClasses[size]} ${variantClass} ${extra}`.trim();
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: string;
  iconTrailing?: string;
  className?: string;
  children: React.ReactNode;
}

type LinkVariantProps = CommonProps & {
  href: string;
};

type ButtonVariantProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

function ButtonContent({
  icon,
  iconTrailing,
  children,
}: Pick<CommonProps, "icon" | "iconTrailing" | "children">) {
  return (
    <>
      {icon && <Icon name={icon} className="text-lg" />}
      {children}
      {iconTrailing && <Icon name={iconTrailing} className="text-lg" />}
    </>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  icon,
  iconTrailing,
  className = "",
  children,
  ...rest
}: LinkVariantProps | ButtonVariantProps) {
  const classes = buttonClassName(variant, size, className);

  if ("href" in rest && rest.href) {
    return (
      <Link href={rest.href} className={classes}>
        <ButtonContent icon={icon} iconTrailing={iconTrailing}>
          {children}
        </ButtonContent>
      </Link>
    );
  }

  return (
    <button
      className={classes}
      {...(rest as Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">)}
    >
      <ButtonContent icon={icon} iconTrailing={iconTrailing}>
        {children}
      </ButtonContent>
    </button>
  );
}
