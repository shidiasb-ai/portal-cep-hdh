-- Remove public SELECT on sensitive base tables. Public data is exposed only through narrow views.
drop policy if exists cep_researchers_public_profile_read on public.cep_researchers;
drop policy if exists cep_projects_public_summary on public.cep_research_projects;
drop policy if exists cep_committee_members_public_read on public.cep_committee_members;
drop policy if exists cep_productions_public_read on public.cep_productions;
drop policy if exists cep_resources_public_read on public.cep_resources;
drop policy if exists cep_research_lines_public_read on public.cep_research_lines;

revoke all on public.cep_researchers from anon;
revoke select (id,full_name,researcher_type,institution,course_education,public_bio,orcid,hdh_sector,public_profile)
 on public.cep_researchers from anon;
revoke all on public.cep_research_projects from anon;
revoke select (id,protocol,title,summary,thematic_area,research_type,sectors,proposing_institution,research_line_id,execution_status,created_at,visibility)
 on public.cep_research_projects from anon;
revoke all on public.cep_committee_members from anon;
revoke select (id,full_name,role,term_start,term_end,status) on public.cep_committee_members from anon;
revoke all on public.cep_productions from anon;
revoke all on public.cep_resources from anon;
revoke all on public.cep_research_lines from anon;

create or replace view public.cep_public_researchers
with (security_invoker=false, security_barrier=true)
as select id,full_name,researcher_type,institution,course_education,public_bio,orcid,hdh_sector
from public.cep_researchers where public_profile=true;
grant select on public.cep_public_researchers to anon,authenticated;

create or replace view public.cep_public_research_projects
with (security_invoker=false, security_barrier=true)
as select id,protocol,title,summary,thematic_area,research_type,sectors,proposing_institution,research_line_id,execution_status,created_at
from public.cep_research_projects
where visibility='public_summary' and execution_status in ('approved','running','completed');
grant select on public.cep_public_research_projects to anon,authenticated;

create or replace view public.cep_public_committee_members
with (security_invoker=false, security_barrier=true)
as select id,full_name,role,term_start,term_end
from public.cep_committee_members where status='active';
grant select on public.cep_public_committee_members to anon,authenticated;

create or replace view public.cep_public_productions
with (security_invoker=false, security_barrier=true)
as select title,production_type,authors,sector,institution,journal_or_event,doi,issn,isbn,publication_date,public_url,featured
from public.cep_productions where status='published';
grant select on public.cep_public_productions to anon,authenticated;

create or replace view public.cep_public_resources
with (security_invoker=false, security_barrier=true)
as select title,description,resource_type,public_url
from public.cep_resources where published=true;
grant select on public.cep_public_resources to anon,authenticated;

create or replace view public.cep_public_research_lines
with (security_invoker=false, security_barrier=true)
as select name,description,rationale,objectives,related_topics,sectors
from public.cep_research_lines where status='active';
grant select on public.cep_public_research_lines to anon,authenticated;
