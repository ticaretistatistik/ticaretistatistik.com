-- Google ile giriş: profil adı ve fotoğrafı Google hesabından doldurulur.

-- Yeni kullanıcı: Google 'picture' alanını da avatar olarak kabul et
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
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  );
  return new;
end;
$$;

-- Mevcut kullanıcı (ör. önce e-posta bağlantısıyla girip sonra Google kullanan):
-- profildeki boş ad/fotoğraf alanlarını doldur, elle girilmiş değerlere dokunma.
create or replace function public.sync_profile_from_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles as p
  set
    full_name = coalesce(p.full_name, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    avatar_url = coalesce(p.avatar_url, new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  where p.id = new.id
    and (p.full_name is null or p.avatar_url is null);
  return new;
end;
$$;

create trigger on_auth_user_metadata_updated
after update of raw_user_meta_data on auth.users
for each row
when (old.raw_user_meta_data is distinct from new.raw_user_meta_data)
execute function public.sync_profile_from_auth();
