-- Dergi gibi büyük PDF'ler için medya deposunun dosya sınırı 50 MB'a çıkarıldı
-- (Supabase Free planının izin verdiği üst sınır). Panelde görsel yükleme ayrıca 10 MB ile sınırlıdır.
update storage.buckets
set file_size_limit = 52428800
where id = 'media';
