create table public.cep_submissions (
  id uuid primary key default gen_random_uuid(),
  protocol text unique,
  request_type text not null default 'project' check (request_type in ('project','initial')),
  title text,
  researcher_name text not null,
  researcher_email text not null,
  phone text,
  institutional_link text,
  institution text,
  sectors text,
  research_type text,
  objective text,
  ethics_status text,
  ethics_number text,
  summary text,
  initial_question text,
  status text not null default 'Recebida',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cep_records (
  id uuid primary key default gen_random_uuid(),
  record_type text not null,
  title text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cep_public_content (
  id uuid primary key default gen_random_uuid(),
  content_type text not null check (content_type in ('document','event','production')),
  title text not null,
  description text,
  file_path text,
  public_url text,
  published boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.cep_submissions enable row level security;
alter table public.cep_records enable row level security;
alter table public.cep_public_content enable row level security;

create policy "Public can submit research requests"
on public.cep_submissions for insert to anon, authenticated
with check (
  request_type in ('project','initial')
  and researcher_name <> ''
  and researcher_email <> ''
  and status = 'Recebida'
);

create policy "CEP admins can read submissions"
on public.cep_submissions for select to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin');

create policy "CEP admins can update submissions"
on public.cep_submissions for update to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin');

create policy "CEP admins manage internal records"
on public.cep_records for all to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin');

create policy "Public can read published CEP content"
on public.cep_public_content for select to anon, authenticated
using (published = true);

create policy "CEP admins manage public content"
on public.cep_public_content for all to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin');

revoke all on public.cep_submissions, public.cep_records, public.cep_public_content from public;
grant insert on public.cep_submissions to anon, authenticated;
grant select, update on public.cep_submissions to authenticated;
grant select, insert, update, delete on public.cep_records to authenticated;
grant select, insert, update, delete on public.cep_public_content to authenticated;
grant select on public.cep_public_content to anon;
