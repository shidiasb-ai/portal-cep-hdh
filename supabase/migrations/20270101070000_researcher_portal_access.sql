-- Acesso autenticado e limitado do pesquisador aos próprios projetos e vínculos.
drop policy if exists cep_researchers_self_read on public.cep_researchers;
create policy cep_researchers_self_read on public.cep_researchers
 for select to authenticated
 using (lower(email)=lower(coalesce((select auth.jwt()->>'email'),'')));

drop policy if exists cep_project_team_researcher_read on public.cep_project_team;
create policy cep_project_team_researcher_read on public.cep_project_team
 for select to authenticated
 using (exists (select 1 from public.cep_researchers r
   where r.id=cep_project_team.researcher_id
   and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))));

drop policy if exists cep_project_team_researcher_request on public.cep_project_team;
create policy cep_project_team_researcher_request on public.cep_project_team
 for insert to authenticated
 with check (status='pending' and requested_by=(select auth.uid())
   and exists (select 1 from public.cep_researchers r
     where r.id=cep_project_team.researcher_id
     and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))));

drop policy if exists cep_project_docs_team_read on public.cep_project_documents;
create policy cep_project_docs_team_read on public.cep_project_documents
 for select to authenticated
 using (exists (select 1 from public.cep_project_team tm
   join public.cep_researchers r on r.id=tm.researcher_id
   where tm.project_id=cep_project_documents.project_id and tm.status='active'
   and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))));

drop policy if exists cep_project_docs_team_insert on public.cep_project_documents;
create policy cep_project_docs_team_insert on public.cep_project_documents
 for insert to authenticated
 with check (uploaded_by=(select auth.uid()) and exists (
   select 1 from public.cep_project_team tm
   join public.cep_researchers r on r.id=tm.researcher_id
   where tm.project_id=cep_project_documents.project_id and tm.status='active'
   and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))));

drop policy if exists cep_updates_team_read on public.cep_project_updates;
create policy cep_updates_team_read on public.cep_project_updates
 for select to authenticated
 using (exists (select 1 from public.cep_project_team tm
   join public.cep_researchers r on r.id=tm.researcher_id
   where tm.project_id=cep_project_updates.project_id and tm.status='active'
   and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))));

drop policy if exists cep_updates_team_insert on public.cep_project_updates;
create policy cep_updates_team_insert on public.cep_project_updates
 for insert to authenticated
 with check (submitted_by=(select auth.uid()) and exists (
   select 1 from public.cep_project_team tm
   join public.cep_researchers r on r.id=tm.researcher_id
   where tm.project_id=cep_project_updates.project_id and tm.status='active'
   and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))));

drop policy if exists cep_closures_team_read on public.cep_project_closures;
create policy cep_closures_team_read on public.cep_project_closures
 for select to authenticated
 using (exists (select 1 from public.cep_project_team tm
   join public.cep_researchers r on r.id=tm.researcher_id
   where tm.project_id=cep_project_closures.project_id and tm.status='active'
   and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))));

drop policy if exists cep_closures_team_insert on public.cep_project_closures;
create policy cep_closures_team_insert on public.cep_project_closures
 for insert to authenticated
 with check (submitted_by=(select auth.uid()) and exists (
   select 1 from public.cep_project_team tm
   join public.cep_researchers r on r.id=tm.researcher_id
   where tm.project_id=cep_project_closures.project_id and tm.status='active'
   and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))));

-- Arquivos de solicitação de vínculo ficam em pasta exclusiva do próprio usuário.
drop policy if exists cep_team_request_file_insert on storage.objects;
create policy cep_team_request_file_insert on storage.objects
 for insert to authenticated
 with check (bucket_id='cep-private-documents'
   and (storage.foldername(name))[1]='team-requests'
   and (storage.foldername(name))[2]=(select auth.uid())::text);
drop policy if exists cep_team_request_file_read on storage.objects;
create policy cep_team_request_file_read on storage.objects
 for select to authenticated
 using (bucket_id='cep-private-documents'
   and (storage.foldername(name))[1]='team-requests'
   and (storage.foldername(name))[2]=(select auth.uid())::text);

-- Arquivos de projetos podem ser acessados apenas pelo responsável ou equipe ativa.
drop policy if exists cep_project_file_owner_team_insert on storage.objects;
create policy cep_project_file_owner_team_insert on storage.objects
 for insert to authenticated
 with check (bucket_id='cep-private-documents' and exists (
   select 1 from public.cep_research_projects p
   where p.id::text=(storage.foldername(name))[1]
   and (p.owner_user_id=(select auth.uid()) or exists (
     select 1 from public.cep_project_team tm join public.cep_researchers r on r.id=tm.researcher_id
     where tm.project_id=p.id and tm.status='active'
     and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))))));
drop policy if exists cep_project_file_owner_team_read on storage.objects;
create policy cep_project_file_owner_team_read on storage.objects
 for select to authenticated
 using (bucket_id='cep-private-documents' and exists (
   select 1 from public.cep_research_projects p
   where p.id::text=(storage.foldername(name))[1]
   and (p.owner_user_id=(select auth.uid()) or exists (
     select 1 from public.cep_project_team tm join public.cep_researchers r on r.id=tm.researcher_id
     where tm.project_id=p.id and tm.status='active'
     and lower(r.email)=lower(coalesce((select auth.jwt()->>'email'),''))))));

drop policy if exists cep_team_researcher_read on public.cep_project_team; drop policy if exists cep_team_researcher_request on public.cep_project_team;
