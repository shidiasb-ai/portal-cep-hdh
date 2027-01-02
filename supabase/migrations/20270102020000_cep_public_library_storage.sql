-- Biblioteca pública do CEP: arquivos de documentos publicados.
-- Downloads públicos são servidos pelo bucket; upload permanece restrito à equipe autorizada.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values (
  'cep-public-library',
  'cep-public-library',
  true,
  20971520,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/csv',
    'image/png',
    'image/jpeg'
  ]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'cep_public_library_staff_upload'
  ) then
    create policy cep_public_library_staff_upload
      on storage.objects
      for insert
      to authenticated
      with check (
        bucket_id = 'cep-public-library'
        and public.cep_is_staff()
        and (storage.foldername(name))[1] = 'library'
      );
  end if;
end
$$;
