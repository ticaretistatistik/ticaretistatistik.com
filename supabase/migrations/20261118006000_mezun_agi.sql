-- =====================================================================
-- Mezun ve sektör ağı: mezun rehberi ve staj / iş ilanları
--
-- Mezunlar Google ile girip rehbere katılmak için başvurur; birim onaylar.
-- Mezun hangi bilgilerinin görüneceğini seçer (kurum, LinkedIn, fotoğraf) ve
-- kaydını istediği an silebilir. Herkese açık rehber list_public_alumni() ile
-- okunur: gizlenen alanlar hiç dönmez, e-posta hiçbir zaman dönmez.
-- =====================================================================

create type public.alumni_status as enum ('pending', 'approved', 'rejected', 'inactive');
create type public.opportunity_type as enum ('staj', 'tam-zamanli', 'yari-zamanli', 'proje');

-- ---------------------------------------------------------------------
-- Mezunlar
-- ---------------------------------------------------------------------
create table public.alumni (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  status public.alumni_status not null default 'pending',
  full_name text not null check (char_length(full_name) between 2 and 80),
  grad_year smallint not null check (grad_year between 1990 and 2100),
  degree text check (char_length(degree) <= 40),             -- ör. Lisans, Yüksek lisans
  job_title text check (char_length(job_title) <= 100),
  company text check (char_length(company) <= 100),
  sector text check (char_length(sector) <= 60),
  city text check (char_length(city) <= 60),
  linkedin_url text check (linkedin_url is null or linkedin_url ~* '^https://[^[:space:]]+$'),
  photo_url text check (photo_url is null or photo_url ~* '^https://[^[:space:]]+$'),
  listed boolean not null default true,         -- rehberde görünsün
  show_company boolean not null default true,   -- kurum adı görünsün
  show_linkedin boolean not null default true,  -- LinkedIn görünsün
  show_photo boolean not null default true,     -- fotoğraf görünsün
  review_note text check (char_length(review_note) <= 500),
  consent_at timestamptz not null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.alumni is 'Mezun rehberi kayıtları. Herkese açık liste list_public_alumni() ile okunur (mezunun gizlediği alanlar ve e-posta olmadan).';

create index alumni_status_idx on public.alumni (status);

create trigger alumni_set_updated_at
before update on public.alumni
for each row execute function public.set_updated_at();

-- Mezun kendi kaydının onay alanlarını değiştiremez
create or replace function public.guard_alumni_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.review_note := null;
      new.reviewed_at := null;
    else
      new.profile_id := old.profile_id;
      new.status := old.status;
      new.review_note := old.review_note;
      new.reviewed_at := old.reviewed_at;
      new.consent_at := old.consent_at;
    end if;
  end if;
  return new;
end;
$$;

create trigger alumni_guard
before insert or update on public.alumni
for each row execute function public.guard_alumni_row();

alter table public.alumni enable row level security;

create policy "alumni: kendi kaydını okur"
on public.alumni for select to authenticated
using (profile_id = (select auth.uid()));

create policy "alumni: birim tümünü okur"
on public.alumni for select to authenticated
using ((select public.is_staff()));

create policy "alumni: kendisi için başvurur"
on public.alumni for insert to authenticated
with check (profile_id = (select auth.uid()));

create policy "alumni: kendi kaydını günceller"
on public.alumni for update to authenticated
using (profile_id = (select auth.uid()))
with check (profile_id = (select auth.uid()));

create policy "alumni: birim günceller"
on public.alumni for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

-- Mezun kaydını istediği an silebilir (rehberden kaldırılma hakkı)
create policy "alumni: kendi kaydını siler"
on public.alumni for delete to authenticated
using (profile_id = (select auth.uid()));

create policy "alumni: admin siler"
on public.alumni for delete to authenticated
using ((select public.current_app_role()) = 'admin');

-- Herkese açık rehber: onaylı ve listede görünmeyi seçen mezunlar.
-- Gizlenen alanlar null döner; mentör bilgisi mentör kayıtlarından gelir.
create or replace function public.list_public_alumni()
returns table (
  profile_id uuid, full_name text, grad_year smallint, degree text, job_title text,
  company text, sector text, city text, linkedin_url text, photo_url text,
  is_mentor boolean, mentor_available boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.profile_id, a.full_name, a.grad_year, a.degree, a.job_title,
         case when a.show_company then a.company end,
         a.sector, a.city,
         case when a.show_linkedin then a.linkedin_url end,
         case when a.show_photo then a.photo_url end,
         (m.profile_id is not null) as is_mentor,
         coalesce(m.accepting and m.capacity > (
           select count(*) from public.mentorship_requests r
           where r.mentor_id = m.profile_id and r.status in ('matched', 'active')
         ), false) as mentor_available
  from public.alumni a
  left join public.mentors m on m.profile_id = a.profile_id and m.status = 'approved' and m.listed
  where a.status = 'approved' and a.listed
  order by a.grad_year desc, a.full_name;
$$;

revoke all on function public.list_public_alumni() from public;
grant execute on function public.list_public_alumni() to anon, authenticated;

-- ---------------------------------------------------------------------
-- Staj ve iş ilanları (birim yönetir)
-- ---------------------------------------------------------------------
create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  company text not null check (char_length(company) between 1 and 100),
  type public.opportunity_type not null default 'staj',
  location text check (char_length(location) <= 80),
  deadline date,                                  -- son başvuru günü; geçince sitede gizlenir
  url text not null check (url ~* '^(https://|mailto:)[^[:space:]]+$'),
  description text not null default '' check (char_length(description) <= 500),
  published boolean not null default true,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.opportunities is 'Staj ve iş ilanları. Herkes yalnızca published olanları görür; süresi geçenler sorguda elenir.';

create index opportunities_published_deadline_idx on public.opportunities (published, deadline);

create trigger opportunities_set_updated_at
before update on public.opportunities
for each row execute function public.set_updated_at();

alter table public.opportunities enable row level security;

create policy "opportunities: yayındakileri herkes okur"
on public.opportunities for select to anon, authenticated
using (published);

create policy "opportunities: birim tümünü okur"
on public.opportunities for select to authenticated
using ((select public.is_staff()));

create policy "opportunities: birim ekler"
on public.opportunities for insert to authenticated
with check ((select public.is_staff()));

create policy "opportunities: birim günceller"
on public.opportunities for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "opportunities: birim siler"
on public.opportunities for delete to authenticated
using ((select public.is_staff()));
