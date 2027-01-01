-- Portal de Pesquisa, Ética e Produção Científica do HDH
-- Fase estrutural: modelo relacional aditivo. Preserva tabelas legadas e seus dados.
create extension if not exists pgcrypto;

create or replace function public.cep_current_role()
returns text language sql stable
as $$ select coalesce(auth.jwt()->'app_metadata'->>'cep_role','') $$;

create or replace function public.cep_is_staff()
returns boolean language sql stable
as $$ select public.cep_current_role() in ('admin','coordination','secretary','member','rapporteur','manager') $$;

create table if not exists public.cep_research_projects (
 id uuid primary key default gen_random_uuid(),
 protocol text unique,
 title text not null,
 summary text,
 introduction text,
 justification text,
 general_objectives text,
 specific_objectives text,
 methodology text,
 study_design text,
 thematic_area text,
 research_type text,
 sectors text[] not null default '{}',
 proposing_institution text,
 coparticipating_institutions jsonb not null default '[]',
 participant_population text,
 planned_start date,
 planned_end date,
 budget numeric(14,2),
 funding_source text,
 responsible_researcher_id uuid references public.cep_researchers(id) on delete set null,
 research_line_id uuid,
 platform_brasil_number text,
 external_cep text,
 ethics_status text not null default 'not_applicable',
 institutional_status text not null default 'not_requested',
 execution_status text not null default 'draft',
 owner_user_id uuid references auth.users(id) on delete set null,
 visibility text not null default 'private' check (visibility in ('private','public_summary')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 closed_at timestamptz,
 closed_by uuid references auth.users(id),
 metadata jsonb not null default '{}'
);
create index if not exists cep_projects_status_idx on public.cep_research_projects(execution_status);
create index if not exists cep_projects_owner_idx on public.cep_research_projects(owner_user_id);
create index if not exists cep_projects_responsible_idx on public.cep_research_projects(responsible_researcher_id);

create table if not exists public.cep_project_team (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.cep_research_projects(id) on delete cascade,
 researcher_id uuid not null references public.cep_researchers(id) on delete restrict,
 role text not null,
 status text not null default 'active' check(status in ('pending','active','ended','denied')),
 start_date date,
 end_date date,
 requested_by uuid references auth.users(id),
 approved_by uuid references auth.users(id),
 approved_at timestamptz,
 proof_document_path text,
 created_at timestamptz not null default now(),
 unique(project_id,researcher_id,role)
);
create index if not exists cep_project_team_project_idx on public.cep_project_team(project_id);

alter table public.cep_research_projects
 add constraint cep_projects_line_fk foreign key(research_line_id) references public.cep_research_lines(id) deferrable initially deferred;

create table if not exists public.cep_research_lines (
 id uuid primary key default gen_random_uuid(),
 name text not null unique,
 description text,
 rationale text,
 objectives text,
 related_topics text[] not null default '{}',
 sectors text[] not null default '{}',
 coordinator_researcher_id uuid references public.cep_researchers(id) on delete set null,
 status text not null default 'active' check(status in ('active','inactive')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.cep_project_documents (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.cep_research_projects(id) on delete cascade,
 document_type text not null,
 title text not null,
 storage_path text not null,
 version integer not null default 1 check(version > 0),
 status text not null default 'received' check(status in ('received','under_review','accepted','rejected','superseded')),
 notes text,
 uploaded_by uuid references auth.users(id),
 uploaded_at timestamptz not null default now(),
 supersedes_id uuid references public.cep_project_documents(id),
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz
);
create index if not exists cep_docs_project_idx on public.cep_project_documents(project_id,uploaded_at desc);

create table if not exists public.cep_document_reviews (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.cep_research_projects(id) on delete cascade,
 document_id uuid references public.cep_project_documents(id) on delete set null,
 checklist_item text not null,
 status text not null default 'pending' check(status in ('pending','ok','missing','correction_required','not_applicable')),
 notes text,
 reviewer_id uuid references auth.users(id),
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);

create table if not exists public.cep_external_reviews (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.cep_research_projects(id) on delete cascade,
 platform_protocol text,
 responsible_cep text,
 submitted_at date,
 status text not null default 'not_submitted',
 opinion_number text,
 opinion_date date,
 decision text,
 pending_items text,
 response_date date,
 document_id uuid references public.cep_project_documents(id) on delete set null,
 notes text,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);

create table if not exists public.cep_institutional_authorizations (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.cep_research_projects(id) on delete cascade,
 requested_at timestamptz not null default now(),
 status text not null default 'requested' check(status in ('requested','in_analysis','adjustments','authorized','denied','withdrawn')),
 sector text,
 responsible_manager text,
 manager_user_id uuid references auth.users(id),
 technical_opinion text,
 decision_reason text,
 decision_document_path text,
 decided_by uuid references auth.users(id),
 decided_at timestamptz,
 created_by uuid references auth.users(id)
);

create table if not exists public.cep_project_milestones (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.cep_research_projects(id) on delete cascade,
 title text not null,
 description text,
 due_date date,
 completed_at timestamptz,
 status text not null default 'pending' check(status in ('pending','in_progress','completed','delayed','cancelled')),
 responsible_user_id uuid references auth.users(id),
 created_at timestamptz not null default now()
);

create table if not exists public.cep_project_updates (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.cep_research_projects(id) on delete cascade,
 update_type text not null,
 title text not null,
 description text,
 effective_date date,
 status text not null default 'submitted',
 document_path text,
 submitted_by uuid references auth.users(id),
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);

create table if not exists public.cep_project_closures (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null unique references public.cep_research_projects(id) on delete restrict,
 requested_at timestamptz not null default now(),
 final_report_path text,
 results_summary text,
 status text not null default 'requested',
 submitted_by uuid references auth.users(id),
 closed_at timestamptz,
 closed_by uuid references auth.users(id),
 notes text
);

create table if not exists public.cep_productions (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 production_type text not null,
 authors jsonb not null default '[]',
 lead_researcher_id uuid references public.cep_researchers(id) on delete set null,
 project_id uuid references public.cep_research_projects(id) on delete set null,
 research_line_id uuid references public.cep_research_lines(id) on delete set null,
 sector text,
 institution text,
 journal_or_event text,
 doi text,
 issn text,
 isbn text,
 publication_date date,
 public_url text,
 file_path text,
 status text not null default 'draft',
 featured boolean not null default false,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists cep_productions_date_idx on public.cep_productions(publication_date desc);

create table if not exists public.cep_committee_members (
 id uuid primary key default gen_random_uuid(),
 researcher_id uuid references public.cep_researchers(id) on delete set null,
 full_name text not null,
 email text,
 role text not null,
 term_start date,
 term_end date,
 appointment_document_path text,
 confidentiality_document_path text,
 conflict_declaration_path text,
 training jsonb not null default '[]',
 status text not null default 'active',
 created_at timestamptz not null default now()
);

create table if not exists public.cep_meetings (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 meeting_type text not null default 'ordinary',
 starts_at timestamptz not null,
 ends_at timestamptz,
 location text,
 status text not null default 'planned',
 agenda text,
 minutes text,
 minutes_document_path text,
 approved_at timestamptz,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);

create table if not exists public.cep_meeting_items (
 id uuid primary key default gen_random_uuid(),
 meeting_id uuid not null references public.cep_meetings(id) on delete cascade,
 project_id uuid references public.cep_research_projects(id) on delete set null,
 title text not null,
 rapporteur_user_id uuid references auth.users(id),
 supporting_documents jsonb not null default '[]',
 conflict_declared boolean not null default false,
 discussion text,
 decision text,
 vote_result jsonb not null default '{}',
 action_items text,
 position integer not null default 0
);

create table if not exists public.cep_meeting_attendance (
 id uuid primary key default gen_random_uuid(),
 meeting_id uuid not null references public.cep_meetings(id) on delete cascade,
 member_id uuid references public.cep_committee_members(id) on delete set null,
 user_id uuid references auth.users(id),
 attendance_status text not null default 'present',
 conflict_of_interest text,
 unique(meeting_id,member_id)
);

create table if not exists public.cep_user_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role in ('admin','coordination','secretary','member','rapporteur','researcher','collaborator','manager')),
 active boolean not null default true,
 assigned_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);

create table if not exists public.cep_notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null,
 body text not null,
 category text not null default 'system',
 target_url text,
 read_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists cep_notifications_user_idx on public.cep_notifications(user_id,created_at desc);

create table if not exists public.cep_audit_log (
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id),
 action text not null,
 table_name text not null,
 record_id text,
 before_data jsonb,
 after_data jsonb,
 created_at timestamptz not null default now()
);

create table if not exists public.cep_ideas (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 problem_statement text,
 proposed_question text,
 sectors text[] not null default '{}',
 themes text[] not null default '{}',
 submitted_by uuid references auth.users(id),
 status text not null default 'new',
 created_at timestamptz not null default now()
);

create table if not exists public.cep_opportunities (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 description text,
 opportunity_type text not null,
 sponsor text,
 url text,
 opens_at date,
 closes_at date,
 published boolean not null default false,
 created_at timestamptz not null default now()
);

create table if not exists public.cep_trainings (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 description text,
 format text,
 starts_at timestamptz,
 registration_url text,
 materials_url text,
 published boolean not null default false,
 created_at timestamptz not null default now()
);

create table if not exists public.cep_faq (
 id uuid primary key default gen_random_uuid(),
 question text not null,
 answer text not null,
 category text,
 position integer not null default 0,
 published boolean not null default false
);

create table if not exists public.cep_resources (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 description text,
 resource_type text not null,
 file_path text,
 public_url text,
 published boolean not null default false,
 created_at timestamptz not null default now()
);

-- FK da linha é adicionada após a criação da tabela de linhas.
do $$ begin
 if not exists(select 1 from pg_constraint where conname='cep_projects_line_fk') then
  alter table public.cep_research_projects add constraint cep_projects_line_fk foreign key(research_line_id) references public.cep_research_lines(id) on delete set null;
 end if;
end $$;

-- RLS: acesso administrativo baseado em papel JWT; pesquisador só vê projetos próprios e sua equipe.
do $$ declare t text; begin
 foreach t in array array[
 'cep_research_projects','cep_project_team','cep_project_documents','cep_document_reviews',
 'cep_external_reviews','cep_institutional_authorizations','cep_project_milestones',
 'cep_project_updates','cep_project_closures','cep_productions','cep_committee_members',
 'cep_meetings','cep_meeting_items','cep_meeting_attendance','cep_user_roles',
 'cep_notifications','cep_audit_log','cep_ideas','cep_opportunities','cep_trainings','cep_faq','cep_resources'
 ] loop
  execute format('alter table public.%I enable row level security',t);
 end loop;
end $$;

drop policy if exists cep_projects_staff_all on public.cep_research_projects;
create policy cep_projects_staff_all on public.cep_research_projects for all to authenticated
 using(public.cep_is_staff()) with check(public.cep_is_staff());
drop policy if exists cep_projects_owner_read on public.cep_research_projects;
create policy cep_projects_owner_read on public.cep_research_projects for select to authenticated
 using(owner_user_id=auth.uid() or exists(select 1 from public.cep_project_team tm join public.cep_researchers r on r.id=tm.researcher_id where tm.project_id=id and r.email=(auth.jwt()->>'email') and tm.status='active'));

do $$ declare t text; begin
 foreach t in array array[
 'cep_project_team','cep_project_documents','cep_document_reviews','cep_external_reviews',
 'cep_institutional_authorizations','cep_project_milestones','cep_project_updates','cep_project_closures',
 'cep_committee_members','cep_meetings','cep_meeting_items','cep_meeting_attendance','cep_user_roles',
 'cep_audit_log','cep_ideas'
 ] loop
  execute format('drop policy if exists %I on public.%I',t||'_staff_all',t);
  execute format('create policy %I on public.%I for all to authenticated using(public.cep_is_staff()) with check(public.cep_is_staff())',t||'_staff_all',t);
 end loop;
end $$;

drop policy if exists cep_productions_staff_all on public.cep_productions;
create policy cep_productions_staff_all on public.cep_productions for all to authenticated using(public.cep_is_staff()) with check(public.cep_is_staff());
drop policy if exists cep_productions_public_read on public.cep_productions;
create policy cep_productions_public_read on public.cep_productions for select to anon,authenticated using(status='published');

drop policy if exists cep_notifications_own on public.cep_notifications;
create policy cep_notifications_own on public.cep_notifications for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());

do $$ declare t text; begin
 foreach t in array array['cep_opportunities','cep_trainings','cep_faq','cep_resources'] loop
  execute format('drop policy if exists %I on public.%I',t||'_staff_all',t);
  execute format('create policy %I on public.%I for all to authenticated using(public.cep_is_staff()) with check(public.cep_is_staff())',t||'_staff_all',t);
  execute format('drop policy if exists %I on public.%I',t||'_public_read',t);
  execute format('create policy %I on public.%I for select to anon,authenticated using(published=true)',t||'_public_read',t);
 end loop;
end $$;

grant usage on schema public to anon,authenticated;
grant select,insert,update,delete on public.cep_research_projects,public.cep_project_team,
 public.cep_project_documents,public.cep_document_reviews,public.cep_external_reviews,
 public.cep_institutional_authorizations,public.cep_project_milestones,public.cep_project_updates,
 public.cep_project_closures,public.cep_productions,public.cep_committee_members,public.cep_meetings,
 public.cep_meeting_items,public.cep_meeting_attendance,public.cep_user_roles,public.cep_notifications,
 public.cep_audit_log,public.cep_ideas,public.cep_opportunities,public.cep_trainings,public.cep_faq,public.cep_resources
 to authenticated;
grant select on public.cep_productions,public.cep_opportunities,public.cep_trainings,public.cep_faq,public.cep_resources to anon;
grant usage,select on sequence public.cep_audit_log_id_seq to authenticated;
