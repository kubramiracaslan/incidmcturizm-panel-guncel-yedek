import { cache } from "react";
import type { SupabaseClient, User as SupabaseAuthUser } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthUser, UserRole } from "@/lib/types";

/** Deterministic "initials on a colored circle" avatar, so we never need a
 * network call (or a made-up external URL) just to render a placeholder. */
function initialsAvatarDataUri(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
    <rect width="64" height="64" rx="32" fill="#0c372d"/>
    <text x="32" y="32" dy=".35em" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#a5cfc2">${initials}</text>
  </svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** An agent's own row in `acentalar`, looked up by `user_id` (RLS scopes
 * SELECT to `user_id = auth.uid()`, so this only ever returns the caller's
 * own agency — never another agent's). */
async function loadAgencyProfile(
  supabase: SupabaseClient,
  userId: string,
): Promise<{ id: string; name: string; displayName: string; status: string } | null> {
  const { data, error } = await supabase
    .from("acentalar")
    .select("id, acenta_ismi, isim, soyisim, status")
    .eq("user_id", userId)
    .maybeSingle();
  // Log rather than swallow: a permission/RLS misconfiguration should show
  // up as a loud server error, not silently read as "no agency for this
  // user" (which would incorrectly lock a legitimate agent out).
  if (error) {
    console.error("[loadAgencyProfile] Supabase error for user_id=%s:", userId, error);
  }
  if (!data) return null;
  // Welcome-banner name: acenta_ismi, else isim+soyisim, else (caller falls
  // back to email) — never the Supabase Auth `user_metadata.full_name` an
  // admin's name uses, since agents never set that field.
  const fullContactName = [data.isim, data.soyisim].filter(Boolean).join(" ").trim();
  const displayName = data.acenta_ismi?.trim() || fullContactName;
  return { id: data.id, name: data.acenta_ismi, displayName, status: data.status };
}

export type AuthResolutionFailureReason = "no-role" | "no-agency" | "pending" | "rejected";

export type AuthResolution =
  | { user: AuthUser; reason?: undefined }
  | { user: null; reason: AuthResolutionFailureReason };

/**
 * Supabase Auth kullanıcısını uygulamanın AuthUser'ına çevirir; rol, kullanıcının değiştiremediği app_metadata.role alanından gelir.
 * Rol yoksa, acente için eşleşen kayıt yoksa ya da kayıt onaylanmamış/reddedilmişse user null döner ve nedeni reason'da taşınır (loginAction mesajı buna göre seçer).
 * getSession de aynı fonksiyonu kullandığı için onayı sonradan geri alınan acente her yerde oturumu kapanmış sayılır.
 */
export async function resolveAuthUser(
  supabase: SupabaseClient,
  supabaseUser: SupabaseAuthUser,
): Promise<AuthResolution> {
  const role = supabaseUser.app_metadata?.role;
  if (role !== "admin" && role !== "agent") return { user: null, reason: "no-role" };

  const name =
    (supabaseUser.user_metadata?.full_name as string | undefined) ||
    supabaseUser.email ||
    "Kullanıcı";
  const avatarUrl =
    (supabaseUser.user_metadata?.avatar_url as string | undefined) ||
    initialsAvatarDataUri(name);

  if (role === "admin") {
    return {
      user: {
        id: supabaseUser.id,
        name,
        email: supabaseUser.email ?? "",
        role: "admin",
        agencyId: null,
        agencyName: null,
        avatarUrl,
        phone: (supabaseUser.user_metadata?.phone as string | undefined) ?? "",
      },
    };
  }

  const agency = await loadAgencyProfile(supabase, supabaseUser.id);
  if (!agency) return { user: null, reason: "no-agency" };
  if (agency.status === "pending") return { user: null, reason: "pending" };
  if (agency.status === "rejected") return { user: null, reason: "rejected" };

  // acenta_ismi → isim+soyisim → e-posta. Deliberately not the generic
  // `name` computed above (user_metadata.full_name) — agents never set
  // that field, so using it here would just show the email anyway.
  const agentDisplayName = agency.displayName || supabaseUser.email || "Kullanıcı";

  return {
    user: {
      id: supabaseUser.id,
      name: agentDisplayName,
      email: supabaseUser.email ?? "",
      role: "agent" as UserRole,
      agencyId: agency.id,
      agencyName: agency.name,
      avatarUrl: (supabaseUser.user_metadata?.avatar_url as string | undefined) || initialsAvatarDataUri(agentDisplayName),
    },
  };
}

/**
 * Geçerli Supabase Auth oturumunu okuyup kullanıcıya çevirir, yoksa null
 * döner. cache() ile sarılı, çünkü hem *Shell bileşenleri hem de çoğu
 * sayfa bunu aynı istekte tekrar çağırıyor; bu olmasa auth.getUser() ağ
 * çağrısı ve acente sorgusu istek başına iki kez çalışırdı — bu önbellek
 * sadece bir render turu için geçerlidir, istekler arasında paylaşılmaz.
 */
export const getSession = cache(async (): Promise<AuthUser | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const resolution = await resolveAuthUser(supabase, data.user);
  return resolution.user;
});
