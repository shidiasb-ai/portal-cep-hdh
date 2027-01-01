revoke all on function public.submit_cep_request(jsonb) from public, anon, authenticated;
revoke all on function public.lookup_cep_protocol(text,text) from public, anon, authenticated;
drop policy if exists "Public can upload CEP submission attachments" on storage.objects;
