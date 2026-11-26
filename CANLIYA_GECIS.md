# Canlıya Geçiş — İnci DMC Turizm Paneli

## Hedef

Yeni panel (bu proje, Next.js + Supabase) **Cuma 6 Kasım**'da canlıya çıkacak.

**Öncelikler:**
1. Admin programlı tur ekler.
2. Onaylı acenteler tura özel grup fiyat tablosunu görür ve talep oluşturur.

**Akış:** acente kayıt talebi → admin onayı → ikisi giriş yapar → admin tur ekler → acente talep açar → admin onaylar/reddeder → mail bildirimleri.

## Veritabanları

| | Proje ref | Durum |
|---|---|---|
| **TEST** | `exfoiezgsvidpbdbkpqw` | Panel şu an bunu kullanıyor (`.env.local`) |
| **LIVE** | `golmptyxjzpsbyznhcrj` | Eski geliştiricinin kurduğu, web sitesi bunu okuyor. İçerik tabloları (turlar, blog, ana sayfa vb.) ve tur resimleri zaten var |

**Karar:** TEST canlıya çevrilmeyecek. LIVE'a sadece **eksik yapı** eklenecek:
- `talepler` + `status_changed_at`
- `notification_preferences`
- `tour_group_prices`
- `acentalar.can_view_prices`
- Gerekli GRANT/RLS
- Storage politikaları

Mevcut LIVE tablolarına ve verisine dokunulmayacak. Migration'lar: `supabase/migrations/0001-0003`.

**LIVE yedeği alındı** (5 Kasım günlük yedek indirildi).

## Şu Anki Aşama (5 Kasım, Perşembe)

Kod hazır ve push edildi (`7f32547`).

**Yapılacaklar sırayla:**
- [ ] (a) `schema-export.sql` ile TEST ve LIVE şemasını karşılaştır
- [ ] (b) Fark çıkar, idempotent `live-migration.sql` yaz
- [x] (c.1) Tur resim sütunları LIVE'da doğrulandı (format uyumlu, aşağıya bkz.) — bucket public ayarı ve next.config riski hâlâ açık
- [ ] (d) LIVE'da 3 admin kullanıcı (`app_metadata.role='admin'`)
- [ ] (e) Supabase LIVE SMTP (Resend) ve URL ayarı
- [ ] (f) Vercel'e LIVE env değerleri
- [ ] (g) Domain `panel.incidmcturizm.com`
- [ ] (h) Cuma web sitesinde "Acente Girişi"ni yeni panele yönlendirme

**Kapsam dışı:** Operasyon Yönetimi (OM) entegrasyonu Cuma'ya dahil değil, env değişkenleri tanımsız kalacak.

## Kesin Kurallar

- LIVE Supabase'e **asla** doğrudan bağlanma, yazma. LIVE'da SQL'i kullanıcı kendisi çalıştırır; ben sadece SQL dosyası yazarım.
- Silme/güncelleme/drop/veri değiştiren hiçbir komutu yazılı onay olmadan çalıştırma. Önce sor.
- `npm run dev` açıkken `npm run build` çalıştırma.
- Commit mesajı Türkçe ve açıklayıcı, imza satırı yok. Diff'i göstermeden commit etme. Push, söylenmeden yapılmaz.
- Alakasız dosyalara dokunma. `rapor.md`, `degisiklikler.diff`, `mail-preview.html` commit'e girmesin.
- Anahtar/secret değerlerini hiçbir yerde yazma, loglama.
- Kısa ve sade Türkçe cevap ver.

## Tur Resimleri — Rapor (5 Kasım)

**1) Bucket adı:** `tour-images` (sabit string — `src/lib/data/tour-actions.ts:62,73` ve `TOUR_IMAGES_BUCKET` sabiti, `src/lib/supabase/client.ts:19`). Ayrıca site içeriği için `site-images`, blog için `blog-post-images` bucket'ları da var (ayrı).

**2) DB'ye yazılan: sadece dosya yolu, tam URL değil.** `hero_image_path`, `tours_map_image`, `tours_image_1/2/3` kolonları `{imageType}/{timestamp}.{ext}` biçiminde bir **path** tutuyor (`tour-actions.ts:60`). `uploadTourImageAction` hem `path` hem `url` döndürüyor ama sadece `path` tur satırına kaydediliyor; `url` yalnızca admin formunda anlık önizleme için kullanılıp atılıyor. Tam URL her okumada `tourImageUrl(path)` → `supabase.storage.from("tour-images").getPublicUrl(path)` ile yeniden üretiliyor (`client.ts:27-31`).

**3) `next.config.ts`'de `images` ayarı yok — ne `remotePatterns` ne `domains`, `SUPABASE_URL`'den türetilen hiçbir şey de yok.** Bu şu an sorun çıkarmıyor çünkü tur görselini gösteren her `next/image` kullanımı `unoptimized` prop'u taşıyor (bu prop Next'in optimizasyon/proxy katmanını — ve onun uyguladığı domain izin listesini — tamamen devre dışı bırakıyor). Yani LIVE'ın Supabase adresine geçişte next.config'e dokunmaya gerek yok. **Risk:** ileride `unoptimized` olmadan yeni bir `<Image>` kullanımı eklenirse (örn. tur görseli için), remotePatterns tanımlı olmadığından "hostname is not configured" hatasıyla çöker.

**4) Bucket politikası migration'larda hiç yok.** `supabase/migrations/0001-0003` içinde storage/bucket/policy ile ilgili tek satır yok (grep boş döndü) — bucket ve politikaları bu repo dışında (muhtemelen Supabase konsolundan, eski geliştirici tarafından) kurulmuş. Yazma: `uploadTourImageAction` **service_role** (`createSupabaseAdminClient`) ile yazıyor, yani Storage RLS'i tamamen atlıyor; tek kapı admin kontrolü uygulama kodunda (`user.role !== "admin"`), bir storage policy değil. Okuma: kod `getPublicUrl()` kullanıyor (signed URL değil) — bu ancak bucket Supabase proje ayarlarında **public** işaretliyse çalışır; bu ayar hiçbir migration'da oluşturulmuyor, yani LIVE'da bucket'ın gerçekten public olup olmadığı kod üzerinden doğrulanamaz, LIVE'da elle kontrol edilmeli (madde c'nin parçası).

**5) LIVE doğrulaması (6 Kasım) — `supabase/live-image-check.sql` LIVE'da çalıştırıldı:** Tur resim sütunları (`hero_image_path`, `tours_map_image`, `tours_image_1/2/3`) **uyumlu** — panelin path-tabanlı okuma/yazma varsayımıyla eşleşiyor, değişiklik gerekmiyor. **Not:** bu kontrol sadece sütun değerlerinin formatını (path mi, tam URL mi) doğruladı; bucket'ın `public` olup olmadığı ve next.config'deki `unoptimized` riski (madde 3-4) bu kontrolün kapsamı dışında, hâlâ ayrıca doğrulanmalı.

## `tours_map_image = ""` Davranışı — Rapor (6 Kasım)

**Sonuç: "resim yok" olarak sayılıyor, kırık adres üretilmiyor.** `tourImageUrl()` (`lib/supabase/client.ts:29-32`) `if (!path) return "";` kontrolü yapıyor — JS'te boş string falsy olduğundan `getPublicUrl` hiç çağrılmadan direkt `""` döner. Bu değerin tek kullanıldığı yer admin'in "Tur Düzenle" formundaki Görseller sekmesi (`ImagesTab.tsx:72-76`): `{slot.url ? <img .../> : <Icon .../>}` — boş string falsy olduğu için placeholder ikon gösterilir, `<img>` render edilmez. Ayrıca `tours_map_image`, agent/admin'in gördüğü tur sayfalarında/kartlarında (`Tour` arayüzü) **hiç kullanılmıyor** — sadece admin'in düzenleme formunun bir parçası, bu yüzden bu sütunun boş olması hiçbir görüntüleme sayfasında etkili değil.

## Ek Kod Taraması — Rapor (6 Kasım)

**(a) `*_en` sütunları:** Panel kodu `title_en`, `duration_en`, `short_description_en`, `long_description_en` (`tours`) ve `content_en`/`title_en`/`description_en` (`tour_highlights`, `tour_inclusions`, `tour_tips`, `tour_daily_programs`) sütunlarını **hem okuyor hem yazıyor** — ama **sadece admin'in "Tur Ekle/Düzenle" formunda** (`getTourForEdit` okuma: `supabase-repository.ts:695,711-714`; `createTourAction`/`updateTourAction` yazma: `supabase-repository.ts:565-637, 848-932`). Ana tur listeleme/görüntüleme sorguları (`listTours`, `getTourById` — satır 486, 519, 1195) bu sütunları hiç seçmiyor; blog ve ana sayfa yönetiminde `_en` sütunu yok. Yani İngilizce alanlar sadece admin formunda tutuluyor, panelin kendi görüntüleme sayfalarında kullanılmıyor (muhtemelen ayrı halka açık web sitesi okuyor).

**(b) `talepler` / `notification_preferences` / `acentalar` — hangi client:**

| Tablo | Session (authenticated) | service_role (admin) |
|---|---|---|
| `talepler` | `listRequests`, `getRequestById`, `createRequest`, `updateRequestStatus` (`supabase-repository.ts`); `markPendingAndSyncToOperationManagement`, `retrySingleRequest` (`omSync.ts`) | `deleteTour`'un talep-sayısı güvenlik kontrolü (`supabase-repository.ts:1004-1013`); `retryPendingRequests` — cron, oturum yok (`omSync.ts:126`) |
| `acentalar` | `loadAgencyProfile` (`auth/session.ts:32`), `listAgencies`, `getAgencyById`, `updateAgencyStatus`, `updateAgencyProfile` (`supabase-repository.ts`) | `updateAgencyCanViewPrices` (`supabase-repository.ts:1771`); `signUpAction` insert (`auth/actions.ts:138-139`); `createAgencyAction` insert (`auth/admin-actions.ts:76`); `retryPendingRequests`'in acenta sorgusu (`omSync.ts:148`) |
| `notification_preferences` | **Her işlem** — `getNotificationPreferences` (`notifications/preferences.ts:30-32`), `updateNotificationPreferenceAction` (`notifications/actions.ts:29-30`) | *(hiç kullanılmıyor)* |

**⚠ Bulgu (notification_preferences):** RLS policy'si sadece `auth.uid() = user_id` (`supabase/notification_preferences.sql:11-13`). `notifyRequestStatus.ts`, admin bir talebin durumunu değiştirdiğinde **admin'in kendi session'ıyla** `getNotificationPreferences(agencyUserId, "agent")` çağırıyor — ama session client'ın `auth.uid()`'i admin'in kendi id'si, sorgudaki `agencyUserId` ise acentenin id'si. RLS bu satırı görünmez yapıyor; hata fırlamıyor, sessizce **0 satır** dönüyor. Kod bunu "tercih hiç ayarlanmamış" ile aynı sayıp varsayılana (`talep_durumu_epostalari: true`) düşüyor. **Sonuç: acente "Talep durumu e-postaları"nı kapatsa bile, admin durumu değiştirdiğinde mail yine gönderiliyor — tercih sessizce etkisiz.** (Değişiklik yapılmadı, sadece rapor.)

**Çözüldü:** okuma service_role ile yapılıyor (commit 05ca874, origin/main'de); canlıda service_role izinleri doğrulandı (26 Kasım).

**(c) Blog ve ana sayfa yönetimi hangi bucket'a yazıyor:** Blog görselleri `blog-post-images` bucket'ına (`blog-actions.ts:30`), ana sayfa/site görselleri (logo, hero, hizmet görselleri vb.) `site-images` bucket'ına (`home-actions.ts:81`, ve silme işlemleri için `supabase-repository.ts:1293,1340,1504,1527`) yazılıyor. İkisi de yazma için **service_role** (`createSupabaseAdminClient`) kullanıyor — tur görselleriyle aynı desen (admin kontrolü uygulama kodunda, storage policy'de değil).

## LIVE'a Uygulanan Ek Migration (25 Kasım)

`supabase/live-en-kolonlar.sql` (live-migration.sql'in sadece "2) İngilizce içerik sütunları" bölümü — tours, tour_highlights, tour_inclusions, tour_tips, tour_daily_programs _en sütunları) **25 Kasım'da kullanıcı tarafından LIVE'a uygulandı**. Eklenen sütunlar boş (`null`) — mevcut veriye dokunulmadı, sadece yapı eklendi.
