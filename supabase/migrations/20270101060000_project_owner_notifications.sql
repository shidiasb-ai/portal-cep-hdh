drop policy if exists cep_notifications_staff_insert on public.cep_notifications;
create policy cep_notifications_staff_insert on public.cep_notifications
 for insert to authenticated with check (public.cep_is_staff());

create or replace function public.cep_notify_project_owner(
 p_project_id uuid, p_title text, p_body text,
 p_category text default 'research', p_target_url text default null
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare v_user uuid; v_id uuid;
begin
 if auth.uid() is null or not public.cep_is_staff() then
  raise exception 'Acesso restrito a perfis institucionais.';
 end if;
 if length(trim(coalesce(p_title,''))) < 2 or length(p_title) > 180 then
  raise exception 'Título da notificação inválido.';
 end if;
 if length(trim(coalesce(p_body,''))) < 2 or length(p_body) > 3000 then
  raise exception 'Mensagem da notificação inválida.';
 end if;
 select owner_user_id into v_user from public.cep_research_projects where id=p_project_id;
 if v_user is null then raise exception 'A pesquisa não possui usuário responsável vinculado.'; end if;
 insert into public.cep_notifications(user_id,title,body,category,target_url)
 values(v_user,trim(p_title),trim(p_body),coalesce(nullif(trim(p_category),''),'research'),nullif(trim(p_target_url),''))
 returning id into v_id;
 return v_id;
end;
$$;
revoke all on function public.cep_notify_project_owner(uuid,text,text,text,text) from public, anon;
grant execute on function public.cep_notify_project_owner(uuid,text,text,text,text) to authenticated;
