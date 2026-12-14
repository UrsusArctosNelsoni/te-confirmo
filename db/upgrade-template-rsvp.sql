create or replace function public.record_reply(msg text, sender text, reply text, context_id text, received timestamptz) returns void language plpgsql as $$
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
 if trim(reply) ~ '^[0-9]{1,3}$' then n:=trim(reply)::integer;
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
end $$;
