-- Apply after schema.sql. Existing accounts choose their role on next sign-in.
create or replace function public.guard_wedding_role() returns trigger
language plpgsql security definer set search_path = '' as $$
declare profile text;
begin
  select raw_user_meta_data->>'teConfirmoRole' into profile
    from auth.users where id = new.owner for update;
  if profile = 'individual' and exists (
    select 1 from public.weddings where owner = new.owner and id <> new.id
  ) then
    raise exception 'El perfil individual ya tiene una boda.';
  end if;
  return new;
end $$;

create or replace function public.guard_role_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_user_meta_data->>'teConfirmoRole' = 'individual' and exists (
    select 1 from public.weddings where owner = new.id offset 1
  ) then
    raise exception 'Esta cuenta administra varias bodas.';
  end if;
  return new;
end $$;

revoke all on function public.guard_wedding_role(), public.guard_role_change() from public;
drop trigger if exists check_wedding_role on public.weddings;
create trigger check_wedding_role before insert or update of owner on public.weddings
  for each row execute function public.guard_wedding_role();
drop trigger if exists check_role_change on auth.users;
create trigger check_role_change before update of raw_user_meta_data on auth.users
  for each row when (old.raw_user_meta_data->>'teConfirmoRole' is distinct from new.raw_user_meta_data->>'teConfirmoRole')
  execute function public.guard_role_change();
