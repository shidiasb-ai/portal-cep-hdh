drop policy if exists cep_committee_members_public_read on public.cep_committee_members;
create policy cep_committee_members_public_read on public.cep_committee_members
 for select to anon, authenticated using (status='active');
grant select (id,full_name,role,term_start,term_end,status)
 on public.cep_committee_members to anon;
create or replace view public.cep_public_committee_members
with (security_invoker = true)
as select id,full_name,role,term_start,term_end
from public.cep_committee_members where status='active';
grant select on public.cep_public_committee_members to anon,authenticated;
