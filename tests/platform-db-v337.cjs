const {PGlite}=require('@electric-sql/pglite'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const db=new PGlite();
 const run=async(s,args=[])=> (await db.query(s,args)).rows[0]?.j;
 try{
 await db.exec("create role service_role;create role anon;create role authenticated;create table hc_auth_users(username text,default_role text,is_global_admin bool,active bool);create table hc_auth_sessions(username text,token_hash text,created_at timestamptz default now(),expires_at timestamptz default now()+interval '1 hour');create table hc_auth_institutions(id text,active bool,setup_password_hash text,data_institution_id text);create table hc_auth_memberships(username text,institution_id text,role text,active bool);create table hc_seed_sessions(token_hash text,institution_id text,expires_at timestamptz,last_seen_at timestamptz);create table hc_seed_devices(token_hash text,institution_id text,revoked_at timestamptz,last_seen_at timestamptz);create table hc_sync_sessions(auth_token_hash text,actor_kind text,institution_id text,username text)");
 await db.exec("begin;"+fs.readFileSync('supabase/migrations/20261223182300_hospitalito_v337_access.sql','utf8')+'commit;');
 await db.exec("insert into hc_auth_users values('alice','admin',false,true),('bob','admin',false,true),('client','cliente',false,true),('platform','superadmin',true,true);insert into hc_auth_sessions(username,token_hash) values('alice','a'),('alice','a2'),('bob','b'),('client','c'),('platform','p');insert into hc_auth_institutions values('A',true,'aa','dataA'),('B',true,'bb','dataB'),('C',true,'cc','dataC');insert into hc_auth_memberships values('alice','A','admin',true),('bob','B','admin',true);set role service_role;");
 const link=(t,i,seed,prior=null)=>run("select public.hc337_link($1,$2,$3,$4,$5,$6,'PC') j",[t,i,i.toLowerCase().repeat(2),prior,'device'+seed,seed]);
 const api=(t,op,x={})=>run("select public.hc337_personal($1,$2,$3::jsonb) j",[t,op,JSON.stringify(x)]);
 const day=new Date().toISOString().slice(0,10);
 const h=t=>api(t,'history',{zone:'UTC',unit:'day',from:day,to:day,page:0});
 assert.equal(await link('c','A','x'),null);assert.equal(await link('a','B','x'),null);assert.equal(await link('invalid','A','x'),null);
 assert.equal((await link('p','C','seedC')).actor,'platform');assert.equal((await link('a','A','seedA')).actor,'alice');assert.equal((await link('b','B','seedB')).actor,'bob');
 assert.equal(await link('a','A','reused','deviceseedB'),null);
 assert.equal((await link('a','A','relinked','deviceseedA')).actor,'alice');
 await api('a','label',{agent:'Móvil · Chrome'});await api('','failed',{actor:'alice'});
 assert.equal((await h('a')).series[0].failures,1);assert.equal((await h('seedA')).series[0].logins,2);
 assert.equal((await h('c')).events.length,1);assert.equal((await h('b')).events.length,1);
 const id=(await api('a','sessions')).sessions.find(x=>!x.current).id;
 assert.equal(await api('b','revoke',{id}),null);assert((await api('a','revoke',{id})).closed);assert.equal(await h('a2'),null);
 assert((await api('c','logout')).closed);assert.equal(await h('c'),null);
 assert.equal(await run("select hc337_limit('k',1) j"),true);assert.equal(await run("select hc337_limit('k',1) j"),false);
 await db.exec("reset role;update hc_auth_institutions set setup_password_hash='new' where id='A';set role service_role;");
 assert.equal(await h('seedA'),null);assert.equal(await h('relinked'),null);assert.equal(await link('a','A','retry','deviceseedA'),null);assert.equal((await h('seedB')).events.length,1);
 await db.exec('reset role;set role anon');await assert.rejects(h('b'),/permission denied/);
 await db.exec('reset role;set role authenticated');await assert.rejects(db.query('select * from hc337live.events'),/permission denied/);
 await db.exec('reset role;'+fs.readFileSync('v337/rollback.sql','utf8'));
 console.log('PASS binding, restore, no account crossover, rotation, revoke, login events, failed attribution, RLS, rollback')
 }finally{await db.close()}
})().catch(e=>{console.error(e.message,e.where);process.exitCode=1})
