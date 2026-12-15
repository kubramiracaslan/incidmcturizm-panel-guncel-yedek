export interface NavItem {
  href: string;
  label: string;
  icon: string;
}

export const agentNavItems: NavItem[] = [
  { href: "/agent/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/agent/tur-katalogu", label: "Tur kataloğu", icon: "map" },
  { href: "/agent/talepler", label: "Taleplerim", icon: "description" },
  { href: "/agent/turlarim", label: "Turlarım", icon: "calendar_month" },
  { href: "/agent/profil", label: "Profil", icon: "person" },
  { href: "/agent/ayarlar", label: "Ayarlar", icon: "settings" },
];

export const adminNavItems: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/talepler", label: "Talepler", icon: "description" },
  { href: "/admin/turlar", label: "Turlar", icon: "map" },
  { href: "/admin/tur-katalogu", label: "Tur kataloğu", icon: "menu_book" },
  { href: "/admin/ana-sayfa", label: "Ana sayfa yönetimi", icon: "web" },
  { href: "/admin/is-ortaklari", label: "İş ortakları yönetimi", icon: "handshake" },
  { href: "/admin/acente-yonetimi", label: "Acente yönetimi", icon: "admin_panel_settings" },
  { href: "/admin/blog", label: "Blog yönetimi", icon: "article" },
  { href: "/admin/profil", label: "Profil", icon: "person" },
  { href: "/admin/ayarlar", label: "Ayarlar", icon: "settings" },
];
