-- V40: розмір бази без зміни історії та каталогу. Після V29.
begin;
create or replace function public.door_v40_usage()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or public.door_current_workspace() is null then
  raise exception 'Access denied' using errcode='42501';
 end if;
 return jsonb_build_object('database_bytes',pg_catalog.pg_database_size(pg_catalog.current_database()),
  'history_bytes',pg_catalog.pg_total_relation_size('public.door_workspace_history'::regclass),
  'workspace_bytes',pg_catalog.pg_total_relation_size('public.door_workspace'::regclass));
end; $$;
revoke all on function public.door_v40_usage() from public,anon,authenticated;
grant execute on function public.door_v40_usage() to authenticated;
notify pgrst, 'reload schema';
commit;
