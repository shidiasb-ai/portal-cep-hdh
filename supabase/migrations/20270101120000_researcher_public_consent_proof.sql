alter table public.cep_researchers add column if not exists public_consent_document_path text;
alter table public.cep_researchers drop constraint if exists cep_researchers_public_consent_required;
alter table public.cep_researchers add constraint cep_researchers_public_consent_required
 check (public_profile = false or public_consent_document_path is not null);
