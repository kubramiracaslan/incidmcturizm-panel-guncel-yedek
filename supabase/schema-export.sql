-- schema-export.sql
--
-- SADECE OKUMA YAPAR. Hiçbir veri satırı okumaz (tablo içerikleri değil,
-- sadece sistem katalogları/information_schema sorgulanır), hiçbir şeyi
-- oluşturmaz/değiştirmez/silmez.
--
-- Amaç: TEST ve LIVE Supabase projelerinin `public` şemasını (tablolar,
-- sütunlar, RLS durumu, policy'ler, anon/authenticated/service_role tablo
-- yetkileri) ve storage (bucket'lar + storage.objects policy'leri) tek bir
-- JSON çıktısı olarak karşılaştırmaya hazır şekilde döker.
--
-- Kullanım: Bu dosyanın tamamını Supabase SQL Editor'da (önce TEST, sonra
-- LIVE projesinde ayrı ayrı) çalıştırın; dönen tek satırlık JSON'u kaydedip
-- iki çıktıyı karşılaştırın.

SET transaction_read_only = on;

WITH
tables_list AS (
  SELECT table_name
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_type = 'BASE TABLE'
),
columns_json AS (
  SELECT
    c.table_name,
    jsonb_agg(
      jsonb_build_object(
        'name', c.column_name,
        'type', c.data_type,
        'nullable', (c.is_nullable = 'YES'),
        'default', c.column_default
      )
      ORDER BY c.ordinal_position
    ) AS columns
  FROM information_schema.columns c
  WHERE c.table_schema = 'public'
  GROUP BY c.table_name
),
rls_json AS (
  SELECT
    cl.relname AS table_name,
    cl.relrowsecurity AS rls_enabled,
    cl.relforcerowsecurity AS rls_forced
  FROM pg_class cl
  JOIN pg_namespace ns ON ns.oid = cl.relnamespace
  WHERE ns.nspname = 'public'
    AND cl.relkind = 'r'
),
policies_json AS (
  SELECT
    p.tablename AS table_name,
    jsonb_agg(
      jsonb_build_object(
        'policy_name', p.policyname,
        'permissive', p.permissive,
        'roles', p.roles,
        'command', p.cmd,
        'using', p.qual,
        'with_check', p.with_check
      )
      ORDER BY p.policyname
    ) AS policies
  FROM pg_policies p
  WHERE p.schemaname = 'public'
  GROUP BY p.tablename
),
grants_json AS (
  SELECT
    g.table_name,
    jsonb_agg(
      DISTINCT jsonb_build_object(
        'grantee', g.grantee,
        'privilege', g.privilege_type
      )
    ) AS grants
  FROM information_schema.role_table_grants g
  WHERE g.table_schema = 'public'
    AND g.grantee IN ('anon', 'authenticated', 'service_role')
  GROUP BY g.table_name
),
tables_combined AS (
  SELECT
    t.table_name,
    COALESCE(co.columns, '[]'::jsonb) AS columns,
    COALESCE(r.rls_enabled, false) AS rls_enabled,
    COALESCE(r.rls_forced, false) AS rls_forced,
    COALESCE(p.policies, '[]'::jsonb) AS policies,
    COALESCE(g.grants, '[]'::jsonb) AS grants
  FROM tables_list t
  LEFT JOIN columns_json co ON co.table_name = t.table_name
  LEFT JOIN rls_json r ON r.table_name = t.table_name
  LEFT JOIN policies_json p ON p.table_name = t.table_name
  LEFT JOIN grants_json g ON g.table_name = t.table_name
),
storage_buckets_json AS (
  SELECT jsonb_agg(
    jsonb_build_object(
      'name', b.name,
      'public', b.public
    )
    ORDER BY b.name
  ) AS buckets
  FROM storage.buckets b
),
storage_policies_json AS (
  SELECT jsonb_agg(
    jsonb_build_object(
      'policy_name', p.policyname,
      'permissive', p.permissive,
      'roles', p.roles,
      'command', p.cmd,
      'using', p.qual,
      'with_check', p.with_check
    )
    ORDER BY p.policyname
  ) AS policies
  FROM pg_policies p
  WHERE p.schemaname = 'storage'
    AND p.tablename = 'objects'
)
SELECT jsonb_build_object(
  'generated_at', now(),
  'tables', (
    SELECT COALESCE(jsonb_agg(
      jsonb_build_object(
        'table_name', tc.table_name,
        'columns', tc.columns,
        'rls_enabled', tc.rls_enabled,
        'rls_forced', tc.rls_forced,
        'policies', tc.policies,
        'grants', tc.grants
      )
      ORDER BY tc.table_name
    ), '[]'::jsonb)
    FROM tables_combined tc
  ),
  'storage', jsonb_build_object(
    'buckets', COALESCE((SELECT buckets FROM storage_buckets_json), '[]'::jsonb),
    'object_policies', COALESCE((SELECT policies FROM storage_policies_json), '[]'::jsonb)
  )
) AS schema_export;
