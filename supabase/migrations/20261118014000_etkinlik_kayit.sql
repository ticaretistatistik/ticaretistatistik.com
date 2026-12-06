-- =====================================================================
-- Etkinlik kayıt formu, yedek liste ve kapıda yoklama
--
-- Etkinliğin kendisi (ad, tarih, yer) Google Takvim'de kalır; form ve kayıtlar
-- takvim kimliğine (UID) bağlanır. Ad, tarih ve yer burada da kopyalanır: etkinlik
-- takvimden kalksa da kayıtlar panelde tanınabilsin.
--
-- Akış: birim formu açar → katılımcı kaydolur (kontenjan doluysa yedek listeye düşer)
--       → kayıtlı biri iptal edince, silinince ya da kontenjan artınca sıradaki
--       yedek kendiliğinden kayıtlı olur → kapıda giriş kartındaki QR okutulur.
--
-- Erişim: form "login" ise yalnızca Google ile giriş yapanlar, "open" ise herkes
-- kaydolur. Girişsiz kaydı yalnızca sunucu, Turnstile doğrulamasından sonra gizli
-- anahtarla yapar. Tablolara kullanıcı tarafından doğrudan yazılamaz; kayıt
-- register_for_event / register_guest_for_event ile, iptal ve yoklama sunucuda yapılır.
--
-- Kodlar: pass_code giriş kartındaki QR'da, cancel_token yalnızca e-postadaki iptal
-- bağlantısında bulunur (QR'ın ekran görüntüsünü gören kaydı iptal edemesin).
-- Yoklama linkinin kodu ayrı tabloda durur; yalnızca birim görür.
-- =====================================================================

create type public.event_form_access as enum ('login', 'open');
create type public.registration_status as enum ('registered', 'waitlisted', 'cancelled');
create type public.registration_source as enum ('form', 'walk_in');

-- ---------------------------------------------------------------------
-- Etkinlik başına form ayarları
-- ---------------------------------------------------------------------
create table public.event_forms (
  event_uid text primary key check (char_length(event_uid) between 1 and 300),
  title text not null check (char_length(title) between 1 and 200),
  starts_at timestamptz not null,
  location text check (char_length(location) <= 300),
  is_open boolean not null default false,
  access public.event_form_access not null default 'login',
  capacity integer check (capacity between 1 and 10000),       -- boşsa sınırsız
  closes_at timestamptz,                                       -- boşsa etkinlik başlangıcı
  -- [{ id, type: text|choice|yesno, label, required, options? }]; doğrulama sunucuda da yapılır
  questions jsonb not null default '[]'
    check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) <= 20 and length(questions::text) <= 20000),
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.event_forms is 'Takvim etkinliklerinin kayıt formu ayarları (kontenjan, son tarih, özel sorular).';

create trigger event_forms_set_updated_at
before update on public.event_forms
for each row execute function public.set_updated_at();

-- Kapıdaki gönüllülerin hesapsız açtığı yoklama linkinin kodu
create table public.event_door_tokens (
  event_uid text primary key references public.event_forms (event_uid) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', '') check (token ~ '^[0-9a-f]{32}$'),
  created_at timestamptz not null default now()
);

comment on table public.event_door_tokens is 'Etkinliğe özel yoklama linkinin gizli kodu. Satır yoksa link kapalıdır.';

-- ---------------------------------------------------------------------
-- Kayıtlar
-- ---------------------------------------------------------------------
create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_uid text not null references public.event_forms (event_uid) on delete restrict,
  profile_id uuid references public.profiles (id) on delete cascade,   -- girişsiz kayıtta boş
  source public.registration_source not null default 'form',
  status public.registration_status not null,
  full_name text not null check (char_length(full_name) between 2 and 80),
  email text check (email is null or (char_length(email) <= 254 and email = lower(email) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')),
  department text check (department is null or char_length(department) between 2 and 80),
  class_year text check (class_year is null or char_length(class_year) between 1 and 20),
  phone text check (phone is null or phone ~ '^\+?[0-9 ()-]{7,20}$'),
  answers jsonb not null default '{}' check (jsonb_typeof(answers) = 'object' and length(answers::text) <= 10000),
  queued_at timestamptz not null default now(),                        -- yedek sırası (yeniden kayıtta yenilenir)
  pass_code text not null unique default replace(gen_random_uuid()::text, '-', '') check (pass_code ~ '^[0-9a-f]{32}$'),
  cancel_token text not null unique default replace(gen_random_uuid()::text, '-', '') check (cancel_token ~ '^[0-9a-f]{32}$'),
  checked_in_at timestamptz,
  checked_in_via text check (checked_in_via in ('pass', 'member_card', 'manual', 'walk_in', 'panel')),
  promoted_at timestamptz,                                             -- yedekten kayıtlıya geçtiği an
  confirmation_sent_at timestamptz,
  promotion_sent_at timestamptz,
  reminder_sent_at timestamptz,
  consent_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Formdan gelen kayıtta sabit alanlar ve onay zorunlu; kapıda eklenen kişide yalnızca ad
  constraint event_registrations_form_fields
    check (source = 'walk_in' or (email is not null and department is not null and class_year is not null and consent_at is not null)),
  constraint event_registrations_checked_in check ((checked_in_at is null) = (checked_in_via is null)),
  constraint event_registrations_email_unique unique (event_uid, email)
);

comment on table public.event_registrations is 'Etkinlik kayıtları, yedek liste ve yoklama. Yazma kayıt fonksiyonlarıyla ve sunucudan yapılır.';

create unique index event_registrations_profile_idx on public.event_registrations (event_uid, profile_id) where profile_id is not null;
create index event_registrations_queue_idx on public.event_registrations (event_uid, status, queued_at, id);
create index event_registrations_owner_idx on public.event_registrations (profile_id) where profile_id is not null;

create trigger event_registrations_set_updated_at
before update on public.event_registrations
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Erişim: form ayarlarını herkes okur, birim yönetir. Kaydını kişi kendisi okur,
-- birim tümünü okur, günceller ve siler. Doğrudan ekleme yok.
-- ---------------------------------------------------------------------
alter table public.event_forms enable row level security;
alter table public.event_door_tokens enable row level security;
alter table public.event_registrations enable row level security;

create policy "event_forms: herkes okur"
on public.event_forms for select to anon, authenticated
using (true);

create policy "event_forms: birim ekler"
on public.event_forms for insert to authenticated
with check ((select public.is_staff()));

create policy "event_forms: birim günceller"
on public.event_forms for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "event_forms: birim siler"
on public.event_forms for delete to authenticated
using ((select public.is_staff()));

create policy "event_door_tokens: birim yönetir"
on public.event_door_tokens for all to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "event_registrations: kendi kaydını okur"
on public.event_registrations for select to authenticated
using (profile_id = (select auth.uid()));

create policy "event_registrations: birim okur"
on public.event_registrations for select to authenticated
using ((select public.is_staff()));

create policy "event_registrations: birim günceller"
on public.event_registrations for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "event_registrations: birim siler"
on public.event_registrations for delete to authenticated
using ((select public.is_staff()));

-- ---------------------------------------------------------------------
-- Yedek listeyi ilerlet: boş yer kadar en eski yedeği kayıtlı yapar.
-- Etkinlik başladıktan sonra kimse ilerletilmez (kapıda yedekler elle alınır).
-- Yalnızca tetikleyiciler ve kayıt fonksiyonları çağırır.
-- ---------------------------------------------------------------------
create or replace function public.fill_event_waitlist(p_event_uid text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.event_forms%rowtype;
  taken integer;
begin
  select * into f from public.event_forms where event_uid = p_event_uid for update;
  if not found or f.starts_at <= now() then
    return;
  end if;

  if f.capacity is null then
    update public.event_registrations
    set status = 'registered', promoted_at = now()
    where event_uid = p_event_uid and status = 'waitlisted';
    return;
  end if;

  select count(*) into taken
  from public.event_registrations
  where event_uid = p_event_uid and status = 'registered';

  if taken >= f.capacity then
    return;
  end if;

  update public.event_registrations
  set status = 'registered', promoted_at = now()
  where id in (
    select w.id
    from public.event_registrations w
    where w.event_uid = p_event_uid and w.status = 'waitlisted'
    order by w.queued_at, w.id
    limit f.capacity - taken
  );
end;
$$;

-- Tetikleyiciler security definer: hesap silinince kayıt cascade ile silinir ve bu
-- sırada çağıran rol supabase_auth_admin olur; ilerletme o rolle de çalışmalı.
create or replace function public.event_registration_released()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.fill_event_waitlist(old.event_uid);
  return null;
end;
$$;

create trigger event_registrations_release_on_update
after update of status on public.event_registrations
for each row
when (old.status = 'registered' and new.status is distinct from 'registered')
execute function public.event_registration_released();

create trigger event_registrations_release_on_delete
after delete on public.event_registrations
for each row
when (old.status = 'registered')
execute function public.event_registration_released();

create or replace function public.event_form_capacity_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.fill_event_waitlist(new.event_uid);
  return null;
end;
$$;

create trigger event_forms_capacity_changed
after update of capacity on public.event_forms
for each row
when (new.capacity is distinct from old.capacity)
execute function public.event_form_capacity_changed();

-- ---------------------------------------------------------------------
-- Kayıt: ortak mantık. Form satırı kilitlenir; kontenjan iki kişiye birden verilemez.
-- p_guest: girişsiz kayıt (yalnızca "open" formlarda).
-- ---------------------------------------------------------------------
create or replace function public.event_register_core(
  p_event_uid text,
  p_profile_id uuid,
  p_email text,
  p_full_name text,
  p_department text,
  p_class_year text,
  p_phone text,
  p_answers jsonb,
  p_guest boolean
)
returns table (registration_id uuid, code text, registration_status public.registration_status, already_registered boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.event_forms%rowtype;
  existing public.event_registrations%rowtype;
  v_email text := lower(btrim(p_email));
  v_phone text := nullif(btrim(p_phone), '');
  taken integer;
  next_status public.registration_status;
  saved public.event_registrations%rowtype;
begin
  select * into f from public.event_forms where event_uid = p_event_uid for update;
  if not found or not f.is_open then
    raise exception 'Bu etkinliğin kayıt formu açık değil.' using errcode = 'P0001';
  end if;
  if now() >= coalesce(f.closes_at, f.starts_at) then
    raise exception 'Bu etkinliğin kayıtları kapandı.' using errcode = 'P0001';
  end if;
  if p_guest and f.access <> 'open' then
    raise exception 'Bu etkinliğe kaydolmak için giriş yapmalısın.' using errcode = '42501';
  end if;

  if p_guest then
    select * into existing from public.event_registrations r
    where r.event_uid = p_event_uid and r.email = v_email
    for update;
    if found then
      -- Mevcut kaydın kodu girişsiz akışta asla geri verilmez: e-postayı bilen başkası kartı alamasın
      if existing.profile_id is not null then
        raise exception 'Bu e-posta bir hesaba bağlı. Kaydını görmek için Google ile giriş yap.' using errcode = 'P0001';
      end if;
      if existing.status <> 'cancelled' then
        raise exception 'Bu e-postayla zaten kayıt yapılmış. Giriş kartının bağlantısı e-postanda.' using errcode = 'P0001';
      end if;
    end if;
  else
    select * into existing from public.event_registrations r
    where r.event_uid = p_event_uid and (r.profile_id = p_profile_id or r.email = v_email)
    order by (r.profile_id is not distinct from p_profile_id) desc
    limit 1
    for update;
    if found then
      if existing.profile_id is not null and existing.profile_id <> p_profile_id then
        raise exception 'Bu e-postayla başka bir hesaptan kayıt yapılmış.' using errcode = 'P0001';
      end if;
      if existing.status <> 'cancelled' then
        -- Girişsiz yapılmış kaydı hesaba bağla ve olduğu gibi döndür
        if existing.profile_id is null then
          update public.event_registrations set profile_id = p_profile_id where id = existing.id;
        end if;
        return query select existing.id, existing.pass_code, existing.status, true;
        return;
      end if;
    end if;
  end if;

  select count(*) into taken
  from public.event_registrations r
  where r.event_uid = p_event_uid and r.status = 'registered';

  next_status := case when f.capacity is null or taken < f.capacity then 'registered' else 'waitlisted' end;

  if existing.id is not null then
    -- İptal edilmiş kayıt yeniden açılır: yeni kodlar, sıfırlanmış yoklama ve e-posta durumları
    update public.event_registrations r
    set profile_id = coalesce(p_profile_id, r.profile_id),
        source = 'form',
        status = next_status,
        full_name = p_full_name,
        email = v_email,
        department = p_department,
        class_year = p_class_year,
        phone = v_phone,
        answers = coalesce(p_answers, '{}'),
        queued_at = now(),
        pass_code = replace(gen_random_uuid()::text, '-', ''),
        cancel_token = replace(gen_random_uuid()::text, '-', ''),
        checked_in_at = null,
        checked_in_via = null,
        promoted_at = null,
        confirmation_sent_at = null,
        promotion_sent_at = null,
        reminder_sent_at = null,
        consent_at = now(),
        cancelled_at = null
    where r.id = existing.id
    returning * into saved;
  else
    insert into public.event_registrations
      (event_uid, profile_id, source, status, full_name, email, department, class_year, phone, answers, consent_at)
    values
      (p_event_uid, p_profile_id, 'form', next_status, p_full_name, v_email, p_department, p_class_year, v_phone, coalesce(p_answers, '{}'), now())
    returning * into saved;
  end if;

  return query select saved.id, saved.pass_code, saved.status, false;
end;
$$;

-- Giriş yapan kullanıcı: e-posta istemciden değil hesabından alınır
create or replace function public.register_for_event(
  p_event_uid text,
  p_full_name text,
  p_department text,
  p_class_year text,
  p_phone text,
  p_answers jsonb
)
returns table (registration_id uuid, code text, registration_status public.registration_status, already_registered boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Kaydolmak için giriş yapmalısın.' using errcode = '42501';
  end if;
  select u.email into v_email from auth.users u where u.id = v_uid;
  if v_email is null then
    raise exception 'Hesabının e-posta adresi okunamadı.' using errcode = 'P0001';
  end if;
  return query
  select * from public.event_register_core(p_event_uid, v_uid, v_email, p_full_name, p_department, p_class_year, p_phone, p_answers, false);
end;
$$;

-- Girişsiz kayıt: yalnızca sunucu (gizli anahtar, service_role) çağırır
create or replace function public.register_guest_for_event(
  p_event_uid text,
  p_email text,
  p_full_name text,
  p_department text,
  p_class_year text,
  p_phone text,
  p_answers jsonb
)
returns table (registration_id uuid, code text, registration_status public.registration_status, already_registered boolean)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    raise exception 'Giriş yapmış kullanıcı hesabıyla kaydolmalı.' using errcode = '42501';
  end if;
  return query
  select * from public.event_register_core(p_event_uid, null, p_email, p_full_name, p_department, p_class_year, p_phone, p_answers, true);
end;
$$;

-- Etkinlik kartlarındaki "12/40" için sayılar (kişisel bilgi dönmez)
create or replace function public.event_registration_counts()
returns table (event_uid text, registered integer, waitlisted integer)
language sql
stable
security definer
set search_path = ''
as $$
  select f.event_uid,
         count(r.id) filter (where r.status = 'registered')::integer,
         count(r.id) filter (where r.status = 'waitlisted')::integer
  from public.event_forms f
  left join public.event_registrations r on r.event_uid = f.event_uid
  group by f.event_uid;
$$;

-- ---------------------------------------------------------------------
-- Yetkiler: Supabase yeni fonksiyonlara varsayılan olarak anon dahil herkese
-- EXECUTE verir; her fonksiyon önce herkesten alınır, sonra yalnızca gerekene verilir.
-- ---------------------------------------------------------------------
revoke all on function public.fill_event_waitlist(text) from public, anon, authenticated, service_role;
revoke all on function public.event_registration_released() from public, anon, authenticated, service_role;
revoke all on function public.event_form_capacity_changed() from public, anon, authenticated, service_role;
revoke all on function public.event_register_core(text, uuid, text, text, text, text, text, jsonb, boolean) from public, anon, authenticated, service_role;

revoke all on function public.register_for_event(text, text, text, text, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.register_for_event(text, text, text, text, text, jsonb) to authenticated;

revoke all on function public.register_guest_for_event(text, text, text, text, text, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.register_guest_for_event(text, text, text, text, text, text, jsonb) to service_role;

revoke all on function public.event_registration_counts() from public, anon, authenticated, service_role;
grant execute on function public.event_registration_counts() to anon, authenticated, service_role;
