-- V29: migration for an existing V27/V28 project. Run AFTER creating exactly
-- three intended, confirmed email accounts in Authentication -> Users.
-- No existing catalog, history or other workspace records are deleted.
-- If accounts or data are ambiguous, the entire transaction aborts.
begin;
create table if not exists public.door_workspace_members (
 member_id uuid primary key references auth.users(id) on delete cascade,
 workspace_id uuid not null references auth.users(id)
);
alter table public.door_workspace_members enable row level security;
revoke all on public.door_workspace_members from public, anon, authenticated;
lock table public.door_workspace, public.door_workspace_history, public.door_workspace_members in share row exclusive mode;
do $$
declare ids uuid[]; owners uuid[]; target uuid;
begin
 -- Exactly three accounts is deliberate: never silently authorize extra users.
 select array_agg(id order by created_at,id) into ids from auth.users;
 if coalesce(cardinality(ids),0) <> 3 then
  raise exception 'Потрібно рівно 3 користувачі в Authentication → Users. Перевірте їх перед запуском.';
 end if;
 if exists (select 1 from auth.users where email is null or email_confirmed_at is null or coalesce(is_anonymous,false)) then
  raise exception 'Усі три користувачі повинні мати підтверджений email.';
 end if;
 select array_agg(distinct owner_id) into owners from (
  select owner_id from public.door_workspace
  union select owner_id from public.door_workspace_history
  union select workspace_id as owner_id from public.door_workspace_members
 ) as q;
 if coalesce(cardinality(owners),0)>1 then
  raise exception 'Знайдено кілька окремих баз. Автоматичне об’єднання зупинено, дані не змінено.';
 end if;
 target:=coalesce(owners[1],ids[1]);
 if not (target=any(ids)) then raise exception 'Власник наявної бази відсутній серед трьох користувачів.'; end if;
 if exists(select 1 from public.door_workspace_members where not(member_id=any(ids)) or workspace_id<>target) then
  raise exception 'Наявні права доступу відрізняються. Дані не змінено.';
 end if;
 insert into public.door_workspace_members(member_id,workspace_id)
 select x,target from unnest(ids) as t(x) on conflict(member_id) do nothing;
end; $$;
create or replace function public.door_current_workspace()
returns uuid language sql stable security definer set search_path='' as $$
 select m.workspace_id from public.door_workspace_members m where m.member_id=auth.uid();
$$;
revoke all on function public.door_current_workspace() from public,anon,authenticated;
grant execute on function public.door_current_workspace() to authenticated;
alter table public.door_workspace enable row level security;
alter table public.door_workspace_history enable row level security;
revoke all on public.door_workspace,public.door_workspace_history from public,anon,authenticated;
grant select on public.door_workspace,public.door_workspace_history to authenticated;
drop policy if exists door_workspace_read on public.door_workspace;
create policy door_workspace_read on public.door_workspace for select to authenticated using ((select public.door_current_workspace())=owner_id);
drop policy if exists door_history_read on public.door_workspace_history;
create policy door_history_read on public.door_workspace_history for select to authenticated using ((select public.door_current_workspace())=owner_id);
alter table public.door_workspace_history add column if not exists saved_by uuid references auth.users(id) on delete set null;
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
 return jsonb_build_object('section',outrow.section,'revision',outrow.revision,'payload',outrow.payload);
end; $$;
revoke all on function public.door_save_workspace(text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.door_save_workspace(text,bigint,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
-- Check after success (three rows, one workspace_id):
select member_id, workspace_id from public.door_workspace_members order by member_id;
