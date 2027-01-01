
-- Accesso a arquivos privados para equipe autorizada e pesquisadores vinculados.
drop policy if exists cep_private_docs_staff_insert on storage.objects;
create policy cep_private_docs_staff_insert on storage.objects for insert to authenticated
 with check(bucket_id='cep-private-documents' and public.cep_is_staff());
drop policy if exists cep_private_docs_staff_select on storage.objects;
create policy cep_private_docs_staff_select on storage.objects for select to authenticated
 using(bucket_id='cep-private-documents' and public.cep_is_staff());
drop policy if exists cep_private_docs_staff_update on storage.objects;
create policy cep_private_docs_staff_update on storage.objects for update to authenticated
 using(bucket_id='cep-private-documents' and public.cep_is_staff())
 with check(bucket_id='cep-private-documents' and public.cep_is_staff());
drop policy if exists cep_private_docs_staff_delete on storage.objects;
create policy cep_private_docs_staff_delete on storage.objects for delete to authenticated
 using(bucket_id='cep-private-documents' and public.cep_is_staff());

drop policy if exists cep_team_researcher_request on public.cep_project_team;
create policy cep_team_researcher_request on public.cep_project_team for insert to authenticated
 with check(status='pending' and requested_by=auth.uid() and exists(
  select 1 from public.cep_researchers r where r.id=researcher_id and lower(r.email)=lower(auth.jwt()->>'email')
 ));
drop policy if exists cep_team_researcher_read on public.cep_project_team;
create policy cep_team_researcher_read on public.cep_project_team for select to authenticated
 using(exists(select 1 from public.cep_researchers r where r.id=researcher_id and lower(r.email)=lower(auth.jwt()->>'email')));

drop policy if exists cep_project_docs_owner_read on public.cep_project_documents;
create policy cep_project_docs_owner_read on public.cep_project_documents for select to authenticated
 using(exists(select 1 from public.cep_research_projects p where p.id=project_id and p.owner_user_id=auth.uid()));
drop policy if exists cep_project_docs_owner_insert on public.cep_project_documents;
create policy cep_project_docs_owner_insert on public.cep_project_documents for insert to authenticated
 with check(uploaded_by=auth.uid() and exists(select 1 from public.cep_research_projects p where p.id=project_id and p.owner_user_id=auth.uid()));

drop policy if exists cep_updates_owner_read on public.cep_project_updates;
create policy cep_updates_owner_read on public.cep_project_updates for select to authenticated
 using(exists(select 1 from public.cep_research_projects p where p.id=project_id and p.owner_user_id=auth.uid()));
drop policy if exists cep_updates_owner_insert on public.cep_project_updates;
create policy cep_updates_owner_insert on public.cep_project_updates for insert to authenticated
 with check(submitted_by=auth.uid() and exists(select 1 from public.cep_research_projects p where p.id=project_id and p.owner_user_id=auth.uid()));

drop policy if exists cep_closure_owner_read on public.cep_project_closures;
create policy cep_closure_owner_read on public.cep_project_closures for select to authenticated
 using(exists(select 1 from public.cep_research_projects p where p.id=project_id and p.owner_user_id=auth.uid()));
drop policy if exists cep_closure_owner_insert on public.cep_project_closures;
create policy cep_closure_owner_insert on public.cep_project_closures for insert to authenticated
 with check(submitted_by=auth.uid() and exists(select 1 from public.cep_research_projects p where p.id=project_id and p.owner_user_id=auth.uid()));
