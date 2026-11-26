-- schema-export-2.sql
--
-- SADECE OKUMA YAPAR. Hiçbir veri satırı okumaz, hiçbir şeyi
-- oluşturmaz/değiştirmez/silmez. schema-export.sql'i tamamlar (o dosya
-- tablo/sütun/RLS/policy/yetkileri kapsıyor; bu dosya constraint, index,
-- sequence, trigger, fonksiyon ve extension'ları kapsıyor).
--
-- Kullanım: Bu dosyanın tamamını Supabase SQL Editor'da (önce TEST, sonra
-- LIVE projesinde ayrı ayrı) çalıştırın; dönen tek satırlık JSON'u kaydedip
-- iki çıktıyı karşılaştırın.

SET transaction_read_only = on;

WITH
constraints_json AS (
  SELECT jsonb_agg(
    jsonb_build_object(
      'table', rel.relname,
      'name', con.conname,
      'type', con.contype,
      'definition', pg_get_constraintdef(con.oid)
    )
    ORDER BY rel.relname, con.conname
  ) AS constraints
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  JOIN pg_namespace ns ON ns.oid = rel.relnamespace
  WHERE ns.nspname = 'public'
),
indexes_json AS (
  SELECT jsonb_agg(
    jsonb_build_object(
      'table', i.tablename,
      'name', i.indexname,
      'definition', i.indexdef
    )
    ORDER BY i.tablename, i.indexname
  ) AS indexes
  FROM pg_indexes i
  WHERE i.schemaname = 'public'
),
sequences_json AS (
  -- `talepler_id_seq` gibi tabloya bağlı sequence'ler de burada — hepsi
  -- `information_schema.sequences`'ta `public` şemasında listelenir.
  SELECT jsonb_agg(
    jsonb_build_object(
      'name', s.sequence_name,
      'start_value', s.start_value,
      'increment', s.increment
    )
    ORDER BY s.sequence_name
  ) AS sequences
  FROM information_schema.sequences s
  WHERE s.sequence_schema = 'public'
),
triggers_json AS (
  -- Internal (sistem tarafından otomatik oluşturulan, örn. FK constraint
  -- trigger'ları) hariç — sadece elle tanımlanmış trigger'lar.
  SELECT jsonb_agg(
    jsonb_build_object(
      'schema', ns.nspname,
      'table', rel.relname,
      'name', trg.tgname,
      'definition', pg_get_triggerdef(trg.oid)
    )
    ORDER BY ns.nspname, rel.relname, trg.tgname
  ) AS triggers
  FROM pg_trigger trg
  JOIN pg_class rel ON rel.oid = trg.tgrelid
  JOIN pg_namespace ns ON ns.oid = rel.relnamespace
  WHERE NOT trg.tgisinternal
    AND (
      ns.nspname = 'public'
      OR (ns.nspname = 'auth' AND rel.relname = 'users')
    )
),
functions_json AS (
  SELECT jsonb_agg(
    jsonb_build_object(
      'name', p.proname,
      'definition', pg_get_functiondef(p.oid)
    )
    ORDER BY p.proname
  ) AS functions
  FROM pg_proc p
  JOIN pg_namespace ns ON ns.oid = p.pronamespace
  WHERE ns.nspname = 'public'
    AND p.prokind = 'f'
),
extensions_json AS (
  SELECT jsonb_agg(
    jsonb_build_object(
      'name', e.extname,
      'version', e.extversion
    )
    ORDER BY e.extname
  ) AS extensions
  FROM pg_extension e
)
SELECT jsonb_build_object(
  'generated_at', now(),
  'constraints', COALESCE((SELECT constraints FROM constraints_json), '[]'::jsonb),
  'indexes', COALESCE((SELECT indexes FROM indexes_json), '[]'::jsonb),
  'sequences', COALESCE((SELECT sequences FROM sequences_json), '[]'::jsonb),
  'triggers', COALESCE((SELECT triggers FROM triggers_json), '[]'::jsonb),
  'functions', COALESCE((SELECT functions FROM functions_json), '[]'::jsonb),
  'extensions', COALESCE((SELECT extensions FROM extensions_json), '[]'::jsonb)
) AS schema_export_2;
