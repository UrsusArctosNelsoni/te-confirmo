create table public.purchases(wedding uuid primary key references public.weddings(id) on delete cascade,session_id text unique not null,capacity integer not null check(capacity>0),total integer not null check(total>0),paid boolean not null default false);
alter table public.purchases enable row level security;
revoke all on public.purchases from public,anon,authenticated;


create function public.schedule_wedding(target uuid, expected_revision int, scheduled jsonb) returns int language plpgsql as $$
declare bought integer; used integer; inserted integer; current_revision integer;
begin
 select capacity into bought from public.purchases where wedding=target and paid for update;
 if bought is null then raise exception 'Payment required'; end if;
 select revision into current_revision from public.weddings where id=target for update;
 if current_revision is distinct from expected_revision then raise exception 'Wedding changed'; end if;
 select count(*) into used from (select phone from public.jobs where wedding=target union select x->>'phone' from jsonb_array_elements(scheduled) x) q;
 if used>bought then raise exception 'Package capacity exceeded'; end if;
 insert into public.jobs(wedding,guest,phone,kind,due) select target,(x->>'guest')::uuid,x->>'phone',x->>'kind',(x->>'due')::timestamptz from jsonb_array_elements(scheduled) x
 on conflict(wedding,guest,kind) do nothing;
 get diagnostics inserted=row_count;
 return inserted;
end $$;
revoke all on function public.schedule_wedding(uuid,int,jsonb) from public,anon,authenticated;
grant execute on function public.schedule_wedding(uuid,int,jsonb) to service_role;
