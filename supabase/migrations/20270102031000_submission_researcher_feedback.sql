alter table public.cep_submissions
  add column if not exists researcher_message text;
