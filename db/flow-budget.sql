-- Reserve an outbound slot immediately before the provider request.
alter table public.jobs add column if not exists budget_reserved boolean not null default false;
create or replace function public.reserve_flow_send(job_id bigint) returns boolean language plpgsql as $$
declare j public.jobs%rowtype; event_data jsonb; used integer; cap integer;
begin
  select * into j from public.jobs where id=job_id for update;
  if not found or j.state<>'processing' or j.budget_reserved then return false; end if;
  -- A guest opens a companion page explicitly. The thank-you still consumes a flow slot.
  if j.kind ~ '^preferences:[0-9]+_xact_lock(hashtextextended(j.wedding::text || ':' || j.phone, 0));
  select data into event_data from public.weddings where id=j.wedding;
  cap := greatest(2,least(5,coalesce((event_data->>'flowLimit')::integer,5)));
  select count(*) into used from public.jobs where wedding=j.wedding and phone=j.phone and kind !~ '^preferences:[0-9]+
    and (budget_reserved or meta_id is not null or state in ('accepted','sent','delivered','read','uncertain'));
  if used>=cap then return false; end if;
  update public.jobs set budget_reserved=true where id=job_id;
  return true;
end $$;
revoke all on function public.reserve_flow_send(bigint) from public,anon,authenticated;
grant execute on function public.reserve_flow_send(bigint) to service_role;
 then return true; end if;
  perform pg_advisory_xact_lock(hashtextextended(j.wedding::text || ':' || j.phone, 0));
  select data into event_data from public.weddings where id=j.wedding;
  cap := greatest(2,least(5,coalesce((event_data->>'flowLimit')::integer,5)));
  select count(*) into used from public.jobs where wedding=j.wedding and phone=j.phone
    and (budget_reserved or meta_id is not null or state in ('accepted','sent','delivered','read','uncertain'));
  if used>=cap then return false; end if;
  update public.jobs set budget_reserved=true where id=job_id;
  return true;
end $$;
revoke all on function public.reserve_flow_send(bigint) from public,anon,authenticated;
grant execute on function public.reserve_flow_send(bigint) to service_role;

    and (budget_reserved or meta_id is not null or state in ('accepted','sent','delivered','read','uncertain'));
  if used>=cap then return false; end if;
  update public.jobs set budget_reserved=true where id=job_id;
  return true;
end $$;
revoke all on function public.reserve_flow_send(bigint) from public,anon,authenticated;
grant execute on function public.reserve_flow_send(bigint) to service_role;
 then return true; end if;
  perform pg_advisory_xact_lock(hashtextextended(j.wedding::text || ':' || j.phone, 0));
  select data into event_data from public.weddings where id=j.wedding;
  cap := greatest(2,least(5,coalesce((event_data->>'flowLimit')::integer,5)));
  select count(*) into used from public.jobs where wedding=j.wedding and phone=j.phone
    and (budget_reserved or meta_id is not null or state in ('accepted','sent','delivered','read','uncertain'));
  if used>=cap then return false; end if;
  update public.jobs set budget_reserved=true where id=job_id;
  return true;
end $$;
revoke all on function public.reserve_flow_send(bigint) from public,anon,authenticated;
grant execute on function public.reserve_flow_send(bigint) to service_role;
