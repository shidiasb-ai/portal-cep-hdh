drop policy if exists "Public can submit research requests" on public.cep_submissions;
revoke insert on public.cep_submissions from anon, authenticated;
drop policy if exists cep_msg_insert on public.cep_messages;
revoke insert on public.cep_messages from anon, authenticated;
