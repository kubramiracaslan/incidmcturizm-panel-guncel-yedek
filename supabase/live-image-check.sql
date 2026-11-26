-- live-image-check.sql
--
-- SADECE OKUMA YAPAR. Sadece `tours` tablosunun resim sütunlarını okur,
-- başka hiçbir sütun (kişisel veri yok), hiçbir yazma/DDL yok.
--
-- Amaç: LIVE'da tur resim sütunlarının gerçekte ne tuttuğunu (tam URL mü,
-- sadece path mi) doğrulamak — panel kodu sadece path ("hero/167...jpg")
-- yazıp tam URL'i okuma anında `getPublicUrl()` ile üretiyor; LIVE'daki
-- mevcut verinin de aynı varsayımla uyumlu olup olmadığını kontrol eder.
--
-- Kullanım: Her iki sorguyu da LIVE Supabase SQL Editor'da çalıştırın.

-- 1) Örnek satırlar — sadece 5 resim sütunu, en fazla 10 satır, doluları önce göster.
SELECT
  hero_image_path,
  tours_map_image,
  tours_image_1,
  tours_image_2,
  tours_image_3
FROM tours
ORDER BY hero_image_path IS NULL
LIMIT 10;

-- 2) Özet: toplam satır sayısı + her sütunda 'http' ile başlayan değer sayısı.
SELECT
  count(*) AS total_rows,
  count(*) FILTER (WHERE hero_image_path LIKE 'http%') AS hero_image_path_http_count,
  count(*) FILTER (WHERE tours_map_image LIKE 'http%') AS tours_map_image_http_count,
  count(*) FILTER (WHERE tours_image_1 LIKE 'http%') AS tours_image_1_http_count,
  count(*) FILTER (WHERE tours_image_2 LIKE 'http%') AS tours_image_2_http_count,
  count(*) FILTER (WHERE tours_image_3 LIKE 'http%') AS tours_image_3_http_count
FROM tours;
