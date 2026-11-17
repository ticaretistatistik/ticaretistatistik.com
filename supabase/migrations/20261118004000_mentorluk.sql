-- =====================================================================
-- Mentörlük programı: mentörler, öğrenci başvuruları ve eşleşmeler
--
-- Akış: öğrenci başvurur (pending) → birim bir mentöre atar (matched)
--       → mentör kabul eder (active) ya da reddeder (tekrar pending)
--       → görüşmeler biter (completed). Öğrenci geri çekebilir (cancelled),
--       birim uygun bulmayabilir (rejected).
--
-- Mentörlük hesapları panel rollerinden (app_role) bağımsızdır: rolü olmayan
-- bir kullanıcı öğrenci ya da mentör olabilir ama yönetim paneline giremez.
-- E-posta adresleri tablolarda tutulmaz; mentorship_contacts() yalnızca
-- yetkili tarafa (kabul edilmiş eşleşmenin iki ucu ya da birim) döndürür.
-- =====================================================================

create type public.mentor_status as enum ('pending', 'approved', 'rejected', 'inactive');
create type public.mentorship_status as enum ('pending', 'matched', 'active', 'completed', 'rejected', 'cancelled');
create type public.meeting_pref as enum ('online', 'yuz-yuze', 'farketmez');

-- Birim (mentörlük yönetimi): yönetici ve editörler
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('admin', 'editor'), false);
$$;

-- ---------------------------------------------------------------------
-- Mentörler
-- ---------------------------------------------------------------------
create table public.mentors (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  status public.mentor_status not null default 'pending',
  full_name text not null check (char_length(full_name) between 2 and 80),
  job_title text check (char_length(job_title) <= 100),
  company text check (char_length(company) <= 100),
  sector text check (char_length(sector) <= 60),
  is_alumni boolean not null default false,
  grad_year smallint check (grad_year between 1990 and 2100),
  bio text not null default '' check (char_length(bio) <= 800),            -- herkese açık tanıtım
  topics text[] not null default '{}' check (cardinality(topics) <= 12),  -- destek verebileceği konular
  linkedin_url text check (linkedin_url is null or linkedin_url ~* '^https://[^[:space:]]+$'),
  photo_url text check (photo_url is null or photo_url ~* '^https://[^[:space:]]+$'),
  capacity smallint not null default 2 check (capacity between 1 and 10),
  meeting public.meeting_pref not null default 'farketmez',
  accepting boolean not null default true,  -- yeni öğrenci kabul ediyor mu
  listed boolean not null default true,     -- herkese açık mentör listesinde görünsün mü
  motivation text not null default '' check (char_length(motivation) <= 1500),  -- yalnızca birim ve kendisi görür
  review_note text check (char_length(review_note) <= 500),                      -- birimin karar notu (mentöre gösterilir)
  consent_at timestamptz not null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.mentors is 'Mentörler ve mentör başvuruları. Herkese açık liste list_public_mentors() ile okunur (iletişim ve başvuru notu olmadan).';

create index mentors_status_idx on public.mentors (status);

create trigger mentors_set_updated_at
before update on public.mentors
for each row execute function public.set_updated_at();

-- Mentör kendi kaydında karar alanlarını değiştiremez (onay yalnızca birimden)
create or replace function public.guard_mentor_row()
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

create trigger mentors_guard
before insert or update on public.mentors
for each row execute function public.guard_mentor_row();

alter table public.mentors enable row level security;

create policy "mentors: kendi kaydını okur"
on public.mentors for select to authenticated
using (profile_id = (select auth.uid()));

create policy "mentors: birim tümünü okur"
on public.mentors for select to authenticated
using ((select public.is_staff()));

create policy "mentors: kendisi için başvurur"
on public.mentors for insert to authenticated
with check (profile_id = (select auth.uid()));

create policy "mentors: kendi profilini günceller"
on public.mentors for update to authenticated
using (profile_id = (select auth.uid()))
with check (profile_id = (select auth.uid()));

create policy "mentors: birim günceller"
on public.mentors for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "mentors: admin siler"
on public.mentors for delete to authenticated
using ((select public.current_app_role()) = 'admin');

-- ---------------------------------------------------------------------
-- Öğrenci başvuruları / eşleşmeler
-- ---------------------------------------------------------------------
create table public.mentorship_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  program text check (char_length(program) <= 100),
  class_year text check (char_length(class_year) <= 40),
  topics text[] not null default '{}' check (cardinality(topics) <= 12),
  goals text not null check (char_length(goals) between 30 and 2000),
  preferred_mentor_id uuid references public.mentors (profile_id) on delete set null,
  meeting public.meeting_pref not null default 'farketmez',
  linkedin_url text check (linkedin_url is null or linkedin_url ~* '^https://[^[:space:]]+$'),
  status public.mentorship_status not null default 'pending',
  mentor_id uuid references public.mentors (profile_id) on delete set null,
  declined_by uuid[] not null default '{}',                  -- bu talebi reddeden mentörler (tekrar atanmaz)
  status_note text check (char_length(status_note) <= 500),  -- öğrenciye gösterilen not
  consent_at timestamptz not null,
  matched_at timestamptz,
  accepted_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.mentorship_requests is 'Öğrencilerin mentörlük başvuruları ve eşleşmeleri. Durum geçişleri yalnızca fonksiyonlarla yapılır.';

-- Bir öğrencinin aynı anda tek açık başvurusu olabilir
create unique index mentorship_one_open_request
on public.mentorship_requests (student_id)
where status in ('pending', 'matched', 'active');

create index mentorship_requests_status_idx on public.mentorship_requests (status, created_at desc);
create index mentorship_requests_mentor_idx on public.mentorship_requests (mentor_id);

create trigger mentorship_requests_set_updated_at
before update on public.mentorship_requests
for each row execute function public.set_updated_at();

-- Öğrenci başvurusunu yalnızca beklemedeyken düzeltebilir; durum alanlarına dokunamaz
create or replace function public.guard_mentorship_request_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.mentor_id := null;
      new.declined_by := '{}';
      new.status_note := null;
      new.matched_at := null;
      new.accepted_at := null;
      new.closed_at := null;
    else
      new.student_id := old.student_id;
      new.status := old.status;
      new.mentor_id := old.mentor_id;
      new.declined_by := old.declined_by;
      new.status_note := old.status_note;
      new.consent_at := old.consent_at;
      new.matched_at := old.matched_at;
      new.accepted_at := old.accepted_at;
      new.closed_at := old.closed_at;
    end if;
  end if;
  return new;
end;
$$;

create trigger mentorship_requests_guard
before insert or update on public.mentorship_requests
for each row execute function public.guard_mentorship_request_row();

alter table public.mentorship_requests enable row level security;

create policy "mentorship: öğrenci kendi başvurularını okur"
on public.mentorship_requests for select to authenticated
using (student_id = (select auth.uid()));

create policy "mentorship: mentör kendisine atananları okur"
on public.mentorship_requests for select to authenticated
using (mentor_id = (select auth.uid()));

create policy "mentorship: birim tümünü okur"
on public.mentorship_requests for select to authenticated
using ((select public.is_staff()));

create policy "mentorship: öğrenci başvurur"
on public.mentorship_requests for insert to authenticated
with check (student_id = (select auth.uid()));

create policy "mentorship: öğrenci bekleyen başvurusunu düzeltir"
on public.mentorship_requests for update to authenticated
using (student_id = (select auth.uid()) and status = 'pending')
with check (student_id = (select auth.uid()));

create policy "mentorship: admin siler"
on public.mentorship_requests for delete to authenticated
using ((select public.current_app_role()) = 'admin');

-- Mentör silinirse (hesap silme) bekleyen ve süren eşleşmeleri yeniden eşleştirmeye döner
create or replace function public.release_mentor_requests()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.mentorship_requests
  set status = 'pending', mentor_id = null, matched_at = null, accepted_at = null,
      status_note = 'Mentörün programdan ayrıldı; seni yeniden eşleştireceğiz.'
  where mentor_id = old.profile_id and status in ('matched', 'active');
  return old;
end;
$$;

create trigger mentors_release_requests
before delete on public.mentors
for each row execute function public.release_mentor_requests();

-- ---------------------------------------------------------------------
-- Okuma fonksiyonları
-- ---------------------------------------------------------------------

-- Herkese açık mentör listesi: onaylı ve listede görünmeyi kabul edenler.
-- İletişim bilgisi ve başvuru notu içermez.
create or replace function public.list_public_mentors()
returns table (
  profile_id uuid, full_name text, job_title text, company text, sector text,
  is_alumni boolean, grad_year smallint, bio text, topics text[], linkedin_url text,
  photo_url text, meeting public.meeting_pref, capacity smallint, open_slots integer, accepting boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.profile_id, m.full_name, m.job_title, m.company, m.sector,
         m.is_alumni, m.grad_year, m.bio, m.topics, m.linkedin_url,
         m.photo_url, m.meeting, m.capacity,
         greatest(m.capacity - count(r.id), 0)::integer as open_slots,
         m.accepting
  from public.mentors m
  left join public.mentorship_requests r
    on r.mentor_id = m.profile_id and r.status in ('matched', 'active')
  where m.status = 'approved' and m.listed
  group by m.profile_id
  order by m.full_name;
$$;

-- E-postalar: birim tüm başvurularınkini, öğrenci ve mentör yalnızca kabul edilmiş
-- (active/completed) eşleşmelerindeki karşı tarafınkini görür.
create or replace function public.mentorship_contacts()
returns table (request_id uuid, student_email text, mentor_email text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, s.email::text, m.email::text
  from public.mentorship_requests r
  join auth.users s on s.id = r.student_id
  left join auth.users m on m.id = r.mentor_id
  where public.is_staff()
     or ((r.student_id = (select auth.uid()) or r.mentor_id = (select auth.uid()))
         and r.status in ('active', 'completed'));
$$;

-- ---------------------------------------------------------------------
-- Durum geçişleri
-- ---------------------------------------------------------------------

-- Birim: bekleyen başvuruyu bir mentöre atar
create or replace function public.assign_mentor(p_request_id uuid, p_mentor_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.mentorship_requests%rowtype;
  m public.mentors%rowtype;
  busy integer;
begin
  if not public.is_staff() then
    raise exception 'Eşleştirmeyi yalnızca birim yapabilir.' using errcode = '42501';
  end if;

  select * into r from public.mentorship_requests where id = p_request_id for update;
  if not found then raise exception 'Başvuru bulunamadı.' using errcode = 'P0002'; end if;
  if r.status <> 'pending' then raise exception 'Bu başvuru eşleştirmeye açık değil.' using errcode = 'P0001'; end if;

  select * into m from public.mentors where profile_id = p_mentor_id for update;
  if not found or m.status <> 'approved' then raise exception 'Mentör onaylı değil.' using errcode = 'P0001'; end if;
  if p_mentor_id = r.student_id then raise exception 'Öğrenci kendisiyle eşleştirilemez.' using errcode = 'P0001'; end if;
  if p_mentor_id = any (r.declined_by) then raise exception 'Bu mentör talebi daha önce reddetti.' using errcode = 'P0001'; end if;

  select count(*) into busy from public.mentorship_requests where mentor_id = p_mentor_id and status in ('matched', 'active');
  if busy >= m.capacity then raise exception 'Mentörün kontenjanı dolu.' using errcode = 'P0001'; end if;

  update public.mentorship_requests
  set status = 'matched', mentor_id = p_mentor_id, matched_at = now(), status_note = null
  where id = p_request_id;
end;
$$;

-- Birim: mentör yanıt vermiyorsa eşleşmeyi geri alır
create or replace function public.unassign_mentor(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Bu işlemi yalnızca birim yapabilir.' using errcode = '42501';
  end if;
  update public.mentorship_requests
  set status = 'pending', mentor_id = null, matched_at = null
  where id = p_request_id and status = 'matched';
  if not found then raise exception 'Yalnızca yanıt bekleyen eşleşmeler geri alınabilir.' using errcode = 'P0001'; end if;
end;
$$;

-- Birim: başvuruyu uygun bulmaz (öğrenciye not gösterilir)
create or replace function public.reject_mentorship_request(p_request_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Bu işlemi yalnızca birim yapabilir.' using errcode = '42501';
  end if;
  update public.mentorship_requests
  set status = 'rejected', mentor_id = null, closed_at = now(), status_note = nullif(left(btrim(p_note), 500), '')
  where id = p_request_id and status in ('pending', 'matched');
  if not found then raise exception 'Bu başvuru kapatılamaz.' using errcode = 'P0001'; end if;
end;
$$;

-- Mentör: kendisine atanan talebi kabul ya da reddeder
create or replace function public.respond_to_mentorship(p_request_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.mentorship_requests%rowtype;
begin
  select * into r from public.mentorship_requests where id = p_request_id for update;
  if not found or r.mentor_id is distinct from (select auth.uid()) then
    raise exception 'Bu talep sana atanmamış.' using errcode = '42501';
  end if;
  if r.status <> 'matched' then raise exception 'Bu talep artık yanıt beklemiyor.' using errcode = 'P0001'; end if;

  if p_accept then
    update public.mentorship_requests set status = 'active', accepted_at = now(), status_note = null where id = p_request_id;
  else
    update public.mentorship_requests
    set status = 'pending', mentor_id = null, matched_at = null,
        declined_by = array_append(declined_by, r.mentor_id),
        status_note = 'Eşleştiğin mentörün şu an uygun değil; seni başka bir mentörle eşleştireceğiz.'
    where id = p_request_id;
  end if;
end;
$$;

-- Mentör ya da birim: süren mentörlüğü tamamlandı olarak kapatır
create or replace function public.complete_mentorship(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.mentorship_requests
  set status = 'completed', closed_at = now()
  where id = p_request_id
    and status = 'active'
    and (mentor_id = (select auth.uid()) or public.is_staff());
  if not found then raise exception 'Bu mentörlük tamamlanamaz.' using errcode = 'P0001'; end if;
end;
$$;

-- Öğrenci: eşleşme kabul edilmeden önce başvurusunu geri çeker
create or replace function public.cancel_mentorship_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.mentorship_requests
  set status = 'cancelled', mentor_id = null, closed_at = now()
  where id = p_request_id
    and student_id = (select auth.uid())
    and status in ('pending', 'matched');
  if not found then raise exception 'Bu başvuru geri çekilemez.' using errcode = 'P0001'; end if;
end;
$$;

-- Birim: mentör başvurusunu onaylar, reddeder ya da mentörü pasife alır
create or replace function public.review_mentor(p_mentor_id uuid, p_status public.mentor_status, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Bu işlemi yalnızca birim yapabilir.' using errcode = '42501';
  end if;
  update public.mentors
  set status = p_status, review_note = nullif(left(btrim(coalesce(p_note, '')), 500), ''), reviewed_at = now()
  where profile_id = p_mentor_id;
  if not found then raise exception 'Mentör bulunamadı.' using errcode = 'P0002'; end if;

  -- Artık onaylı olmayan mentörün yanıt bekleyen talepleri yeniden eşleştirmeye döner
  if p_status <> 'approved' then
    update public.mentorship_requests
    set status = 'pending', mentor_id = null, matched_at = null
    where mentor_id = p_mentor_id and status = 'matched';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Yetkiler: fonksiyonlar varsayılan olarak herkese açık oluşturulur
-- ---------------------------------------------------------------------
revoke all on function public.list_public_mentors() from public;
grant execute on function public.list_public_mentors() to anon, authenticated;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.mentorship_contacts()',
    'public.assign_mentor(uuid, uuid)',
    'public.unassign_mentor(uuid)',
    'public.reject_mentorship_request(uuid, text)',
    'public.respond_to_mentorship(uuid, boolean)',
    'public.complete_mentorship(uuid)',
    'public.cancel_mentorship_request(uuid)',
    'public.review_mentor(uuid, public.mentor_status, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end;
$$;
