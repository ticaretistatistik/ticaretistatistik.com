-- =====================================================================
-- Roller, profiller ve blog yazıları
--
-- Panel rolleri:
--   admin   → her şeyi yönetir, rol atar, yazı siler
--   editor  → tüm yazıları görür, düzenler ve yayınlar
--   author  → yalnızca kendi taslaklarını yazar ve incelemeye gönderir
--   (null)  → panel erişimi yok (varsayılan)
-- =====================================================================

create type public.app_role as enum ('admin', 'editor', 'author');
create type public.post_status as enum ('draft', 'review', 'published', 'archived');

-- ---------------------------------------------------------------------
-- Ortak: updated_at alanını otomatik güncelle
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Profiller
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  role public.app_role,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Giriş yapan kullanıcıların profili ve panel rolü (role null ise panel erişimi yok).';

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Yeni kullanıcı kaydolduğunda rolsüz bir profil oluştur
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Oturumdaki kullanıcının rolü. security definer: RLS içinde profiles'ı
-- tekrar sorgularken sonsuz döngüye girmemek için.
create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

-- Giriş yapmış bir kullanıcı kendi rolünü yükseltemez; rolü yalnızca admin
-- (ya da SQL editörü / gizli anahtar) değiştirebilir. security invoker:
-- current_user çağıran rolü (authenticated, service_role…) gösterir.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user = 'authenticated'
     and coalesce(public.current_app_role() = 'admin', false) = false then
    raise exception 'Rol yalnızca yöneticiler tarafından değiştirilebilir.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role
before update on public.profiles
for each row execute function public.guard_profile_role();

alter table public.profiles enable row level security;

create policy "profiles: kendi profilini okur"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy "profiles: admin herkesi okur"
on public.profiles for select to authenticated
using ((select public.current_app_role()) = 'admin');

create policy "profiles: kendi profilini günceller"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "profiles: admin herkesi günceller"
on public.profiles for update to authenticated
using ((select public.current_app_role()) = 'admin')
with check ((select public.current_app_role()) = 'admin');

-- ---------------------------------------------------------------------
-- Blog yazıları
-- ---------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 200),
  description text,
  content text not null default '',            -- Markdown
  cover_url text,
  tags text[] not null default '{}',
  author_keys text[] not null default '{}',    -- blog/authors.yml anahtarları
  status public.post_status not null default 'draft',
  published_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_published_has_date check (status <> 'published' or published_at is not null)
);

comment on table public.posts is 'Blog yazıları. Herkes yalnızca status = published olanları görür.';

create index posts_status_published_at_idx on public.posts (status, published_at desc);
create index posts_created_by_idx on public.posts (created_by);

create trigger posts_set_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

alter table public.posts enable row level security;

-- Okuma
create policy "posts: yayınlananları herkes okur"
on public.posts for select to anon, authenticated
using (status = 'published');

create policy "posts: admin ve editör tümünü okur"
on public.posts for select to authenticated
using ((select public.current_app_role()) in ('admin', 'editor'));

create policy "posts: yazar kendi yazılarını okur"
on public.posts for select to authenticated
using ((select public.current_app_role()) = 'author' and created_by = (select auth.uid()));

-- Ekleme
create policy "posts: admin ve editör ekler"
on public.posts for insert to authenticated
with check ((select public.current_app_role()) in ('admin', 'editor'));

create policy "posts: yazar taslak ekler"
on public.posts for insert to authenticated
with check (
  (select public.current_app_role()) = 'author'
  and created_by = (select auth.uid())
  and status in ('draft', 'review')
);

-- Güncelleme
create policy "posts: admin ve editör günceller"
on public.posts for update to authenticated
using ((select public.current_app_role()) in ('admin', 'editor'))
with check ((select public.current_app_role()) in ('admin', 'editor'));

create policy "posts: yazar kendi taslağını günceller"
on public.posts for update to authenticated
using (
  (select public.current_app_role()) = 'author'
  and created_by = (select auth.uid())
  and status in ('draft', 'review')
)
with check (
  (select public.current_app_role()) = 'author'
  and created_by = (select auth.uid())
  and status in ('draft', 'review')
);

-- Silme
create policy "posts: admin siler"
on public.posts for delete to authenticated
using ((select public.current_app_role()) = 'admin');
