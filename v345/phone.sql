-- Independent of open institutional conferences. Only transient WebRTC descriptions.
create table hc341.phone345 (
 id uuid primary key,site text not null references public.hc_auth_institutions(id) on delete cascade,
 caller text not null,callee text not null,origin text not null,answerer text,
 caller_name text not null,video boolean not null,offer text not null,answer text,
 expires timestamptz not null,caller_seen timestamptz not null default now(),callee_seen timestamptz,
 check(caller<>callee)
);
create index phone345_exp on hc341.phone345(expires);
create index phone345_dest on hc341.phone345(site,callee);
create index phone345_src on hc341.phone345(site,caller);
alter table hc341.phone345 enable row level security;
revoke all on hc341.phone345 from public,anon,authenticated;

create function public.hc345_phone(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 sid text:=args->>'site'; me text; who text; binding text; target text:=args->>'peer';
 row345 hc341.phone345%rowtype; cid uuid; outgoing boolean;
begin
 if not exists(select from public.hc_auth_institutions where id=sid and active) then return null;end if;
 if args?'visit' then
   if not exists(select from hc341.visits where digest=args->>'visit' and expires>now())
    or not exists(select from hc341.devices where site=sid and digest=args->>'device') then return null;end if;
   me:='admin';who:='ADMIN';binding:=args->>'visit';
 else
   select u.username,coalesce(nullif(u.name,''),u.username) into me,who
    from public.hc_auth_sessions s join public.hc_auth_users u using(username)
    join public.hc_auth_memberships m using(username)
    where s.token_hash=args->>'token' and s.expires_at>now() and u.active and m.active and m.institution_id=sid
    and not u.is_global_admin and u.default_role<>'cliente' and u.username<>'admin'
    and not exists(select from hc341.enrolment e where e.username=u.username and e.proof is not null);
   if not found then return null;end if;
   binding:=args->>'token';
 end if;
 if op='config' then return jsonb_build_object('allowed',true);end if;
 if op='feed' and me<>'admin' and target in ('','admin') then
  return jsonb_build_object('messages',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at,x.id) from (
   select id,created_at,sender_name,body,sender_key='user:'||me as mine from public.hc_collab_messages
   where institution_id=sid and ((target='' and room_type='global' and room_key='global:'||sid)
    or (target='admin' and room_type='seed_direct' and room_key='direct:'||sid||':seed:'||sid||'|user:'||me
    and ((sender_key='seed:'||sid and recipient_key='user:'||me) or (sender_key='user:'||me and recipient_key='seed:'||sid))))
   order by created_at desc,id desc limit 100) x),'[]'::jsonb));
 end if;
 if op='ring' then
   delete from hc341.phone345 where expires<=now() and site=sid;
   select * into row345 from hc341.phone345 where site=sid and callee=me and answer is null and expires>now() order by expires limit 1;
   if not found then return '{}'::jsonb;end if;
   return jsonb_build_object('id',row345.id,'name',row345.caller_name,'video',row345.video);
 end if;
 cid:=(args->>'id')::uuid;
 if cid is null then return null;end if;
 if op='dial' then
   if target is null or target=me or length(coalesce(args->>'sdp','')) not between 10 and 100000 then return null;end if;
   if target='admin' then
     if not exists(select from hc341.devices where site=sid) then return null;end if;
   elsif not exists(select from public.hc_auth_memberships m join public.hc_auth_users u using(username)
    where m.institution_id=sid and m.username=target and m.active and u.active and not u.is_global_admin and u.default_role<>'cliente'
    and not exists(select from hc341.enrolment e where e.username=u.username and e.proof is not null)) then return null;
   end if;
   perform pg_advisory_xact_lock(hashtext('phone345'),hashtext(sid));
   delete from hc341.phone345 where expires<=now();
   if exists(select from hc341.phone345 where site=sid and (caller in (me,target) or callee in (me,target))) then return jsonb_build_object('busy',true);end if;
   insert into hc341.phone345(id,site,caller,callee,origin,caller_name,video,offer,expires)
   values(cid,sid,me,target,binding,who,args->>'video'='true',args->>'sdp',now()+interval '55 seconds');
   return jsonb_build_object('id',cid);
 end if;
 select * into row345 from hc341.phone345 where site=sid and id=cid and me in (caller,callee) and expires>now() for update;
 if not found then return jsonb_build_object('ended',true);end if;
 outgoing:=me=row345.caller;
 if (outgoing and binding<>row345.origin) or (not outgoing and row345.answerer is not null and binding<>row345.answerer) then return jsonb_build_object('ended',true);end if;
 if op='hangup' then
   delete from hc341.phone345 where id=cid;return jsonb_build_object('ended',true);
 elsif op='offer' and not outgoing and row345.answer is null then
   return jsonb_build_object('sdp',row345.offer);
 elsif op='answer' and not outgoing and row345.answer is null and length(args->>'sdp') between 10 and 100000 then
   update hc341.phone345 set answer=args->>'sdp',answerer=binding,callee_seen=now(),expires=now()+interval '45 seconds' where id=cid;
   return jsonb_build_object('accepted',true);
 elsif op='pulse' then
   if row345.answer is not null and least(row345.caller_seen,row345.callee_seen)<now()-interval '40 seconds' then
     delete from hc341.phone345 where id=cid;return jsonb_build_object('ended',true);
   end if;
   update hc341.phone345 set caller_seen=case when outgoing then now() else caller_seen end,
    callee_seen=case when not outgoing then now() else callee_seen end,
    expires=case when answer is null then expires else now()+interval '45 seconds' end where id=cid;
   return jsonb_build_object('sdp',case when outgoing and coalesce(args->>'waiting','')='true' then row345.answer end);
 end if;
 return null;
end$$;
revoke all on function public.hc345_phone(text,jsonb) from public,anon,authenticated;
grant execute on function public.hc345_phone(text,jsonb) to service_role;
