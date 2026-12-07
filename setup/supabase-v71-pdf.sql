-- V67: run once in the existing Supabase project's SQL Editor.
-- Does not modify existing workspace/catalog/CRM rows. Private files only.
begin;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('door-crm-pdf','door-crm-pdf',false,10485760,array['application/pdf'])
on conflict (id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['application/pdf'];
-- Refuse to run without the existing workspace membership function.
-- Files are scoped to workspace UUID, not public or individual user folders.
drop policy if exists door_crm_pdf_read_v67 on storage.objects;
create policy door_crm_pdf_read_v67 on storage.objects for select to authenticated
using (bucket_id='door-crm-pdf' and (storage.foldername(name))[1]=(select public.door_current_workspace())::text);
drop policy if exists door_crm_pdf_insert_v67 on storage.objects;
create policy door_crm_pdf_insert_v67 on storage.objects for insert to authenticated
with check (bucket_id='door-crm-pdf' and (storage.foldername(name))[1]=(select public.door_current_workspace())::text and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$');
-- Restrictive guards also prevent unrelated permissive policies granting access to this bucket.
drop policy if exists door_crm_pdf_guard_v67 on storage.objects;
create policy door_crm_pdf_guard_v67 on storage.objects as restrictive for all to authenticated
using (bucket_id<>'door-crm-pdf' or (auth.uid() is not null and (storage.foldername(name))[1]=(select public.door_current_workspace())::text))
with check (bucket_id<>'door-crm-pdf' or (auth.uid() is not null and (storage.foldername(name))[1]=(select public.door_current_workspace())::text));
drop policy if exists door_crm_pdf_anon_guard_v67 on storage.objects;
create policy door_crm_pdf_anon_guard_v67 on storage.objects as restrictive for all to anon using (bucket_id<>'door-crm-pdf') with check (bucket_id<>'door-crm-pdf');
-- No update or delete needed; detached PDFs remain for recovery/history.
drop policy if exists door_crm_pdf_no_update_v67 on storage.objects;
create policy door_crm_pdf_no_update_v67 on storage.objects as restrictive for update to authenticated using (bucket_id<>'door-crm-pdf') with check (bucket_id<>'door-crm-pdf');
drop policy if exists door_crm_pdf_no_delete_v67 on storage.objects;
create policy door_crm_pdf_no_delete_v67 on storage.objects as restrictive for delete to authenticated using (bucket_id<>'door-crm-pdf');
commit;

-- Expected: door-crm-pdf, public=false, 10485760.
select id, public, file_size_limit from storage.buckets where id='door-crm-pdf';
