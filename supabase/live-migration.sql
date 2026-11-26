-- live-migration.sql
--
-- LIVE Supabase projesine (golmptyxjzpsbyznhcrj) eksik yapıyı ekler.
-- Bu dosya ÇALIŞTIRILMADI — kullanıcı kendisi LIVE'da elle çalıştıracak.
--
-- Güvenlik ilkeleri:
--   - Tek transaction (BEGIN/COMMIT) — ortada bir hata olursa hiçbir şey
--     kalıcı olarak uygulanmaz.
--   - İdempotent: tekrar çalıştırılsa hata vermez (add column if not
--     exists, create table/index if not exists, drop policy/trigger if
--     exists + yeniden oluştur).
--   - Hiçbir veri SİLİNMİYOR veya GÜNCELLENMİYOR — sadece DDL (yapı) ve
--     policy/grant değişiklikleri var.
--   - Mevcut içerik tablolarına (tours, blog_posts, tour_highlights,
--     tour_inclusions, tour_tips, tour_daily_programs, vb.) sadece yeni
--     sütun eklenir; var olan sütunlara, yetkilerine veya policy'lerine
--     dokunulmaz.

BEGIN;

-- =============================================================================
-- 1) acentalar: durum + fiyat görünürlüğü sütunları, yetki/policy yeniden kurulumu
-- =============================================================================

alter table public.acentalar
  add column if not exists status text not null default 'pending';

alter table public.acentalar
  add column if not exists can_view_prices boolean not null default true;

-- Eski self-servis "sadece INSERT" modelini kaldır — artık yazma service_role
-- (panelin sunucu action'ları) ile yapılıyor, anon/authenticated'ın doğrudan
-- INSERT hakkı olmamalı.
drop policy if exists acentalar_insert_only on public.acentalar;

revoke insert on public.acentalar from anon;
revoke insert on public.acentalar from authenticated;
grant select, update on public.acentalar to authenticated;

-- Panel kodu acentalar'a service_role ile de yazıyor (acente self-servis
-- kaydı, admin'in "Yeni Acente Ekle" formu, can_view_prices güncellemesi) —
-- tablo muhtemelen zaten eski siteden service_role yetkisine sahip ama
-- açıkça da verilmesi zarar vermez (idempotent).
grant select, insert, update, delete on public.acentalar to service_role;

alter table public.acentalar enable row level security;

drop policy if exists "Adminler tum acenteleri gorebilir" on public.acentalar;
create policy "Adminler tum acenteleri gorebilir"
  on public.acentalar
  for select
  to authenticated
  using (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin');

drop policy if exists "Adminler acente durumunu guncelleyebilir" on public.acentalar;
create policy "Adminler acente durumunu guncelleyebilir"
  on public.acentalar
  for update
  to authenticated
  using (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin')
  with check (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin');

drop policy if exists "Kullanıcı kendi acente kaydını görebilir" on public.acentalar;
create policy "Kullanıcı kendi acente kaydını görebilir"
  on public.acentalar
  for select
  to authenticated
  using (user_id = auth.uid());

-- =============================================================================
-- 2) İngilizce içerik sütunları (tours + alt tablolar) — hepsi text, nullable
-- =============================================================================

alter table public.tours add column if not exists title_en text;
alter table public.tours add column if not exists short_description_en text;
alter table public.tours add column if not exists long_description_en text;
alter table public.tours add column if not exists duration_en text;

alter table public.tour_highlights add column if not exists content_en text;
alter table public.tour_inclusions add column if not exists content_en text;
alter table public.tour_tips add column if not exists content_en text;
alter table public.tour_daily_programs add column if not exists title_en text;
alter table public.tour_daily_programs add column if not exists description_en text;

-- =============================================================================
-- 3) talepler: sequence + tablo + RLS + policy + yetki
-- =============================================================================

create sequence if not exists public.talepler_id_seq start with 1000;

create table if not exists public.talepler (
  id text primary key default ('TLP-' || nextval('public.talepler_id_seq')::text),
  tour_id uuid not null references public.tours(id) on delete restrict,
  agency_id uuid not null references public.acentalar(id) on delete restrict,
  adults integer not null default 1,
  children integer not null default 0,
  start_date date not null,
  nights integer not null default 0,
  amount numeric not null,
  currency text not null default 'TRY',
  status text not null default 'beklemede',
  notes text not null default '',
  created_at timestamptz not null default now(),
  om_sync_status text,
  om_sync_attempts integer not null default 0,
  om_sync_last_error text,
  om_synced_at timestamptz,
  status_changed_at timestamptz,
  constraint talepler_status_check
    check (status in ('beklemede', 'onaylandi', 'revize_istendi', 'reddedildi')),
  constraint talepler_currency_check
    check (currency in ('TRY', 'USD', 'EUR', 'GBP')),
  constraint talepler_om_sync_status_check
    check (om_sync_status is null or om_sync_status in ('pending', 'sent', 'failed'))
);

alter sequence public.talepler_id_seq owned by public.talepler.id;

create index if not exists talepler_agency_id_idx on public.talepler (agency_id);
create index if not exists talepler_status_idx on public.talepler (status);

alter table public.talepler enable row level security;

drop policy if exists "Acente kendi adina talep olusturabilir" on public.talepler;
create policy "Acente kendi adina talep olusturabilir"
  on public.talepler
  for insert
  to authenticated
  with check (
    agency_id in (select id from public.acentalar where user_id = auth.uid())
    and status = 'beklemede'
  );

drop policy if exists "Acente kendi taleplerini gorebilir" on public.talepler;
create policy "Acente kendi taleplerini gorebilir"
  on public.talepler
  for select
  to authenticated
  using (agency_id in (select id from public.acentalar where user_id = auth.uid()));

drop policy if exists "Adminler talep durumunu guncelleyebilir" on public.talepler;
create policy "Adminler talep durumunu guncelleyebilir"
  on public.talepler
  for update
  to authenticated
  using (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin')
  with check (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin');

drop policy if exists "Adminler tum talepleri gorebilir" on public.talepler;
create policy "Adminler tum talepleri gorebilir"
  on public.talepler
  for select
  to authenticated
  using (((auth.jwt() -> 'app_metadata') ->> 'role') = 'admin');

revoke all on public.talepler from anon;
revoke all on public.talepler from authenticated;
grant select, insert, update on public.talepler to authenticated;

-- DÜZELTME: panel kodu talepler'e service_role ile de erişiyor — cron'un
-- OM yeniden deneme işi (retryPendingRequests, lib/integrations/omSync.ts)
-- service_role ile talepleri SEÇİYOR ve om_sync_* alanlarını GÜNCELLİYOR
-- (oturum yok, cron bir secret ile çalışıyor); tur silme işlemi de
-- (deleteTour) service_role ile "bu tura bağlı talep var mı" diye SEÇİYOR.
-- Bu olmadan cron ve tur silme LIVE'da başarısız olur (bkz. CANLIYA_GECIS.md
-- karşılaştırması).
grant select, insert, update, delete on public.talepler to service_role;

revoke all on public.talepler_id_seq from anon;
grant usage, select on public.talepler_id_seq to authenticated, service_role;

-- =============================================================================
-- 4) notification_preferences
-- =============================================================================

create table if not exists public.notification_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  pref_key text not null,
  enabled boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, pref_key)
);

alter table public.notification_preferences enable row level security;

drop policy if exists "notification_preferences_select_own" on public.notification_preferences;
create policy "notification_preferences_select_own"
  on public.notification_preferences
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "notification_preferences_insert_own" on public.notification_preferences;
create policy "notification_preferences_insert_own"
  on public.notification_preferences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "notification_preferences_update_own" on public.notification_preferences;
create policy "notification_preferences_update_own"
  on public.notification_preferences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.notification_preferences from anon;
revoke all on public.notification_preferences from authenticated;
grant select, insert, update on public.notification_preferences to authenticated;

-- DÜZELTME: panel kodu (getNotificationPreferences, lib/notifications/
-- preferences.ts) bu tabloyu artık service_role ile OKUYOR — admin bir
-- talebin durumunu değiştirirken BAŞKA bir kullanıcının (acentenin)
-- tercihini okuyor; "auth.uid() = user_id" RLS'i bu durumda admin'in kendi
-- session'ından acentenin satırını göremez, service_role bunu bypass eder.
grant select, insert, update, delete on public.notification_preferences to service_role;

-- =============================================================================
-- 5) tour_group_prices (supabase/migrations/0001 + 0002 ile aynı, idempotent)
-- =============================================================================

create table if not exists public.tour_group_prices (
  id uuid primary key default gen_random_uuid(),
  tour_id uuid not null references public.tours(id) on delete cascade,
  row_label text not null,
  group_label text not null,
  min_pax integer not null default 0,
  price numeric not null,
  currency text not null default 'EUR',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (tour_id, row_label, group_label)
);

create index if not exists tour_group_prices_tour_id_idx
  on public.tour_group_prices (tour_id, sort_order);

alter table public.tour_group_prices enable row level security;

revoke all on public.tour_group_prices from anon;
revoke all on public.tour_group_prices from authenticated;
grant select on public.tour_group_prices to authenticated;
grant select, insert, update, delete on public.tour_group_prices to service_role;

drop policy if exists tour_group_prices_select_admin_or_approved_agent on public.tour_group_prices;
create policy tour_group_prices_select_admin_or_approved_agent
  on public.tour_group_prices
  for select
  to authenticated
  using (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    or exists (
      select 1
      from public.acentalar a
      where a.user_id = auth.uid()
        and a.status = 'approved'
        and a.can_view_prices = true
    )
  );

-- =============================================================================
-- 6) auth.users tetikleyici düzeltmesi: eski/çakışan tetikleyiciyi kaldır,
--    panelin kullandığı trg_set_default_agent_role'ü kur
-- =============================================================================

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

create or replace function public.set_default_agent_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(new.raw_app_meta_data ->> 'role', '') = '' then
    update auth.users
    set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'agent')
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_set_default_agent_role on auth.users;
create trigger trg_set_default_agent_role
  after insert on auth.users
  for each row
  execute function public.set_default_agent_role();

COMMIT;

-- =============================================================================
-- 7) Doğrulama — SADECE SELECT, hiçbir şeyi değiştirmez
-- =============================================================================

select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'acentalar', 'talepler', 'notification_preferences', 'tour_group_prices',
    'tours', 'tour_highlights', 'tour_inclusions', 'tour_tips', 'tour_daily_programs'
  )
order by table_name, ordinal_position;

select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
  and tablename in ('acentalar', 'talepler', 'notification_preferences', 'tour_group_prices')
order by tablename, policyname;

select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('acentalar', 'talepler', 'notification_preferences', 'tour_group_prices')
  and grantee in ('anon', 'authenticated', 'service_role')
order by table_name, grantee, privilege_type;

select tgname, tgrelid::regclass as table_name, tgenabled
from pg_trigger
where tgname = 'trg_set_default_agent_role';
