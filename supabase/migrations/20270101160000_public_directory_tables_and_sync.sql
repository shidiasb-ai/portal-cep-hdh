-- Public directory tables contain only fields explicitly approved for disclosure.
drop view if exists public.cep_public_researchers;
drop view if exists public.cep_public_research_projects;
drop view if exists public.cep_public_committee_members;
drop view if exists public.cep_public_productions;
drop view if exists public.cep_public_resources;
drop view if exists public.cep_public_research_lines;

create table public.cep_public_researchers (
 id uuid primary key, full_name text not null, researcher_type text, institution text,
 course_education text, public_bio text, orcid text, hdh_sector text
);
create table public.cep_public_research_projects (
 id uuid primary key, protocol text, title text not null, summary text, thematic_area text,
 research_type text, sectors text[], proposing_institution text, research_line_id uuid,
 execution_status text, created_at timestamptz
);
create table public.cep_public_committee_members (
 id uuid primary key, full_name text not null, role text, term_start date, term_end date
);
create table public.cep_public_productions (
 id uuid primary key, title text not null, production_type text, authors jsonb, sector text,
 institution text, journal_or_event text, doi text, issn text, isbn text,
 publication_date date, public_url text, featured boolean
);
create table public.cep_public_resources (
 id uuid primary key, title text not null, description text, resource_type text, public_url text
);
create table public.cep_public_research_lines (
 id uuid primary key, name text not null, description text, rationale text, objectives text,
 related_topics text[], sectors text[]
);

do $$
declare t text;
begin
 foreach t in array array['cep_public_researchers','cep_public_research_projects','cep_public_committee_members','cep_public_productions','cep_public_resources','cep_public_research_lines']
 loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant select on public.%I to anon, authenticated',t);
  execute format('create policy %I on public.%I for select to anon, authenticated using (true)',t||'_public_read',t);
 end loop;
end $$;

create or replace function public.cep_sync_public_researcher()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='DELETE' then delete from public.cep_public_researchers where id=old.id; return old; end if;
 if new.public_profile=true and new.public_consent_document_path is not null then
  insert into public.cep_public_researchers(id,full_name,researcher_type,institution,course_education,public_bio,orcid,hdh_sector)
  values(new.id,new.full_name,new.researcher_type,new.institution,new.course_education,new.public_bio,new.orcid,new.hdh_sector)
  on conflict(id) do update set full_name=excluded.full_name,researcher_type=excluded.researcher_type,
   institution=excluded.institution,course_education=excluded.course_education,public_bio=excluded.public_bio,
   orcid=excluded.orcid,hdh_sector=excluded.hdh_sector;
 else delete from public.cep_public_researchers where id=new.id;
 end if;
 return new;
end $$;

create or replace function public.cep_sync_public_project()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='DELETE' then delete from public.cep_public_research_projects where id=old.id; return old; end if;
 if new.visibility='public_summary' and new.public_disclosure_document_path is not null
    and new.execution_status in ('approved','running','completed') then
  insert into public.cep_public_research_projects(id,protocol,title,summary,thematic_area,research_type,sectors,proposing_institution,research_line_id,execution_status,created_at)
  values(new.id,new.protocol,new.title,new.summary,new.thematic_area,new.research_type,new.sectors,new.proposing_institution,new.research_line_id,new.execution_status,new.created_at)
  on conflict(id) do update set protocol=excluded.protocol,title=excluded.title,summary=excluded.summary,
   thematic_area=excluded.thematic_area,research_type=excluded.research_type,sectors=excluded.sectors,
   proposing_institution=excluded.proposing_institution,research_line_id=excluded.research_line_id,
   execution_status=excluded.execution_status,created_at=excluded.created_at;
 else delete from public.cep_public_research_projects where id=new.id;
 end if;
 return new;
end $$;

create or replace function public.cep_sync_public_committee_member()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='DELETE' then delete from public.cep_public_committee_members where id=old.id; return old; end if;
 if new.status='active' then
  insert into public.cep_public_committee_members(id,full_name,role,term_start,term_end)
  values(new.id,new.full_name,new.role,new.term_start,new.term_end)
  on conflict(id) do update set full_name=excluded.full_name,role=excluded.role,term_start=excluded.term_start,term_end=excluded.term_end;
 else delete from public.cep_public_committee_members where id=new.id;
 end if;
 return new;
end $$;

create or replace function public.cep_sync_public_production()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='DELETE' then delete from public.cep_public_productions where id=old.id; return old; end if;
 if new.status='published' then
  insert into public.cep_public_productions(id,title,production_type,authors,sector,institution,journal_or_event,doi,issn,isbn,publication_date,public_url,featured)
  values(new.id,new.title,new.production_type,new.authors,new.sector,new.institution,new.journal_or_event,new.doi,new.issn,new.isbn,new.publication_date,new.public_url,new.featured)
  on conflict(id) do update set title=excluded.title,production_type=excluded.production_type,authors=excluded.authors,
   sector=excluded.sector,institution=excluded.institution,journal_or_event=excluded.journal_or_event,
   doi=excluded.doi,issn=excluded.issn,isbn=excluded.isbn,publication_date=excluded.publication_date,
   public_url=excluded.public_url,featured=excluded.featured;
 else delete from public.cep_public_productions where id=new.id;
 end if;
 return new;
end $$;

create or replace function public.cep_sync_public_resource()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='DELETE' then delete from public.cep_public_resources where id=old.id; return old; end if;
 if new.published=true then
  insert into public.cep_public_resources(id,title,description,resource_type,public_url)
  values(new.id,new.title,new.description,new.resource_type,new.public_url)
  on conflict(id) do update set title=excluded.title,description=excluded.description,resource_type=excluded.resource_type,public_url=excluded.public_url;
 else delete from public.cep_public_resources where id=new.id;
 end if;
 return new;
end $$;

create or replace function public.cep_sync_public_research_line()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if tg_op='DELETE' then delete from public.cep_public_research_lines where id=old.id; return old; end if;
 if new.status='active' then
  insert into public.cep_public_research_lines(id,name,description,rationale,objectives,related_topics,sectors)
  values(new.id,new.name,new.description,new.rationale,new.objectives,new.related_topics,new.sectors)
  on conflict(id) do update set name=excluded.name,description=excluded.description,rationale=excluded.rationale,
   objectives=excluded.objectives,related_topics=excluded.related_topics,sectors=excluded.sectors;
 else delete from public.cep_public_research_lines where id=new.id;
 end if;
 return new;
end $$;

revoke execute on function public.cep_sync_public_researcher() from public,anon,authenticated;
revoke execute on function public.cep_sync_public_project() from public,anon,authenticated;
revoke execute on function public.cep_sync_public_committee_member() from public,anon,authenticated;
revoke execute on function public.cep_sync_public_production() from public,anon,authenticated;
revoke execute on function public.cep_sync_public_resource() from public,anon,authenticated;
revoke execute on function public.cep_sync_public_research_line() from public,anon,authenticated;

drop trigger if exists cep_sync_public_researcher on public.cep_researchers;
create trigger cep_sync_public_researcher after insert or update or delete on public.cep_researchers for each row execute function public.cep_sync_public_researcher();
drop trigger if exists cep_sync_public_project on public.cep_research_projects;
create trigger cep_sync_public_project after insert or update or delete on public.cep_research_projects for each row execute function public.cep_sync_public_project();
drop trigger if exists cep_sync_public_committee_member on public.cep_committee_members;
create trigger cep_sync_public_committee_member after insert or update or delete on public.cep_committee_members for each row execute function public.cep_sync_public_committee_member();
drop trigger if exists cep_sync_public_production on public.cep_productions;
create trigger cep_sync_public_production after insert or update or delete on public.cep_productions for each row execute function public.cep_sync_public_production();
drop trigger if exists cep_sync_public_resource on public.cep_resources;
create trigger cep_sync_public_resource after insert or update or delete on public.cep_resources for each row execute function public.cep_sync_public_resource();
drop trigger if exists cep_sync_public_research_line on public.cep_research_lines;
create trigger cep_sync_public_research_line after insert or update or delete on public.cep_research_lines for each row execute function public.cep_sync_public_research_line();

insert into public.cep_public_researchers select id,full_name,researcher_type,institution,course_education,public_bio,orcid,hdh_sector from public.cep_researchers where public_profile=true and public_consent_document_path is not null on conflict(id) do update set full_name=excluded.full_name,researcher_type=excluded.researcher_type,institution=excluded.institution,course_education=excluded.course_education,public_bio=excluded.public_bio,orcid=excluded.orcid,hdh_sector=excluded.hdh_sector;
insert into public.cep_public_research_projects select id,protocol,title,summary,thematic_area,research_type,sectors,proposing_institution,research_line_id,execution_status,created_at from public.cep_research_projects where visibility='public_summary' and public_disclosure_document_path is not null and execution_status in ('approved','running','completed') on conflict(id) do nothing;
insert into public.cep_public_committee_members select id,full_name,role,term_start,term_end from public.cep_committee_members where status='active' on conflict(id) do nothing;
insert into public.cep_public_productions select id,title,production_type,authors,sector,institution,journal_or_event,doi,issn,isbn,publication_date,public_url,featured from public.cep_productions where status='published' on conflict(id) do nothing;
insert into public.cep_public_resources select id,title,description,resource_type,public_url from public.cep_resources where published=true on conflict(id) do nothing;
insert into public.cep_public_research_lines select id,name,description,rationale,objectives,related_topics,sectors from public.cep_research_lines where status='active' on conflict(id) do nothing;
