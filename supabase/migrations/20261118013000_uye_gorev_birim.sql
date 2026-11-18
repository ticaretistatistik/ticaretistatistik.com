-- =====================================================================
-- Üyelik kartına topluluk görevi ve birimi
--
-- Görev ve birim QR ile doğrulanan kartta göründüğü için yalnızca yönetici atar:
-- üye ve editör bu alanları değiştiremez. Birimi olmayan kişi "Üye" olarak görünür.
-- =====================================================================

alter table public.members
  add column unit text check (unit is null or char_length(unit) between 2 and 60),
  add column position_title text not null default 'Üye' check (char_length(position_title) between 2 and 40);

comment on column public.members.unit is 'Topluluktaki birim (Başkanlık ya da birim adı); birimsiz üyede boş.';
comment on column public.members.position_title is 'Topluluktaki görev (ör. Birim Başkanı). Yalnızca yönetici değiştirir.';

create or replace function public.guard_member_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' then
    return new;
  end if;

  -- Görev ve birimi yalnızca yönetici atar
  if public.current_app_role() is distinct from 'admin' then
    if tg_op = 'INSERT' then
      new.unit := null;
      new.position_title := 'Üye';
    else
      new.unit := old.unit;
      new.position_title := old.position_title;
    end if;
  end if;

  if public.is_staff() then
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

-- Dönüş tipi değiştiği için fonksiyon yeniden oluşturulur
drop function public.verify_member_card(text);

create function public.verify_member_card(code text)
returns table (full_name text, photo_url text, member_no integer, valid_until date, is_valid boolean, unit text, position_title text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.full_name, m.photo_url, m.member_no, m.valid_until,
         m.valid_until >= (now() at time zone 'Europe/Istanbul')::date,
         m.unit, m.position_title
  from public.members m
  where m.card_code = code and m.status = 'approved';
$$;

revoke all on function public.verify_member_card(text) from public;
grant execute on function public.verify_member_card(text) to anon, authenticated;
