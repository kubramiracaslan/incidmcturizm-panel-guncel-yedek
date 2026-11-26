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
