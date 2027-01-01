insert into public.cep_user_roles(user_id,role,active,assigned_by)
select id, raw_app_meta_data->>'cep_role', true, id
from auth.users
where raw_app_meta_data->>'cep_role' in ('admin','coordination','secretary','member','rapporteur','manager','researcher','collaborator')
on conflict (user_id) do update
set role=excluded.role,active=true,assigned_by=excluded.assigned_by;
