-- Registro de mensagens recebidas pelo formulário público de contato.
-- Aplicada diretamente ao projeto CEP HDH em 2027-01-01; este arquivo mantém o histórico no repositório.
create table if not exists public.cep_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (length(btrim(name)) between 2 and 160),
  email text not null check (length(btrim(email)) between 5 and 254),
  message text not null check (length(btrim(message)) between 5 and 5000),
  status text not null default 'Nova' check (status in ('Nova','Lida','Respondida'))
);
alter table public.cep_messages enable row level security;
grant insert on public.cep_messages to anon, authenticated;
grant select, update on public.cep_messages to authenticated;
drop policy if exists cep_msg_insert on public.cep_messages;
create policy cep_msg_insert on public.cep_messages
  for insert to anon, authenticated
  with check (status = 'Nova'
    and length(btrim(name)) between 2 and 160
    and length(btrim(email)) between 5 and 254
    and length(btrim(message)) between 5 and 5000);
drop policy if exists cep_msg_read on public.cep_messages;
create policy cep_msg_read on public.cep_messages
  for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin');
drop policy if exists cep_msg_update on public.cep_messages;
create policy cep_msg_update on public.cep_messages
  for update to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'cep_role') = 'admin'
    and status in ('Nova','Lida','Respondida'));
create index if not exists cep_messages_created_at_idx on public.cep_messages (created_at desc);
