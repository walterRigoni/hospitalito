const {PGlite}=require('@electric-sql/pglite'),{stripTypeScriptTypes}=require('node:module'),{readFileSync:read}=require('node:fs'),assert=require('node:assert/strict'),cryptoNode=require('node:crypto');
(async()=>{
const pg=new PGlite();
const key=()=>cryptoNode.randomBytes(32).toString('hex'),salt=key(),digest=p=>cryptoNode.pbkdf2Sync(p,Buffer.from(salt,'hex'),210000,32,'sha256').toString('hex');
const token=key(),personal=key(),entry=key(),hash=p=>cryptoNode.createHash('sha256').update(p).digest('hex');
await pg.exec(`create role anon;create role authenticated;create role service_role;
create table hc_auth_institutions(id text primary key,data_institution_id text,name text,display_name text,description text,active boolean,legacy_migrated boolean,created_by text,setup_password_salt text,setup_password_hash text,setup_password_iterations int,updated_at timestamptz,logo_data text);
create table hc_auth_sessions(token_hash text,username text,expires_at timestamptz);
create table hc_auth_users(username text,active boolean,is_global_admin boolean,password_salt text,password_hash text,password_iterations int);
create table hc_state(institution_id text,bucket text,record_id text,revision bigint default 1,deleted boolean,payload jsonb,sort_index int,writer text,primary key(institution_id,bucket,record_id));
create function touch() returns trigger language plpgsql as $$ begin new.revision=old.revision+1;return new;end$$;create trigger touch before update on hc_state for each row execute function touch();`);
await pg.exec(read('v341/setup.sql','utf8'));
await pg.query('insert into hc341.gate values(true,$1,$2)',[salt,digest(entry)]);
await pg.query("insert into hc_auth_sessions values($1,'manager',now()+interval '1 day')",[hash(token)]);
await pg.query("insert into hc_auth_users values('manager',true,true,$1,$2,210000)",[salt,digest(personal)]);
for(const r of ['anon','authenticated'])assert.equal((await pg.query("select has_function_privilege($1,'public.hc341_setup(text,jsonb)','execute') as allowed",[r])).rows[0].allowed,false);
await pg.exec(`alter table hc_auth_users add primary key(username),add column name text,add column login_alias text,add column professional_registration jsonb,add column profile jsonb,add column default_role text,add column legacy_migrated boolean,add column must_change_password boolean;
create table hc_auth_memberships(username text references hc_auth_users(username),institution_id text references hc_auth_institutions(id),role text,active boolean,updated_at timestamptz,primary key(username,institution_id));
insert into hc_auth_users(username,name,active,is_global_admin,default_role,professional_registration) values('doctor@fixture.invalid','Demo',true,false,'medico','{"cuil":"20123456789","role":"medico"}'),('patient','Portal',true,false,'cliente',null),('disabled','Inactivo',false,false,'medico',null);
`);
await pg.exec(read('v342/users.sql','utf8'));
for(const role of ['anon','authenticated'])assert.equal((await pg.query("select has_function_privilege($1,'public.hc342_staff(text,jsonb)','execute') as allowed",[role])).rows[0].allowed,false);
await pg.exec("alter table hc_auth_sessions add last_seen_at timestamptz;alter table hc_auth_users add updated_at timestamptz;create table hc_seed_sessions(token_hash text,institution_id text,expires_at timestamptz,last_seen_at timestamptz);create table hc_sync_sessions(auth_institution_id text,username text);create table hc_portal_verifications(institution_id text,username text,status text)");
await pg.exec(read('v343/access.sql','utf8'));
for(const role of ['anon','authenticated'])assert.equal((await pg.query("select has_function_privilege($1,'public.hc343_access(text,jsonb)','execute') as allowed",[role])).rows[0].allowed,false);
await pg.exec("create table hc_collab_messages(id uuid default gen_random_uuid(),institution_id text,sender text,sender_name text,body text,room_type text,room_key text,sender_key text,recipient_key text,client_id uuid,created_at timestamptz default now(),unique(institution_id,sender,client_id));create table hc_notifications(username text,kind text,title text,body text,payload jsonb,institution_id text)");
await pg.exec(read('v344/workspace.sql','utf8'));await pg.exec(read('v345/phone.sql','utf8'));
for(const role of ['anon','authenticated'])assert.equal((await pg.query("select has_function_privilege($1,'public.hc344_workspace(text,jsonb)','execute') as allowed",[role])).rows[0].allowed,false);
await pg.exec(read('v346/support.sql','utf8'));await pg.exec(read('v347/support.sql','utf8'));let allow=true;
const fake={
 async rpc(fn,b){
  if(fn==='hc337_limit')return {data:allow};
  assert.ok(['hc341_setup','hc342_staff','hc343_access','hc344_workspace','hc344_session','hc345_phone','hc346_support','hc347_social','hc354_bridge','hc355_pilot'].includes(fn));
  return {data:(await pg.query('select public.'+fn+'($1,$2::jsonb) as result',[b.op,JSON.stringify(b.args)])).rows[0].result}
 },
 from(table){let fields,sql,args;return {select(f){fields=f;return this},eq(k,v){sql=k+'=$1';args=[v];return this},ilike(k,v){sql=k+' ilike $1';args=[v];return this},async limit(){return {data:(await pg.query('select '+fields+' from '+table+' where '+sql+' limit 2',args)).rows}},async maybeSingle(){return {data:(await this.limit()).data[0]}}}}
};
let handler;const sites={};
const src=read('supabase/functions/hospitalito-setup/index.ts','utf8').replace(/^import .*$/m,'').replace('}catch{return reply({ok:false,error:', '}catch(e){throw e;return reply({ok:false,error:');
let enabled=true;
new Function('Deno','createClient',stripTypeScriptTypes(src))({env:{get:k=>k==='HC355_SITES'&&enabled?'["a","b"]':k==='HC354_SITES'?JSON.stringify(sites):k.endsWith('KEYS')?'{"default":"fixture"}':'x'.repeat(64)},serve:h=>handler=h},()=>fake);
async function run(action,args={},status=200){
 const r=await handler(new Request('https://example.invalid',{method:'POST',headers:{apikey:'fixture'},body:JSON.stringify({action,...args})}));
 const data=await r.json();assert.equal(r.status,status,action+' '+r.status+' '+data.error);
 assert.ok(!/hash|salt|digest|sealed|password|iterations/i.test(JSON.stringify(Object.keys(data.institution||data))));
 return data
}
await pg.exec(read('v354/bridge.sql','utf8'));
await pg.exec(read('v355/pilot.sql','utf8'));let clock=Date.now();
const {openBridge}=await import('../v355/servidor.mjs');
const {mkdtempSync,rmSync}=require('node:fs'),tmp=mkdtempSync(require('node:os').tmpdir()+'/pilot354-');
let lost=false,offline=false,n=0;
const api='https://pilot.invalid';
const connect=site=>openBridge(tmp+'/'+site+'.sqlite',site,api,'sb_publishable_fixture',async(url,opt)=>{
 assert.equal(url,api+'/functions/v1/hospitalito-setup');
 const body=JSON.parse(opt.body);n++;
 assert(Object.keys(body).every(k=>['action','agent','site','code','task','seq','install','protocol','revision','drained','batch','generation'].includes(k)));
 if(offline)throw Error('offline');
 const res=await handler(new Request(url,{...opt,headers:{apikey:'fixture'}}));
 if(lost)throw Error('lost');
 return res
},true,()=>clock);
const rpc=async(task,auth,args={},status=200)=>(await run('bridge354',{...auth,task,...args},status)).state;
for(const role of ['anon','authenticated']){
 const {rows:[row]}=await pg.query("select has_function_privilege($1,'public.hc355_pilot(text,jsonb)','execute') or has_table_privilege($1,'hc341.practice355','select') as allowed",[role]);
 assert.equal(row.allowed,false)
}
const pass=key();
for(const id of ['a','b','c'])await run('create',{id,name:'Centro '+id,institutionPassword:pass,token});
async function bind(site){
 const {visit}=await run('enter',{password:entry});
 const {device}=await run('bind',{visit,name:site,password:pass});
 return {visit,device,site}
}
const A=await bind('a'),B=await bind('b'),C=await bind('c');
let a=connect('a'),b=connect('b');
await rpc('status',A,{},403);assert.equal((await run('workspace-profile',A)).bridge354,undefined);
sites.a=a.fingerprint;sites.b=b.fingerprint;
assert((await run('workspace-profile',A)).bridge354);
await rpc('offer',{site:'a',agent:key(),install:key(),code:'ABCD2345ABCD'},{},403);
await rpc('status',A,{site:'b'},403);await rpc('status',A,{visit:B.visit},403);
await rpc('status',{site:'a',token},{},403);
const {startDesk}=await import('../v355/desk.mjs');
const browser=await require('playwright').chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
let desk;
try{
 const width=390;
  const p=await browser.newPage({viewport:{width,height:890},serviceWorkers:'block',isMobile:width<600,hasTouch:width<600});
  p.setDefaultTimeout(9000);
  const errors=[],ops=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.dismiss());
  await p.route('**/*',async route=>{
   const req=route.request();
   if(req.url()==='https://test.invalid/')return route.fulfill({path:'index.html'});
   if(req.url().endsWith('/hospitalito-setup')&&req.method()==='POST'){
    const body=req.postDataJSON();ops.push(body.action);
    const res=await handler(new Request(req.url(),{method:'POST',headers:{apikey:'fixture'},body:JSON.stringify(body)}));
    return route.fulfill({status:res.status,json:await res.json()})
   }
   if(req.resourceType()==='script')return route.fulfill({body:'',contentType:'text/javascript'});
   return route.fulfill({json:{ok:true}})
  });
  await p.goto('https://test.invalid/');
  await p.fill('#loginUser','admin');await p.fill('#loginPass',entry);await p.press('#loginPass','Enter');
  const s=p.locator('#seed342');await s.waitFor();
  assert.equal(await s.locator('.server354').count(),0);
  await s.locator('input[name=site]').fill('a');await s.locator('input[name=password]').fill(pass);await s.locator('form button.primary').click();
  const pane=p.locator('.server354');
  await pane.waitFor();await p.waitForTimeout(400);
  assert.equal(ops.filter(x=>x==='bridge354').length,0);
  await pane.locator('summary').click();await pane.locator('input').waitFor();
  assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const pin=await a.offer();
  await pane.locator('input').fill(pin.toLowerCase());await pane.locator('input').press('Enter');
  await pane.getByText('Esperando la primera señal',{exact:false}).waitFor();
  await a.pulse();await pane.getByText('Consultar estado').click();
  await pane.getByText('Prueba de conexión confirmada').waitFor();
 const status=await rpc('status',A);
 assert.equal(status.mode,'cloud');assert.equal(status.capable,true);
 const select={mode:'hybrid',generation:status.generation,revision:status.revision};
 await rpc('mode',B,select,403);
 await rpc('mode',A,{...select,site:'b'},403);
 await rpc('pair',B,{code:await b.offer()});await b.pulse();await b.pulse();
 await rpc('mode',B,select,403);
 await pane.getByRole('button',{name:'Híbrida'}).click();await pane.getByText('Confirmar cambio').click();
 await pane.getByText('Cambio solicitado.',{exact:false}).waitFor();
 await rpc('mode',A,select,409);
 await rpc('remove',A,{generation:status.generation},409);
 assert.equal(a.book.summary().writable,false);
 await a.pulse();await a.pulse();assert(a.book.summary().writable);
 assert.equal((await rpc('status',B)).mode,'cloud');
 await pane.getByText('Consultar estado').click();
 await pane.getByText('Híbrida en ensayo.',{exact:false}).waitFor();
 await pane.screenshot({path:'/tmp/mode355.png'});
 const creds=Object.fromEntries(['medica','enfermero'].map(name=>[name,a.book.account(name)]));
 assert(!b.book.login('medica',creds.medica));
 await assert.rejects(startDesk(a.book,'a',{HC355_BIND:'0.0.0.0'}),/HTTPS/);
 desk=await startDesk(a.book,'a',{HC355_PORT:'0'});
 const open=async user=>{
  const client=await browser.newPage({viewport:{width:user==='medica'?1200:390,height:885}});
  client.setDefaultTimeout(5100);client.on('pageerror',e=>errors.push(e.message));
  await client.goto(desk.url);await client.fill('[name=user]',user);
  await client.fill('[name=pass]',creds[user]);await client.click('#login button');await client.locator('#desk').waitFor();
  return client
 };
 offline=true;
 const [m,e]=await Promise.all([open('medica'),open('enfermero')]);
 await e.selectOption('#entry','nursing-1');await m.selectOption('#entry','evolution-1');
 const t=performance.now();await m.click('#save');
 await e.getByText('Evaluación inicial registrada.',{exact:true}).last().waitFor();
 console.log('PASS disconnected browser to browser',Math.round(performance.now()-t),'ms');
 await e.click('#save');await e.getByText('No se guardó.',{exact:false}).waitFor();
 await e.selectOption('#entry','nursing-2');await e.click('#save');
 await m.locator('article').nth(1).waitFor();
 assert.equal(a.book.summary().pending,2);
 await assert.rejects(a.pulse(),/offline/);
 await e.getByText('Sin confirmación reciente',{exact:false}).waitFor();
 await e.screenshot({path:'/tmp/ward355.png'});
 await e.selectOption('#chart','demo-2');await e.getByText('Todavía no hay registros.').waitFor();
 await e.selectOption('#entry','nursing-1');await e.click('#save');await e.locator('article').waitFor();
 assert.equal(a.book.summary().pending,3);
 const wrong=await m.evaluate(async()=>fetch('/save',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:crypto.randomUUID(),base:2,entry:'nursing-2',chart:'demo-1'})}).then(r=>r.status));
 assert.equal(wrong,409);
 await m.click('#exit');await m.locator('#login').waitFor();
 assert.equal(await m.evaluate(()=>fetch('/read',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}).then(r=>r.status)),401);
 await m.close();await e.close();desk.server.close();a.close();
 a=connect('a');assert.equal(a.book.summary().pending,3);
 assert(a.book.login('medica',creds.medica));
 const check=async()=> (await pg.query('select site,ordinal,entry from hc341.practice355 order by ordinal')).rows;
 assert.equal((await check()).length,0);
 offline=false;lost=true;await assert.rejects(a.pulse(),/lost/);
 assert.equal(a.book.summary().pending,3);assert.equal((await check()).length,3);
 lost=false;await a.pulse();assert.equal(a.book.summary().pending,0);
 assert.deepEqual((await check()).map(x=>x.site),['a','a','a']);
 assert.equal((await rpc('status',B)).confirmed,0);
 assert.equal(b.book.list('demo-1').rows.length,0);
 const record={id:crypto.randomUUID(),chart:'demo-1',base:2,entry:'evolution-2'};
 assert.equal(a.book.add('medica',record),4);assert.equal(a.book.add('medica',record),4);
 assert.throws(()=>a.book.add('medica',{...record,entry:'evolution-1'}));
 for(let base=4;base<40;base++)a.book.add('medica',{...record,id:crypto.randomUUID(),base});
 const modeNow=await rpc('status',A);
 const drain=await rpc('mode',A,{mode:'cloud',generation:status.generation,revision:modeNow.revision});
 assert.equal(drain.mode,'draining');await rpc('remove',A,{generation:status.generation},409);
 await a.pulse();assert.equal(a.book.summary().pending,5);assert.equal(a.book.summary().mode,'draining');
 assert.throws(()=>a.book.add('medica',{...record,base:40,id:crypto.randomUUID()}));
 await a.pulse();assert.equal(a.book.summary().pending,0);assert.equal(a.book.summary().mode,'draining');
 await a.pulse();await a.pulse();assert.equal(a.book.summary().mode,'cloud');assert.equal((await check()).length,40);
 assert((await rpc('status',A)).applied);assert.deepEqual(errors,[]);
 const endState=await rpc('status',A);
 await rpc('mode',A,{...select,revision:endState.revision});
 await a.pulse();clock+=9*3600000;
 assert.equal(a.book.summary().writable,false);
 clock=Date.now();await a.pulse();
 await pg.query("update hc_auth_institutions set active=false where id='a'");
 await assert.rejects(a.pulse(),/403/);assert.equal(a.book.summary().writable,false);
 enabled=false;await pg.exec(read('v355/rollback.sql','utf8'));assert((await rpc('status',B)).linked);
 console.log('PASS 40 events, 2 sites, 2 roles, 2 patients, split acknowledgements, conflict, lease, revocation, rollback')
}finally{
 await browser.close();desk?.server.close();a.close();b.close();await pg.close();rmSync(tmp,{recursive:true,force:true})
}
})().catch(e=>{console.error(e);process.exitCode=1})
