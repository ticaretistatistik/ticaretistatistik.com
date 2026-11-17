-- Öğrencinin eşleştiği (ya da eşleştirildiği) mentörlerin herkese açık bilgileri.
-- Mentör listede görünmemeyi seçmiş olsa bile kendi öğrencisi onu görebilmeli;
-- mentors tablosunu doğrudan açmak başvuru notunu da açacağı için fonksiyonla verilir.
create or replace function public.my_assigned_mentors()
returns table (
  profile_id uuid, full_name text, job_title text, company text, sector text,
  bio text, linkedin_url text, photo_url text, meeting public.meeting_pref
)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct m.profile_id, m.full_name, m.job_title, m.company, m.sector,
         m.bio, m.linkedin_url, m.photo_url, m.meeting
  from public.mentorship_requests r
  join public.mentors m on m.profile_id = r.mentor_id
  where r.student_id = (select auth.uid())
    and r.status in ('matched', 'active', 'completed');
$$;

revoke all on function public.my_assigned_mentors() from public, anon;
grant execute on function public.my_assigned_mentors() to authenticated;
