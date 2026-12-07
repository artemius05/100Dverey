-- OPTIONAL V40 storage optimization, AFTER V29. Read START-V40.md before running.
-- The next catalog save removes catalog snapshots older than the most recent 12 revisions.
-- Export any old history you need BEFORE enabling this migration. No immediate history deletion.
-- This does not delete active models, archived models, users, CRM or stock.
begin;
create or replace function public.door_save_workspace(p_section text,p_expected bigint,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); wid uuid:=public.door_current_workspace(); outrow public.door_workspace%rowtype;
begin
 if uid is null or wid is null then raise exception 'Access denied' using errcode='42501'; end if;
 if p_section is null or p_section not in ('catalog','crm','stock','settings') or p_expected is null or p_expected<0 or p_payload is null or jsonb_typeof(p_payload) not in ('object','array') then raise exception 'Invalid workspace data'; end if;
 if p_section='catalog' and (jsonb_typeof(p_payload->'interior') is distinct from 'object' or jsonb_typeof(p_payload->'entrance') is distinct from 'object') then raise exception 'Invalid catalog'; end if;
 if p_expected=0 then
  insert into public.door_workspace(owner_id,section,revision,payload) values(wid,p_section,1,p_payload) on conflict do nothing returning * into outrow;
 else
  update public.door_workspace set payload=p_payload,revision=revision+1,updated_at=now() where owner_id=wid and section=p_section and revision=p_expected returning * into outrow;
 end if;
 if not found then raise exception 'Конфлікт версій: інший пристрій уже змінив дані. Перезавантажте сторінку та повторіть дію.' using errcode='40001'; end if;
 insert into public.door_workspace_history(owner_id,section,revision,payload,saved_by) values(wid,p_section,outrow.revision,outrow.payload,uid);
 -- V40: retain the most recent 12 complete catalog versions only.
 -- Existing catalog, users, archived models and other sections are not removed.
 if p_section='catalog' then
  delete from public.door_workspace_history
  where owner_id=wid and section='catalog' and revision <= outrow.revision-12;
 end if;
 return jsonb_build_object('section',outrow.section,'revision',outrow.revision,'payload',outrow.payload);
end; $$;
revoke all on function public.door_save_workspace(text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.door_save_workspace(text,bigint,jsonb) to authenticated;
create or replace function public.door_v40_usage()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or public.door_current_workspace() is null then
  raise exception 'Access denied' using errcode='42501';
 end if;
 return jsonb_build_object('database_bytes',pg_catalog.pg_database_size(pg_catalog.current_database()),
  'history_bytes',pg_catalog.pg_total_relation_size('public.door_workspace_history'::regclass),
  'workspace_bytes',pg_catalog.pg_total_relation_size('public.door_workspace'::regclass),
  'catalog_history_retention',12);
end; $$;
revoke all on function public.door_v40_usage() from public,anon,authenticated;
grant execute on function public.door_v40_usage() to authenticated;
notify pgrst, 'reload schema';
commit;
