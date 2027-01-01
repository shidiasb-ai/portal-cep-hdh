alter table public.cep_research_projects add column if not exists public_disclosure_document_path text;
alter table public.cep_research_projects drop constraint if exists cep_research_projects_public_disclosure_required;
alter table public.cep_research_projects add constraint cep_research_projects_public_disclosure_required
 check (visibility <> 'public_summary' or public_disclosure_document_path is not null);
