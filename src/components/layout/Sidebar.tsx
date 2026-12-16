"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { Icon } from "@/components/ui/Icon";
import { SupportPopover } from "./SupportPopover";
import type { NavItem } from "@/lib/nav";

interface SidebarProps {
  brandName: string;
  navItems: NavItem[];
  ctaHref?: string;
  ctaLabel?: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  brandName,
  navItems,
  ctaHref,
  ctaLabel,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          aria-label="Menüyü kapat"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}

      <nav
        className={`fixed left-0 top-0 z-50 flex h-full w-64 flex-col bg-gradient-to-b from-sidebar-from to-sidebar-to py-6 shadow-[2px_0_12px_rgb(0_0_0/0.08)] transition-transform duration-200 md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 shrink-0 px-6">
          <Image
            src="/logo-wordmark-v2.png"
            alt={brandName}
            width={1154}
            height={223}
            className="h-9 w-auto object-contain"
            priority
          />
        </div>

        {ctaHref && ctaLabel && (
          <div className="mb-6 shrink-0 px-4">
            <Link
              href={ctaHref}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-body-md font-semibold text-primary-container shadow-sm transition-colors hover:bg-brand-dark"
            >
              <Icon name="add" filled className="text-lg" />
              {ctaLabel}
            </Link>
          </div>
        )}

        <div className="sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-2">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={`group flex items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
                  isActive
                    ? "border-l-4 border-gold bg-white/10 font-semibold text-white"
                    : "text-white/85 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon
                  name={item.icon}
                  filled={isActive}
                  className={`shrink-0 text-xl transition-colors ${
                    isActive ? "text-gold" : "group-hover:text-gold"
                  }`}
                />
                <span className="min-w-0 text-body-md font-body-md leading-snug">{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="mt-auto shrink-0 space-y-1 border-t border-white/10 px-2 pt-4">
          <SupportPopover />
        </div>
      </nav>
    </>
  );
}
