-- =====================================================================
-- İstatistik sözlüğü: terimler ve terim önerileri
--
-- Öneriler girişsiz bir formdan gelir. Robot doğrulaması (Cloudflare
-- Turnstile) sunucuda yapıldıktan sonra öneri gizli anahtarla kaydedilir;
-- bu yüzden glossary_suggestions tablosuna anon/authenticated için hiçbir
-- yazma kuralı yoktur (doğrudan API çağrısıyla doğrulama atlanamaz).
-- Önerileri yalnızca birim (yönetici, editör) görür ve onaylar.
-- =====================================================================

create type public.glossary_status as enum ('draft', 'published');
create type public.suggestion_status as enum ('pending', 'accepted', 'rejected');

create table public.glossary_terms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  term text not null check (char_length(term) between 1 and 80),
  en text check (char_length(en) <= 80),
  definition text not null check (char_length(definition) between 10 and 2000),
  example text not null default '' check (char_length(example) <= 2000),
  related text[] not null default '{}' check (cardinality(related) <= 12),       -- ilgili terim adları
  contributors text[] not null default '{}' check (cardinality(contributors) <= 30), -- sitede gösterilen katkıda bulunan adları
  status public.glossary_status not null default 'published',
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.glossary_terms is 'Sözlük terimleri. Herkes yalnızca published olanları görür.';

create index glossary_terms_status_idx on public.glossary_terms (status, term);

create trigger glossary_terms_set_updated_at
before update on public.glossary_terms
for each row execute function public.set_updated_at();

alter table public.glossary_terms enable row level security;

create policy "glossary_terms: yayındakileri herkes okur"
on public.glossary_terms for select to anon, authenticated
using (status = 'published');

create policy "glossary_terms: birim tümünü okur"
on public.glossary_terms for select to authenticated
using ((select public.is_staff()));

create policy "glossary_terms: birim ekler"
on public.glossary_terms for insert to authenticated
with check ((select public.is_staff()));

create policy "glossary_terms: birim günceller"
on public.glossary_terms for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "glossary_terms: birim siler"
on public.glossary_terms for delete to authenticated
using ((select public.is_staff()));

-- ---------------------------------------------------------------------
-- Öneriler (yeni terim ya da mevcut terim için düzeltme)
-- ---------------------------------------------------------------------
create table public.glossary_suggestions (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'new' check (kind in ('new', 'edit')),
  term_id uuid references public.glossary_terms (id) on delete set null,   -- düzeltme önerisinde hedef terim
  term text not null check (char_length(term) between 1 and 80),
  en text check (char_length(en) <= 80),
  definition text not null check (char_length(definition) between 10 and 2000),
  example text not null default '' check (char_length(example) <= 2000),
  related text[] not null default '{}' check (cardinality(related) <= 12),
  note text not null default '' check (char_length(note) <= 1000),          -- önerenin açıklaması
  contributor_name text check (char_length(contributor_name) <= 80),
  contributor_email text check (contributor_email is null or contributor_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  show_name boolean not null default false,                                  -- adı katkıda bulunan olarak gösterilsin mi
  status public.suggestion_status not null default 'pending',
  review_note text check (char_length(review_note) <= 500),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.glossary_suggestions is 'Sözlük önerileri. Yalnızca sunucu (robot doğrulamasından sonra) ekler; yalnızca birim okur ve değerlendirir.';

create index glossary_suggestions_status_idx on public.glossary_suggestions (status, created_at desc);

alter table public.glossary_suggestions enable row level security;

create policy "glossary_suggestions: birim okur"
on public.glossary_suggestions for select to authenticated
using ((select public.is_staff()));

create policy "glossary_suggestions: birim günceller"
on public.glossary_suggestions for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "glossary_suggestions: birim siler"
on public.glossary_suggestions for delete to authenticated
using ((select public.is_staff()));

-- Birim: öneriyi (gerekirse düzenleyerek) terime dönüştürür ya da mevcut terimi günceller.
-- p_term: {slug, term, en, definition, example, related[]}; öneren adını göstermeyi kabul
-- ettiyse katkıda bulunanlara eklenir. Döndürür: terimin id'si.
create or replace function public.accept_glossary_suggestion(p_suggestion_id uuid, p_term jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.glossary_suggestions%rowtype;
  target uuid;
  related_list text[];
  credit text;
begin
  if not public.is_staff() then
    raise exception 'Önerileri yalnızca birim onaylayabilir.' using errcode = '42501';
  end if;

  select * into s from public.glossary_suggestions where id = p_suggestion_id for update;
  if not found then raise exception 'Öneri bulunamadı.' using errcode = 'P0002'; end if;
  if s.status <> 'pending' then raise exception 'Bu öneri zaten değerlendirildi.' using errcode = 'P0001'; end if;

  select coalesce(array_agg(btrim(value)) filter (where btrim(value) <> ''), '{}')
  into related_list
  from jsonb_array_elements_text(coalesce(p_term -> 'related', '[]'::jsonb));

  credit := case when s.show_name then nullif(btrim(s.contributor_name), '') end;

  if s.kind = 'edit' and s.term_id is not null then
    update public.glossary_terms
    set term = p_term ->> 'term',
        en = nullif(btrim(p_term ->> 'en'), ''),
        definition = p_term ->> 'definition',
        example = coalesce(p_term ->> 'example', ''),
        related = related_list,
        contributors = case when credit is null or credit = any (contributors) then contributors else array_append(contributors, credit) end
    where id = s.term_id
    returning id into target;
    if target is null then raise exception 'Düzeltilecek terim bulunamadı.' using errcode = 'P0002'; end if;
  else
    insert into public.glossary_terms (slug, term, en, definition, example, related, contributors, status)
    values (
      p_term ->> 'slug',
      p_term ->> 'term',
      nullif(btrim(p_term ->> 'en'), ''),
      p_term ->> 'definition',
      coalesce(p_term ->> 'example', ''),
      related_list,
      case when credit is null then '{}' else array[credit] end,
      'published'
    )
    returning id into target;
  end if;

  update public.glossary_suggestions
  set status = 'accepted', reviewed_by = (select auth.uid()), reviewed_at = now(), term_id = target
  where id = p_suggestion_id;

  return target;
end;
$$;

revoke all on function public.accept_glossary_suggestion(uuid, jsonb) from public, anon;
grant execute on function public.accept_glossary_suggestion(uuid, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- Başlangıç terimleri (önceki sözlükten)
-- ---------------------------------------------------------------------
insert into public.glossary_terms (slug, term, en, definition, example, related, contributors) values
  ('ortalama', 'Ortalama', 'Mean',
   'Tüm değerlerin toplamının gözlem sayısına bölünmesi. Merkezî eğilimin en bilinen ölçüsü; ancak aykırı değerlere duyarlıdır.',
   '{4, 6, 8, 10, 12} setinin ortalaması (4+6+8+10+12)/5 = 8''dir.',
   '{}', array['Yiğit Efe Avcı']),
  ('regresyon', 'Regresyon', 'Regression',
   'Bir bağımlı değişkenin bir veya daha fazla bağımsız değişkenle ilişkisini modelleyen istatistiksel yöntem. Doğrusal regresyon en basit biçimidir.',
   'Ev fiyatının metrekareye göre modellenmesi: Fiyat = β₀ + β₁ × Metrekare + ε.',
   '{}', array['Yiğit Efe Avcı']),
  ('standart-sapma', 'Standart sapma', 'Standard deviation',
   'Verinin ortalama etrafında ne kadar yayıldığını gösteren ölçü. Varyansın kareköküdür, orijinal veriyle aynı birimdedir.',
   'İki sınıfın ortalama puanı 70 olsun. Birincide standart sapma 5, ikincide 15 ise birinci sınıftaki puanlar ortalamaya çok daha yakındır.',
   '{}', array['Yiğit Efe Avcı']),
  ('veri', 'Veri', 'Data',
   'Araştırma veya gözlem sonucunda elde edilen bilgilere veri denir.',
   E'Bir iş yerinde mağaza müdürü çalışanların bir günde yaptığı satış miktarlarını kaydeder.\nAyşe 25 satış\nAli 30 satış\nHale 42 satış\n25, 30 ve 42 veri örneğidir.',
   array['Nicel veri', 'Nitel veri'], array['Ezgi Hale Öztürk'])
on conflict (slug) do nothing;
