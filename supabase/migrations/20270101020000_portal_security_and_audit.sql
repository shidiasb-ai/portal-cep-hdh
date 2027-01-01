-- Hardening and audit layer for the relational portal.
alter table public.cep_research_lines enable row level security;
drop policy if exists cep_research_lines_staff_all on public.cep_research_lines;
create policy cep_research_lines_staff_all on public.cep_research_lines for all to authenticated
 using(public.cep_is_staff()) with check(public.cep_is_staff());
drop policy if exists cep_research_lines_public_read on public.cep_research_lines;
create policy cep_research_lines_public_read on public.cep_research_lines for select to anon,authenticated using(status='active');
grant select,insert,update,delete on public.cep_research_lines to authenticated;
grant select on public.cep_research_lines to anon;
drop policy if exists cep_user_roles_staff_all on public.cep_user_roles;
create policy cep_user_roles_admin_all on public.cep_user_roles for all to authenticated
 using(public.cep_current_role()='admin') with check(public.cep_current_role()='admin');
drop policy if exists cep_audit_log_staff_all on public.cep_audit_log;
drop policy if exists cep_audit_log_staff_read on public.cep_audit_log;
create policy cep_audit_log_staff_read on public.cep_audit_log for select to authenticated using(public.cep_is_staff());
revoke insert,update,delete on public.cep_audit_log from authenticated;
grant select on public.cep_audit_log to authenticated;
create or replace function public.cep_log_row_change()
returns trigger language plpgsql security definer set search_path=public
as $$
declare old_json jsonb; new_json jsonb; rid text;
begin
 if tg_op in ('UPDATE','DELETE') then old_json:=to_jsonb(old); end if;
 if tg_op in ('INSERT','UPDATE') then new_json:=to_jsonb(new); end if;
 rid:=coalesce(new_json->>'id',old_json->>'id',new_json->>'protocol',old_json->>'protocol');
 insert into public.cep_audit_log(actor_id,action,table_name,record_id,before_data,after_data)
 values(auth.uid(),lower(tg_op),tg_table_name,rid,old_json,new_json);
 if tg_op='DELETE' then return old; else return new; end if;
end $$;
revoke all on function public.cep_log_row_change() from public,anon,authenticated;
do $$ declare t text; begin
 foreach t in array array[
 'cep_research_projects','cep_project_team','cep_project_documents','cep_document_reviews',
 'cep_external_reviews','cep_institutional_authorizations','cep_project_milestones',
 'cep_project_updates','cep_project_closures','cep_productions','cep_research_lines',
 'cep_committee_members','cep_meetings','cep_meeting_items','cep_meeting_attendance'
 ] loop
  execute format('drop trigger if exists %I on public.%I',t||'_audit',t);
  execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.cep_log_row_change()',t||'_audit',t);
 end loop;
end $$;
drop policy if exists cep_projects_public_summary on public.cep_research_projects;
create policy cep_projects_public_summary on public.cep_research_projects for select to anon,authenticated
 using(visibility='public_summary' and execution_status in ('approved','running','completed'));
