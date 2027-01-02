alter table public.cep_submissions
  add column if not exists documentary_status text not null default 'received',
  add column if not exists assigned_to_name text,
  add column if not exists forwarded_at timestamptz,
  add column if not exists documentary_completed_at timestamptz,
  add column if not exists documentary_conclusion text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname='cep_submissions_documentary_status_check') then
    alter table public.cep_submissions add constraint cep_submissions_documentary_status_check
      check (documentary_status in ('received','in_analysis','returned','completed'));
  end if;
end $$;

create table if not exists public.cep_submission_document_reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.cep_submissions(id) on delete cascade,
  document_key text not null,
  document_type text not null,
  file_name text,
  storage_path text,
  status text not null default 'pending' check (status in ('pending','ok','correction_required','missing','not_applicable')),
  notes text,
  reviewer_id uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(submission_id,document_key)
);
create index if not exists cep_submission_document_reviews_submission_idx
  on public.cep_submission_document_reviews(submission_id);

create table if not exists public.cep_submission_review_events (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.cep_submissions(id) on delete cascade,
  event_type text not null,
  from_status text,
  to_status text,
  details text,
  assigned_to_name text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists cep_submission_review_events_submission_idx
  on public.cep_submission_review_events(submission_id,created_at desc);

alter table public.cep_submission_document_reviews enable row level security;
alter table public.cep_submission_review_events enable row level security;

drop policy if exists cep_submission_document_reviews_staff_all on public.cep_submission_document_reviews;
create policy cep_submission_document_reviews_staff_all
  on public.cep_submission_document_reviews for all to authenticated
  using (public.cep_is_staff()) with check (public.cep_is_staff());

drop policy if exists cep_submission_review_events_staff_all on public.cep_submission_review_events;
create policy cep_submission_review_events_staff_all
  on public.cep_submission_review_events for all to authenticated
  using (public.cep_is_staff()) with check (public.cep_is_staff());

drop policy if exists "CEP admins can read submissions" on public.cep_submissions;
drop policy if exists "CEP admins can update submissions" on public.cep_submissions;
drop policy if exists cep_submissions_staff_read on public.cep_submissions;
create policy cep_submissions_staff_read
  on public.cep_submissions for select to authenticated
  using (public.cep_is_staff());
drop policy if exists cep_submissions_staff_update on public.cep_submissions;
create policy cep_submissions_staff_update
  on public.cep_submissions for update to authenticated
  using (public.cep_is_staff()) with check (public.cep_is_staff());

grant select,insert,update on public.cep_submission_document_reviews to authenticated;
grant select,insert on public.cep_submission_review_events to authenticated;
grant select,update on public.cep_submissions to authenticated;
revoke all on public.cep_submission_document_reviews from anon;
revoke all on public.cep_submission_review_events from anon;