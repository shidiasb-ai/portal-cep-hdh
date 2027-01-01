drop policy if exists cep_public_content_staff_all on public.cep_public_content;
create policy cep_public_content_staff_all on public.cep_public_content
 for all to authenticated
 using (public.cep_current_role() in ('admin','coordination','secretary','manager'))
 with check (public.cep_current_role() in ('admin','coordination','secretary','manager'));
