-- Apply after billing.sql and flow-budget.sql.
alter table public.jobs add column if not exists outbound jsonb,
  add column if not exists attempted_at timestamptz,
  add column if not exists failures jsonb not null default '[]';

create or replace function public.retry_failed_delivery(target uuid, owner_id uuid, expected_revision int, attempts jsonb)
returns integer language plpgsql as $$
declare event_data jsonb; current_revision int; item jsonb; j public.jobs%rowtype;
  contact jsonb; destination text; retried int := 0;
begin
  select data,revision into event_data,current_revision from public.weddings
    where id=target and owner=owner_id for update;
  if not found or current_revision<>expected_revision then raise exception 'Refresh event'; end if;
  if not exists(select 1 from public.purchases where wedding=target and paid) then raise exception 'Payment required'; end if;
  for item in select value from jsonb_array_elements(attempts) order by (value->>'id')::bigint loop
    select * into j from public.jobs where wedding=target and id=(item->>'id')::bigint for update;
    if not found or j.guest::text<>item->>'guest' or j.state<>'failed' or j.due<>(item->>'due')::timestamptz then continue; end if;
    select value into contact from jsonb_array_elements(event_data->'guests') where value->>'id'=j.guest::text;
    destination := contact->>'phone';
    if destination is null or destination<>item->>'phone' or contact->>'status'='Declinado'
      or ((j.kind='receipt' or j.kind like 'count:%') and destination<>j.phone)
      or exists(select 1 from public.optouts where phone in (j.phone,destination)) then continue; end if;
    update public.jobs set failures=failures || jsonb_build_array(jsonb_build_object(
      'due',due,'phone',phone,'detail',detail,'attempted_at',attempted_at,'meta_id',meta_id)),
      state='queued',due=clock_timestamp(),phone=destination,detail=null,meta_id=null,budget_reserved=false
      where id=j.id;
    update public.jobs set phone=destination where wedding=target and guest=j.guest and state='queued' and phone=j.phone;
    retried := retried+1;
  end loop;
  return retried;
end $$;
revoke all on function public.retry_failed_delivery(uuid,uuid,int,jsonb) from public,anon,authenticated;
grant execute on function public.retry_failed_delivery(uuid,uuid,int,jsonb) to service_role;
