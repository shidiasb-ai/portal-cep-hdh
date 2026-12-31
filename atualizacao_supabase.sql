create table if not exists public.cep_messages(
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 name text not null check (length(name)<=200), email text not null check (length(email)<=200),
 message text not null check (length(message)<=5000), status text not null default 'Nova');
alter table public.cep_messages enable row level security;
grant insert on public.cep_messages to anon, authenticated;
grant select, update on public.cep_messages to authenticated;
drop policy if exists cep_msg_insert on public.cep_messages;
create policy cep_msg_insert on public.cep_messages for insert to anon, authenticated with check (status='Nova');
drop policy if exists cep_msg_read on public.cep_messages;
create policy cep_msg_read on public.cep_messages for select to authenticated using ((auth.jwt()->'app_metadata'->>'cep_role')='admin');
drop policy if exists cep_msg_update on public.cep_messages;
create policy cep_msg_update on public.cep_messages for update to authenticated using ((auth.jwt()->'app_metadata'->>'cep_role')='admin');
grant delete on public.cep_researcher_projects to authenticated;
drop policy if exists cep_link_delete on public.cep_researcher_projects;
create policy cep_link_delete on public.cep_researcher_projects for delete to authenticated using ((auth.jwt()->'app_metadata'->>'cep_role')='admin');
create or replace function public.cep_public_content() returns table(key text, value jsonb)
language sql security definer set search_path = '' as $$
 select s.key::text, to_jsonb(s.value) from public.cep_app_state s
 where s.key in ('hdh_portal_events_v1','hdh_portal_production_v2') $$;
grant execute on function public.cep_public_content() to anon, authenticated;
