-- =====================================================================
-- Projeler ve anketler (Veri ve Gelişim Birimi) ve proje ekipleri
-- =====================================================================

-- authors tablosu artık sitenin ortak kişi listesi: blog yazarları ve proje ekipleri
comment on table public.authors is
  'Kişiler (herkese açık): blog yazarları ve proje ekipleri. posts.author_keys ve project_members.person_key bu tablonun key değerlerini kullanır. profile_id doluysa kişi bir panel hesabına bağlıdır.';

create type public.project_type as enum ('proje', 'anket');

-- proje: planlaniyor | devam-ediyor | yayinda | bakimda | tamamlandi
-- anket: acik | kapali | sonuclandi
create type public.project_status as enum (
  'planlaniyor', 'devam-ediyor', 'yayinda', 'bakimda', 'tamamlandi',
  'acik', 'kapali', 'sonuclandi'
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 200),
  summary text not null default '' check (char_length(summary) <= 400),
  content text not null default '',                         -- Markdown
  type public.project_type not null default 'proje',
  status public.project_status not null default 'planlaniyor',
  start_date date not null default current_date,             -- proje başlangıcı / anket yayın günü
  end_date date,                                             -- anketlerde son yanıt günü
  cover_url text,
  tags text[] not null default '{}',
  links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array'),       -- [{label, url}]
  survey jsonb check (survey is null or jsonb_typeof(survey) = 'object'),             -- {formUrl, duration, questions, participants}
  results jsonb not null default '[]'::jsonb check (jsonb_typeof(results) = 'array'), -- [{question, note, unit, items: [{label, value}]}]
  publish_status public.post_status not null default 'draft',
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_status_matches_type check (
    (type = 'proje' and status in ('planlaniyor', 'devam-ediyor', 'yayinda', 'bakimda', 'tamamlandi'))
    or (type = 'anket' and status in ('acik', 'kapali', 'sonuclandi'))
  ),
  constraint projects_dates check (end_date is null or end_date >= start_date)
);

comment on table public.projects is 'Projeler ve anketler. Herkes yalnızca publish_status = published olanları görür.';

create index projects_publish_status_idx on public.projects (publish_status, start_date desc);
create index projects_created_by_idx on public.projects (created_by);

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

-- Proje ekibi: kişi + projedeki görevi, sitede `position` sırasıyla gösterilir
create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  person_key text not null references public.authors (key) on update cascade on delete restrict,
  role text check (role is null or char_length(role) <= 80),
  position smallint not null default 0,
  primary key (project_id, person_key)
);

comment on table public.project_members is 'Projeye atanmış kişiler. Kişi bir panel hesabına bağlıysa projeyi taslak/incelemede iken düzenleyebilir.';

create index project_members_person_idx on public.project_members (person_key);

-- ---------------------------------------------------------------------
-- Yetki yardımcıları. security definer: projects ve project_members
-- kuralları birbirini sorgularken sonsuz döngüye girmesin.
-- ---------------------------------------------------------------------

-- Oturumdaki kullanıcı, panel hesabına bağlı bir kişi olarak bu projenin ekibinde mi?
create or replace function public.is_project_member(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.project_members m
    join public.authors a on a.key = m.person_key
    where m.project_id = p_project_id
      and a.profile_id = (select auth.uid())
  );
$$;

-- Oturumdaki kullanıcı bu projeyi (ve ekibini) düzenleyebilir mi?
create or replace function public.can_edit_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case public.current_app_role()
    when 'admin' then true
    when 'editor' then true
    when 'author' then exists (
      select 1
      from public.projects p
      where p.id = p_project_id
        and p.publish_status in ('draft', 'review')
        and (p.created_by = (select auth.uid()) or public.is_project_member(p.id))
    )
    else false
  end;
$$;

-- ---------------------------------------------------------------------
-- projects erişim kuralları (yazılarla aynı akış)
-- ---------------------------------------------------------------------
alter table public.projects enable row level security;

create policy "projects: yayınlananları herkes okur"
on public.projects for select to anon, authenticated
using (publish_status = 'published');

create policy "projects: admin ve editör tümünü okur"
on public.projects for select to authenticated
using ((select public.current_app_role()) in ('admin', 'editor'));

create policy "projects: yazar kendi ve ekibinde olduğu projeleri okur"
on public.projects for select to authenticated
using (
  (select public.current_app_role()) = 'author'
  and (created_by = (select auth.uid()) or public.is_project_member(id))
);

create policy "projects: admin ve editör ekler"
on public.projects for insert to authenticated
with check ((select public.current_app_role()) in ('admin', 'editor'));

create policy "projects: yazar taslak ekler"
on public.projects for insert to authenticated
with check (
  (select public.current_app_role()) = 'author'
  and created_by = (select auth.uid())
  and publish_status in ('draft', 'review')
);

create policy "projects: admin ve editör günceller"
on public.projects for update to authenticated
using ((select public.current_app_role()) in ('admin', 'editor'))
with check ((select public.current_app_role()) in ('admin', 'editor'));

create policy "projects: yazar kendi ya da ekibindeki taslağı günceller"
on public.projects for update to authenticated
using (
  (select public.current_app_role()) = 'author'
  and publish_status in ('draft', 'review')
  and (created_by = (select auth.uid()) or public.is_project_member(id))
)
with check (
  (select public.current_app_role()) = 'author'
  and publish_status in ('draft', 'review')
);

create policy "projects: admin siler"
on public.projects for delete to authenticated
using ((select public.current_app_role()) = 'admin');

-- ---------------------------------------------------------------------
-- project_members: projesini görebilen ekibini de görür. Yazma yalnızca
-- set_project_members() üzerinden (doğrudan tablo yazımına kural yok = kapalı).
-- ---------------------------------------------------------------------
alter table public.project_members enable row level security;

create policy "project_members: görülebilen projelerin ekibi okunur"
on public.project_members for select to anon, authenticated
using (exists (select 1 from public.projects p where p.id = project_id));

-- Ekibi tek seferde, atomik olarak değiştirir. Yetki işlem başında bir kez
-- kontrol edilir (yazar kendini listeden çıkarırken işlemin ortasında yetkisini kaybetmesin).
-- p_members: [{ "key": "yigitefeavci", "role": "Proje lideri" }, ...] (sıra korunur)
create or replace function public.set_project_members(p_project_id uuid, p_members jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.can_edit_project(p_project_id) then
    raise exception 'Bu projenin ekibini düzenleme yetkin yok.' using errcode = '42501';
  end if;
  if p_members is null or jsonb_typeof(p_members) <> 'array' then
    raise exception 'Ekip listesi geçersiz.' using errcode = '22023';
  end if;

  delete from public.project_members where project_id = p_project_id;

  insert into public.project_members (project_id, person_key, role, position)
  select p_project_id, member ->> 'key', nullif(btrim(member ->> 'role'), ''), (ordinality - 1)::smallint
  from jsonb_array_elements(p_members) with ordinality as list(member, ordinality);
end;
$$;

revoke all on function public.set_project_members(uuid, jsonb) from public, anon;
grant execute on function public.set_project_members(uuid, jsonb) to authenticated;
