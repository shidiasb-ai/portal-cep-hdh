-- Publicação controlada de pesquisadores e projetos com minimização de dados.
alter table public.cep_researchers
 add column if not exists public_profile boolean not null default false,
 add column if not exists public_bio text,
 add column if not exists orcid text;

drop policy if exists cep_researchers_public_profile_read on public.cep_researchers;
create policy cep_researchers_public_profile_read on public.cep_researchers
 for select to anon, authenticated using (public_profile = true);

grant select (id, full_name, researcher_type, institution, course_education, public_bio, orcid, hdh_sector)
 on public.cep_researchers to anon;

create or replace view public.cep_public_researchers
with (security_invoker = true)
as select id, full_name, researcher_type, institution, course_education, public_bio, orcid, hdh_sector
from public.cep_researchers
where public_profile = true;

grant select on public.cep_public_researchers to anon, authenticated;

-- A tabela completa de projetos permanece restrita. A visão pública expõe somente campos de divulgação.
revoke select on public.cep_research_projects from anon;
grant select (id, protocol, title, summary, thematic_area, research_type, sectors,
 proposing_institution, research_line_id, execution_status, created_at, visibility)
 on public.cep_research_projects to anon;

create or replace view public.cep_public_research_projects
with (security_invoker = true)
as select id, protocol, title, summary, thematic_area, research_type, sectors,
 proposing_institution, research_line_id, execution_status, created_at
from public.cep_research_projects
where visibility = 'public_summary'
 and execution_status in ('approved','running','completed');

grant select on public.cep_public_research_projects to anon, authenticated;

-- Coluna consultada pela policy RLS da view.
grant select (public_profile) on public.cep_researchers to anon;
