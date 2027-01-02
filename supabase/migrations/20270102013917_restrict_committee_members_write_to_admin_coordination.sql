drop policy if exists cep_committee_members_staff_all on public.cep_committee_members;

create policy cep_committee_members_staff_read
on public.cep_committee_members
for select
to authenticated
using (public.cep_is_staff());

create policy cep_committee_members_management
on public.cep_committee_members
for all
to authenticated
using (public.cep_current_role() in ('admin', 'coordination'))
with check (public.cep_current_role() in ('admin', 'coordination'));
