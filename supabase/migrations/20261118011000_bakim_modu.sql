-- =====================================================================
-- Bakım modu: açıkken ziyaretçiler sitenin yerine bakım sayfasını görür.
-- Tabloda tek satır bulunur; herkes okur (middleware ziyaretçi olarak okur),
-- yalnızca yönetici günceller. Satır eklenemez ve silinemez.
-- =====================================================================

create table public.site_maintenance (
  id boolean primary key default true check (id),   -- tek satır kuralı
  enabled boolean not null default false,
  title text not null default 'Kısa bir bakımdayız' check (char_length(title) between 2 and 80),
  message text not null default 'Sitemizi daha iyi hale getirmek için kısa bir çalışma yapıyoruz. En kısa sürede yeniden yayında olacağız, anlayışınız için teşekkür ederiz.'
    check (char_length(message) between 2 and 600),
  updated_at timestamptz not null default now()
);

comment on table public.site_maintenance is 'Bakım modu ayarı (tek satır). Açıkken ziyaretçilere 503 ile bakım sayfası gösterilir.';

insert into public.site_maintenance (id) values (true);

create trigger site_maintenance_set_updated_at
before update on public.site_maintenance
for each row execute function public.set_updated_at();

alter table public.site_maintenance enable row level security;

create policy "site_maintenance: herkes okur"
on public.site_maintenance for select to anon, authenticated
using (true);

create policy "site_maintenance: yönetici günceller"
on public.site_maintenance for update to authenticated
using ((select public.current_app_role()) = 'admin')
with check ((select public.current_app_role()) = 'admin');
