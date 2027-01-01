drop policy if exists "CEP admins manage public content" on public.cep_public_content;
drop policy if exists cep_public_content_staff_all on public.cep_public_content;
create policy cep_public_content_staff_all on public.cep_public_content
 for all to authenticated using (public.cep_is_staff()) with check (public.cep_is_staff());
