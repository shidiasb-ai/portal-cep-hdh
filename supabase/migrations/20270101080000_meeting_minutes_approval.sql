alter table public.cep_meetings
 add column if not exists approved_by uuid references auth.users(id);
