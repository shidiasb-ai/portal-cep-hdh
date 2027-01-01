-- Hardening do Data API e leitura operacional do cadastro de pesquisadores.
-- As tabelas permanecem protegidas por RLS; anon recebe apenas leitura das áreas públicas.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname='public' and tablename like 'cep_%'
  loop
    execute format('revoke all on table public.%I from anon', t.tablename);
  end loop;
end $$;

grant select on public.cep_faq, public.cep_opportunities, public.cep_productions,
 public.cep_research_lines, public.cep_research_projects, public.cep_resources,
 public.cep_trainings, public.cep_public_content to anon;
grant insert on public.cep_submissions, public.cep_messages to anon;

grant select, insert, update, delete on public.cep_researchers to authenticated;
drop policy if exists cep_researchers_staff_read on public.cep_researchers;
create policy cep_researchers_staff_read on public.cep_researchers
 for select to authenticated using (public.cep_is_staff());

-- O log só pode ser escrito pelo gatilho; a função não é uma API RPC.
revoke execute on function public.cep_log_row_change() from public, anon, authenticated;

-- Remove search_path mutável das funções auxiliares de autorização.
create or replace function public.cep_current_role()
returns text language sql stable
set search_path = ''
as $$ select coalesce(auth.jwt()->'app_metadata'->>'cep_role','') $$;

create or replace function public.cep_is_staff()
returns boolean language sql stable
set search_path = ''
as $$ select public.cep_current_role() in ('admin','coordination','secretary','member','rapporteur','manager') $$;
