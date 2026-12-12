begin;
create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to authenticated;
-- Reads only the caller's server-managed approval; never editable JWT metadata.
create or replace function app_private.can_publish_opportunities()
returns boolean language sql stable security definer set search_path = '' as $fn$
 select (select auth.uid()) is not null and case
 when exists(select 1 from public.institutional_profiles i where i.owner_id=(select auth.uid()))
 then exists(select 1 from public.institutional_profiles i where i.owner_id=(select auth.uid()) and i.verification_status='verified')
 else exists(select 1 from public.verified_trainers t where t.user_id=(select auth.uid()) and t.approved=true) end;
$fn$;
revoke all on function app_private.can_publish_opportunities() from public, anon;
grant execute on function app_private.can_publish_opportunities() to authenticated;
alter table public.opportunities enable row level security;
alter table public.opportunity_applications enable row level security;
drop policy if exists "opportunities insertable by club owner" on public.opportunities;
create policy "opportunities insertable by club owner" on public.opportunities for insert to authenticated
with check(club_id=(select auth.uid()) and (select app_private.can_publish_opportunities()));
drop policy if exists "opportunities updatable by club owner" on public.opportunities;
create policy "opportunities updatable by club owner" on public.opportunities for update to authenticated
using(club_id=(select auth.uid()) and (select app_private.can_publish_opportunities()))
with check(club_id=(select auth.uid()) and (select app_private.can_publish_opportunities()));
drop policy if exists "opportunity_applications insertable by applying athlete" on public.opportunity_applications;
create policy "opportunity_applications insertable by applying athlete" on public.opportunity_applications for insert to authenticated
with check(athlete_id=(select auth.uid()) and status='submitted' and exists(select 1 from public.opportunities o where o.id=opportunity_id and o.status='open'));
drop policy if exists "opportunity_applications updatable by athlete or club owner" on public.opportunity_applications;
drop policy if exists "opportunity_applications updatable by opportunity owner" on public.opportunity_applications;
create policy "opportunity_applications updatable by opportunity owner" on public.opportunity_applications for update to authenticated
using(exists(select 1 from public.opportunities o where o.id=opportunity_id and o.club_id=(select auth.uid())))
with check(exists(select 1 from public.opportunities o where o.id=opportunity_id and o.club_id=(select auth.uid())));
-- A private trigger locks the referenced opportunity without granting athletes UPDATE
-- on opportunities. Caller ownership is checked here AND in RLS. No exposed RPC.
create or replace function app_private.enforce_application_state()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare opportunity_status text; opportunity_owner uuid;
begin
 if TG_OP='UPDATE' then
  if new.id is distinct from old.id or new.athlete_id is distinct from old.athlete_id
   or new.opportunity_id is distinct from old.opportunity_id or new.created_at is distinct from old.created_at then
   raise exception 'Application identity is immutable.' using errcode='42501';
  end if;
  select o.club_id into opportunity_owner from public.opportunities o where o.id=old.opportunity_id;
  if coalesce(auth.role(),'') <> 'service_role' and (auth.uid() is null or opportunity_owner is distinct from auth.uid()) then
   raise exception 'Only the opportunity owner can review applications.' using errcode='42501';
  end if;
 else
  if coalesce(auth.role(),'') <> 'service_role' and (auth.uid() is null or new.athlete_id is distinct from auth.uid()) then
   raise exception 'Applications belong to the signed-in athlete.' using errcode='42501';
  end if;
  select o.status into opportunity_status from public.opportunities o where o.id=new.opportunity_id for share;
  if opportunity_status is distinct from 'open' or new.status is distinct from 'submitted' then
   raise exception 'Applications require an open opportunity and initial submitted status.' using errcode='42501';
  end if;
 end if;
 return new;
end;
$fn$;
revoke all on function app_private.enforce_application_state() from public, anon, authenticated;
drop trigger if exists enforce_application_state on public.opportunity_applications;
create trigger enforce_application_state before insert or update on public.opportunity_applications
for each row execute function app_private.enforce_application_state();
commit;
