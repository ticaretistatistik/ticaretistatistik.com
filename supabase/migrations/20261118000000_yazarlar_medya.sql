-- =====================================================================
-- Yazarlar ve medya deposu
-- =====================================================================

-- ---------------------------------------------------------------------
-- Yazarlar: blog yazılarındaki author_keys bu tablonun anahtarlarıdır.
-- Bir yazar bir site kullanıcısına (profile) bağlanabilir ama zorunlu değil.
-- ---------------------------------------------------------------------
create table public.authors (
  key text primary key check (key ~ '^[a-z0-9_-]+$'),
  name text not null,
  title text,
  url text,
  image_url text,
  profile_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.authors is 'Blog yazarları (herkese açık). posts.author_keys bu tablodaki key değerlerini kullanır.';

create trigger authors_set_updated_at
before update on public.authors
for each row execute function public.set_updated_at();

alter table public.authors enable row level security;

create policy "authors: herkes okur"
on public.authors for select to anon, authenticated
using (true);

create policy "authors: admin ve editör ekler"
on public.authors for insert to authenticated
with check ((select public.current_app_role()) in ('admin', 'editor'));

create policy "authors: admin ve editör günceller"
on public.authors for update to authenticated
using ((select public.current_app_role()) in ('admin', 'editor'))
with check ((select public.current_app_role()) in ('admin', 'editor'));

create policy "authors: admin siler"
on public.authors for delete to authenticated
using ((select public.current_app_role()) = 'admin');

-- ---------------------------------------------------------------------
-- Medya deposu: blog görselleri ve belgeler (herkese açık okuma).
-- SVG bilinçli olarak kapalı (içinde betik çalıştırılabilir).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  10485760, -- 10 MB
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do nothing;

create policy "media: panel kullanıcıları yükler"
on storage.objects for insert to authenticated
with check (bucket_id = 'media' and (select public.current_app_role()) is not null);

create policy "media: panel kullanıcıları listeler"
on storage.objects for select to authenticated
using (bucket_id = 'media' and (select public.current_app_role()) is not null);

create policy "media: admin ve editör günceller"
on storage.objects for update to authenticated
using (bucket_id = 'media' and (select public.current_app_role()) in ('admin', 'editor'));

create policy "media: admin ve editör siler"
on storage.objects for delete to authenticated
using (bucket_id = 'media' and (select public.current_app_role()) in ('admin', 'editor'));
