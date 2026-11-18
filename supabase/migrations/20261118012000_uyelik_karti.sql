-- =====================================================================
-- Dijital üyelik kartı
--
-- Google ile giren kullanıcı üyelik için başvurur; birim onaylayınca üye numarası
-- ve akademik yıl sonuna kadar geçerli kart oluşur. QR kod rastgele card_code taşır;
-- herkes verify_member_card() ile yalnızca ad, fotoğraf, üye no ve geçerliliği görür.
-- =====================================================================

create type public.member_status as enum ('pending', 'approved', 'rejected', 'inactive');

create sequence public.member_number_seq;
revoke all on sequence public.member_number_seq from public, anon, authenticated;

create table public.members (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  status public.member_status not null default 'pending',
  full_name text not null check (char_length(full_name) between 2 and 80),
  department text not null check (char_length(department) between 2 and 80),
  class_year text not null check (char_length(class_year) between 1 and 20),
  photo_url text check (photo_url is null or photo_url ~* '^https://[^[:space:]]+$'),
  member_no integer unique,                                                       -- ilk onayda atanır, değişmez
  card_code text not null unique default replace(gen_random_uuid()::text, '-', '')
    check (card_code ~ '^[0-9a-f]{32}$'),                                         -- QR'daki tahmin edilemez kod
  valid_until date,                                                               -- onayda akademik yıl sonuna ayarlanır
  review_note text check (char_length(review_note) <= 500),
  consent_at timestamptz not null default now(),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint members_approved_has_card check (status <> 'approved' or (member_no is not null and valid_until is not null))
);

comment on table public.members is 'Topluluk üyeleri ve dijital kartları. Kart doğrulaması verify_member_card() ile yapılır.';

create index members_status_idx on public.members (status);

-- Akademik yıl sonu: ağustostan itibaren yapılan onaylar bir sonraki yılın 31 Ağustos'una kadar geçerlidir
create or replace function public.member_term_end()
returns date
language sql
stable
set search_path = ''
as $$
  select make_date(extract(year from today)::int + (extract(month from today) >= 8)::int, 8, 31)
  from (select (now() at time zone 'Europe/Istanbul')::date as today) as current_day;
$$;

-- Üye, onay alanlarını ve geçerli kartının bilgilerini değiştiremez.
-- Reddedilen ya da süresi dolan kayıt düzenlenirse yeniden onaya düşer.
create or replace function public.guard_member_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' or public.is_staff() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.member_no := null;
    new.valid_until := null;
    new.review_note := null;
    new.reviewed_at := null;
    new.card_code := replace(gen_random_uuid()::text, '-', '');
    new.consent_at := now();
    return new;
  end if;

  if old.status = 'inactive' or (old.status = 'approved' and old.valid_until >= (now() at time zone 'Europe/Istanbul')::date) then
    return old;
  end if;

  new.profile_id := old.profile_id;
  new.status := 'pending';
  new.member_no := old.member_no;
  new.card_code := old.card_code;
  new.valid_until := old.valid_until;
  new.review_note := null;
  new.reviewed_at := old.reviewed_at;
  new.consent_at := old.consent_at;
  return new;
end;
$$;

-- Onayda üye numarası ve geçerlilik atanır (sıra sayacına yalnızca bu fonksiyon erişir)
create or replace function public.assign_member_card()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved'
     and (old.status <> 'approved' or old.valid_until < (now() at time zone 'Europe/Istanbul')::date) then
    new.member_no := coalesce(old.member_no, nextval('public.member_number_seq')::integer);
    new.valid_until := public.member_term_end();
  end if;
  return new;
end;
$$;

-- Tetikleyiciler ad sırasıyla çalışır: önce koruma, sonra kart ataması
create trigger members_1_guard
before insert or update on public.members
for each row execute function public.guard_member_row();

create trigger members_2_assign_card
before update on public.members
for each row execute function public.assign_member_card();

create trigger members_set_updated_at
before update on public.members
for each row execute function public.set_updated_at();

alter table public.members enable row level security;

create policy "members: kendi kaydını okur"
on public.members for select to authenticated
using (profile_id = (select auth.uid()));

create policy "members: birim tümünü okur"
on public.members for select to authenticated
using ((select public.is_staff()));

create policy "members: kendisi için başvurur"
on public.members for insert to authenticated
with check (profile_id = (select auth.uid()));

create policy "members: kendi kaydını günceller"
on public.members for update to authenticated
using (profile_id = (select auth.uid()))
with check (profile_id = (select auth.uid()));

create policy "members: birim günceller"
on public.members for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

-- Üye kaydını istediği an silebilir
create policy "members: kendi kaydını siler"
on public.members for delete to authenticated
using (profile_id = (select auth.uid()));

create policy "members: admin siler"
on public.members for delete to authenticated
using ((select public.current_app_role()) = 'admin');

-- QR doğrulaması: yalnızca onaylı kartlar döner; e-posta, bölüm ve sınıf hiç dönmez
create or replace function public.verify_member_card(code text)
returns table (full_name text, photo_url text, member_no integer, valid_until date, is_valid boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select m.full_name, m.photo_url, m.member_no, m.valid_until,
         m.valid_until >= (now() at time zone 'Europe/Istanbul')::date
  from public.members m
  where m.card_code = code and m.status = 'approved';
$$;

revoke all on function public.verify_member_card(text) from public;
grant execute on function public.verify_member_card(text) to anon, authenticated;
