create or replace function public.cep_log_row_change()
returns trigger language plpgsql security definer set search_path=''
as $$
declare old_json jsonb; new_json jsonb; rid text; actor uuid; row_json jsonb;
begin
 if tg_op in ('UPDATE','DELETE') then old_json:=to_jsonb(old); end if;
 if tg_op in ('INSERT','UPDATE') then new_json:=to_jsonb(new); end if;
 row_json:=coalesce(new_json,old_json);
 rid:=coalesce(new_json->>'id',old_json->>'id',new_json->>'protocol',old_json->>'protocol');
 actor:=auth.uid();
 if actor is null then
  actor:=coalesce(
   nullif(row_json->>'assigned_by','')::uuid,
   nullif(row_json->>'created_by','')::uuid,
   nullif(row_json->>'uploaded_by','')::uuid,
   nullif(row_json->>'submitted_by','')::uuid,
   nullif(row_json->>'requested_by','')::uuid,
   nullif(row_json->>'approved_by','')::uuid
  );
 end if;
 insert into public.cep_audit_log(actor_id,action,table_name,record_id,before_data,after_data)
 values(actor,lower(tg_op),tg_table_name,rid,old_json,new_json);
 if tg_op='DELETE' then return old; else return new; end if;
end $$;
revoke execute on function public.cep_log_row_change() from public,anon,authenticated;

do $$
declare t text;
begin
 foreach t in array array['cep_researchers','cep_researcher_projects','cep_user_roles','cep_public_content','cep_resources','cep_opportunities','cep_faq','cep_trainings','cep_ideas','cep_messages']
 loop
  if to_regclass('public.'||t) is not null then
   execute format('drop trigger if exists %I on public.%I',t||'_audit',t);
   execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.cep_log_row_change()',t||'_audit',t);
  end if;
 end loop;
end $$;
