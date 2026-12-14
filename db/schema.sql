create table public.weddings (
 id uuid primary key, owner uuid not null references auth.users on delete cascade,
 data jsonb not null, revision integer not null default 0, created_at timestamptz default now()
);
alter table public.weddings enable row level security;
create policy owner_access on public.weddings for all to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
create table public.jobs (
 id bigint generated always as identity primary key, wedding uuid references public.weddings(id) on delete cascade,
 guest uuid not null, phone text not null, kind text not null, due timestamptz not null,
 state text not null default 'queued', meta_id text unique, detail text, unique(wedding,guest,kind)
);
create index due_jobs on public.jobs(due) where state='queued';
create index phone_jobs on public.jobs(phone);
create table public.optouts(phone text primary key);
create table public.receipts(id text primary key, received_at timestamptz default now(), review_reason text);
alter table public.jobs enable row level security;
alter table public.optouts enable row level security;
alter table public.receipts enable row level security;
revoke all on public.jobs, public.optouts, public.receipts from public,anon,authenticated;
create function public.claim_jobs() returns setof public.jobs language sql as $$
 update public.jobs set state='processing' where id in
 (select id from public.jobs where state='queued' and due<=now() order by due,id limit 30 for update skip locked)
 returning *
$$;
create or replace function public.record_reply(msg text, sender text, reply text, context_id text, received timestamptz) returns void language plpgsql as $
declare target record; w jsonb; gs jsonb; g jsonb; ix integer; n integer; status text; choices integer;
begin
 insert into public.receipts(id) values(msg) on conflict do nothing;
 if not found then return; end if;
 if lower(trim(reply)) in ('stop','baja','cancelar mensajes','no más mensajes') then
 insert into public.optouts values(sender) on conflict do nothing;
 update public.jobs set state='skipped', detail='Opt-out' where phone=sender and state='queued'; return;
 end if;
 select count(*) into choices from (select distinct j.wedding,j.guest from public.jobs j join public.weddings b on b.id=j.wedding where j.phone=sender and j.meta_id is not null and
 (case when context_id is not null then j.meta_id=context_id else (b.data->>'date')::date>=current_date end)) q;
 if choices<>1 then update public.receipts set review_reason='Unmatched or ambiguous sender' where id=msg; return; end if;
 select j.wedding,j.guest into target from public.jobs j join public.weddings b on b.id=j.wedding where j.phone=sender and j.meta_id is not null and
 (case when context_id is not null then j.meta_id=context_id else (b.data->>'date')::date>=current_date end) limit 1;
 select data into w from public.weddings where id=target.wedding for update;
 gs:=w->'guests'; select (ord-1)::int,el into ix,g from jsonb_array_elements(gs) with ordinality t(el,ord) where el->>'id'=target.guest::text;
 if g is null or received < coalesce((g->>'lastReplyAt')::timestamptz,'epoch') then return; end if;
 if g->>'status'='Confirmado' and exists(select 1 from public.jobs j where j.meta_id=context_id and j.phone=sender and (to_jsonb(j)->'outbound' #>> '{interactive,type}')='list') then
 update public.receipts set review_reason='Typed reply to preference list' where id=msg;
 g:=g||jsonb_build_object('lastReply',left(reply,1500),'lastReplyAt',received,'preferenceNote',left(reply,1500));
 update public.weddings set data=jsonb_set(w,array['guests',ix::text],g),revision=revision+1 where id=target.wedding;
 return;
 end if;
 if trim(reply) ~ '^[0-9]{1,3}
revoke all on function public.claim_jobs(),public.record_reply(text,text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.claim_jobs(),public.record_reply(text,text,text,text,timestamptz) to service_role;

-- Reserve an outbound slot immediately before the provider request.
alter table public.jobs add column if not exists budget_reserved boolean not null default false;
create or replace function public.reserve_flow_send(job_id bigint) returns boolean language plpgsql as $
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
end $;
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
end $;
revoke all on function public.reserve_flow_send(bigint) from public,anon,authenticated;
grant execute on function public.reserve_flow_send(bigint) to service_role;

    and (budget_reserved or meta_id is not null or state in ('accepted','sent','delivered','read','uncertain'));
  if used>=cap then return false; end if;
  update public.jobs set budget_reserved=true where id=job_id;
  return true;
end $;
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
end $;
revoke all on function public.reserve_flow_send(bigint) from public,anon,authenticated;
grant execute on function public.reserve_flow_send(bigint) to service_role;
 then n:=trim(reply)::integer;
 elsif lower(trim(reply)) in ('sí','si') then
 if (g->>'seats')::integer=1 then n:=1;
 else
 g:=g||jsonb_build_object('awaitingCount',true,'confirmed',0,'status','Pendiente');
 insert into public.jobs(wedding,guest,phone,kind,due) values(target.wedding,target.guest,sender,'count:'||msg,now());
 end if;
 elsif lower(trim(reply)) in ('no','no asistiré','no asistire') then n:=0;
 end if;
 if n between 0 and (g->>'seats')::integer then status:=case when n=0 then 'Declinado' else 'Confirmado' end;
 g:=g||jsonb_build_object('status',status,'confirmed',n,'awaitingCount',false);
 if n>0 then
 insert into public.jobs(wedding,guest,phone,kind,due) values(target.wedding,target.guest,sender,'receipt',now()) on conflict do nothing;
 end if;
 elsif reply ~* '^\s*(alimentación|alimentacion|dieta):\s*\S' then
 g:=g||jsonb_build_object('diet',left(trim(regexp_replace(reply,'^[^:]+:','')),300));
 elsif reply ~* '^\s*transporte:\s*\S' then
 g:=g||jsonb_build_object('ride',left(trim(regexp_replace(reply,'^[^:]+:','')),300));
 elsif g->>'status'='Confirmado' and lower(trim(reply)) not in ('sí','si') then
 update public.receipts set review_reason='Unstructured guest reply' where id=msg;
 g:=g||jsonb_build_object('preferenceNote',left(reply,1500));
 elsif lower(trim(reply)) not in ('sí','si') then g:=g||jsonb_build_object('status','Revisar','awaitingCount',false); end if;
 g:=g||jsonb_build_object('lastReply',left(reply,1500),'lastReplyAt',received);
 update public.weddings set data=jsonb_set(w,array['guests',ix::text],g),revision=revision+1 where id=target.wedding;
end $;
revoke all on function public.claim_jobs(),public.record_reply(text,text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.claim_jobs(),public.record_reply(text,text,text,text,timestamptz) to service_role;

-- Reserve an outbound slot immediately before the provider request.
alter table public.jobs add column if not exists budget_reserved boolean not null default false;
create or replace function public.reserve_flow_send(job_id bigint) returns boolean language plpgsql as $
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
end $;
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
end $;
revoke all on function public.reserve_flow_send(bigint) from public,anon,authenticated;
grant execute on function public.reserve_flow_send(bigint) to service_role;

    and (budget_reserved or meta_id is not null or state in ('accepted','sent','delivered','read','uncertain'));
  if used>=cap then return false; end if;
  update public.jobs set budget_reserved=true where id=job_id;
  return true;
end $;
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
end $;
revoke all on function public.reserve_flow_send(bigint) from public,anon,authenticated;
grant execute on function public.reserve_flow_send(bigint) to service_role;

-- Apply after db/delivery-monitor.sql.
create or replace function public.record_guest_choice(msg text,sender text,reply text,context_id text,received timestamptz)
returns void language plpgsql as $$
declare
 j public.jobs%rowtype; w jsonb; g jsonb; ix int; seat int; category text; label text;
 answers jsonb; person jsonb; field text; notes text; summary text; previous_summary text;
begin
 insert into public.receipts(id) values(msg) on conflict do nothing;
 if not found then return; end if;
 select * into j from public.jobs where meta_id=context_id and phone=sender;
 if found and (j.kind='receipt' or j.kind ~ '^preferences:[0-9]+$') then
   select item->>'title' into label from jsonb_array_elements(j.outbound #> '{interactive,action,sections}') section,
     jsonb_array_elements(section->'rows') item where item->>'id'=reply;
 end if;
 if label is null or reply !~ '^pref:[1-9][0-9]*:(next|(food|meal|diet|ride)\.[a-z]+)$' then
   update public.receipts set review_reason='Unmatched preference selection' where id=msg;
   return;
 end if;
 select data into w from public.weddings where id=j.wedding for update;
 select (ord-1)::int,el into ix,g from jsonb_array_elements(w->'guests') with ordinality t(el,ord) where el->>'id'=j.guest::text;
 seat:=split_part(reply,':',2)::int;
 if g is null or g->>'phone' is distinct from sender or g->>'status' is distinct from 'Confirmado'
   or seat>coalesce((g->>'confirmed')::int,0) then return; end if;
 category:=split_part(split_part(reply,':',3),'.',1);
 if category in ('food','next') and seat<(g->>'confirmed')::int then
     insert into public.jobs(wedding,guest,phone,kind,due) values(j.wedding,j.guest,sender,'preferences:'||(seat+1),now()) on conflict do nothing;
 end if;
 if category<>'next' then
   if category='food' then category:='diet'; end if;
   answers:=coalesce(g->'guestChoices','{}'::jsonb);
   person:=coalesce(answers->(seat::text),'{}'::jsonb);
   if (person->>(category||'At'))::timestamptz>received then return; end if;
   person:=person||jsonb_build_object(category,label,category||'At',received);
   answers:=answers||jsonb_build_object(seat::text,person);
   field:=case when category='ride' then 'ride' else 'diet' end;
   select string_agg('Persona '||key||': '||line,'; ' order by key::int) into summary from (
     select key,case when field='ride' then value->>'ride' else concat_ws(' · ',value->>'diet',value->>'meal') end as line from jsonb_each(answers)
   ) t where nullif(line,'') is not null;
   previous_summary:=g->>(field||'ChoiceSummary');
   notes:=coalesce(g->>field,'');
   if previous_summary is not null and right(notes,length(previous_summary))=previous_summary then
     notes:=rtrim(left(notes,length(notes)-length(previous_summary)),E'\n');
   end if;
   g:=g||jsonb_build_object('guestChoices',answers,field,concat_ws(E'\n',nullif(notes,''),summary),field||'ChoiceSummary',summary);
 end if;
 if received>=coalesce((g->>'lastReplyAt')::timestamptz,'epoch') then
   g:=g||jsonb_build_object('lastReply',label,'lastReplyAt',received);
 end if;
 update public.weddings set data=jsonb_set(w,array['guests',ix::text],g),revision=revision+1 where id=j.wedding;
end $$;
revoke all on function public.record_guest_choice(text,text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.record_guest_choice(text,text,text,text,timestamptz) to service_role;
