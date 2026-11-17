-- =====================================================================
-- Duyuru bileti: sitenin sağ altında görünen, etkinliğe davet eden retro bilet
-- Ziyaretçi yalnızca etkin ve görünme aralığındaki biletleri görür; birim yönetir.
-- =====================================================================

create type public.ticket_theme as enum ('krem', 'lacivert', 'mavi');

create table public.site_tickets (
  id uuid primary key default gen_random_uuid(),
  kicker text not null default 'Davetlisin' check (char_length(kicker) between 1 and 24),   -- üstteki küçük etiket
  title text not null check (char_length(title) between 2 and 80),
  event_at timestamptz,                                                                     -- biletin üzerindeki tarih/saat
  location text check (char_length(location) <= 60),
  cta_label text not null default 'Yerini ayırt' check (char_length(cta_label) between 1 and 24),
  -- https:// ya da site içi yol (// ile başlayan başka siteye yönlendirme engellenir)
  url text not null check (url ~ '^(https://[^[:space:]]+|/(?!/)[^[:space:]]*)$'),
  theme public.ticket_theme not null default 'krem',
  show_from timestamptz,
  show_until timestamptz,
  active boolean not null default true,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint site_tickets_window check (show_from is null or show_until is null or show_until > show_from)
);

comment on table public.site_tickets is 'Sağ altta görünen duyuru biletleri. Herkes yalnızca etkin ve görünme aralığındakileri görür.';

create index site_tickets_active_idx on public.site_tickets (active, show_from, show_until);

create trigger site_tickets_set_updated_at
before update on public.site_tickets
for each row execute function public.set_updated_at();

alter table public.site_tickets enable row level security;

create policy "site_tickets: görünür olanları herkes okur"
on public.site_tickets for select to anon, authenticated
using (
  active
  and (show_from is null or show_from <= now())
  and (show_until is null or show_until > now())
);

create policy "site_tickets: birim tümünü okur"
on public.site_tickets for select to authenticated
using ((select public.is_staff()));

create policy "site_tickets: birim ekler"
on public.site_tickets for insert to authenticated
with check ((select public.is_staff()));

create policy "site_tickets: birim günceller"
on public.site_tickets for update to authenticated
using ((select public.is_staff()))
with check ((select public.is_staff()));

create policy "site_tickets: birim siler"
on public.site_tickets for delete to authenticated
using ((select public.is_staff()));
