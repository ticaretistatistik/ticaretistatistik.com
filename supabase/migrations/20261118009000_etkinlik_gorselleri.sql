-- =====================================================================
-- Etkinlik görselleri: Google Takvim'deki etkinliklere afiş ve fotoğraf galerisi
-- Etkinlik bilgileri (ad, tarih, yer, açıklama) takvimde kalır; burada yalnızca
-- takvim kimliğine (UID) bağlı görseller tutulur. Dosyalar `media` deposundadır
-- (etkinlikler/… klasörü); her görselin yanında "-k" ekli küçük bir kopyası vardır.
-- Herkes okur; birim (yönetici, editör) yönetir.
-- =====================================================================

create table public.event_media (
  event_uid text primary key check (char_length(event_uid) between 1 and 300),
  -- Takvimdeki adın ve başlangıç tarihinin kopyası: etkinlik takvimden silinse de
  -- arşivde ve panelde tanınabilsin
  title text not null check (char_length(title) between 1 and 200),
  starts_at timestamptz not null,
  poster_path text check (poster_path ~ '^etkinlikler/[a-z0-9-]+/[a-z0-9-]+\.(webp|jpg)$'),
  poster_width integer check (poster_width between 1 and 10000),
  poster_height integer check (poster_height between 1 and 10000),
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_media_poster_size check ((poster_path is null) = (poster_width is null) and (poster_path is null) = (poster_height is null))
);

comment on table public.event_media is 'Takvim etkinliklerinin afişi; fotoğraflar event_photos tablosunda.';

create trigger event_media_set_updated_at
before update on public.event_media
for each row execute function public.set_updated_at();

create table public.event_photos (
  id uuid primary key default gen_random_uuid(),
  event_uid text not null references public.event_media (event_uid) on delete cascade,
  path text not null unique check (path ~ '^etkinlikler/[a-z0-9-]+/[a-z0-9-]+\.(webp|jpg)$'),
  width integer not null check (width between 1 and 10000),
  height integer not null check (height between 1 and 10000),
  position integer not null default 0,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.event_photos is 'Etkinlik fotoğraf galerisi (sıralı).';

create index event_photos_event_idx on public.event_photos (event_uid, position, created_at);

-- ---------------------------------------------------------------------
-- Erişim: herkes okur, birim yönetir
-- ---------------------------------------------------------------------
alter table public.event_media enable row level security;
alter table public.event_photos enable row level security;

create policy "event_media: herkes okur"
on public.event_media for select to anon, authenticated
using (true);

create policy "event_media: birim ekler"
on public.event_media for insert to authenticated
with check ((select public.is_staff()));

create policy "event_media: birim günceller"
on public.event_media for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "event_media: birim siler"
on public.event_media for delete to authenticated
using ((select public.is_staff()));

create policy "event_photos: herkes okur"
on public.event_photos for select to anon, authenticated
using (true);

create policy "event_photos: birim ekler"
on public.event_photos for insert to authenticated
with check ((select public.is_staff()));

create policy "event_photos: birim günceller"
on public.event_photos for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "event_photos: birim siler"
on public.event_photos for delete to authenticated
using ((select public.is_staff()));
