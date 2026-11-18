-- =====================================================================
-- Anket bulguları: anketin amacı/yöntemi (content) ile bulgular ayrı yazılır.
-- Bulgular sitede anket sayfasında, sonuç grafiklerinin üstünde ayrı bir
-- bölüm olarak gösterilir. Projelerde (type = 'proje') kullanılmaz, boş kalır.
-- Yalnızca yeni bir sütun ekler; mevcut veriye dokunmaz. Erişim kuralları
-- tablo düzeyinde olduğu için yeni sütun için ek kural gerekmez.
-- =====================================================================

alter table public.projects
  add column findings text not null default '';

comment on column public.projects.findings is 'Anketin öne çıkan bulguları (Markdown); yalnızca anketlerde kullanılır.';
