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
let allow=true;
const fake={
 async rpc(fn,b){
  if(fn==='hc337_limit')return {data:allow};
  assert.ok(['hc341_setup','hc342_staff'].includes(fn));
  return {data:(await pg.query('select public.'+fn+'($1,$2::jsonb) as result',[b.op,JSON.stringify(b.args)])).rows[0].result}
 },
 from(table){let fields,sql,args;return {select(f){fields=f;return this},eq(k,v){sql=k+'=$1';args=[v];return this},ilike(k,v){sql=k+' ilike $1';args=[v];return this},async limit(){return {data:(await pg.query('select '+fields+' from '+table+' where '+sql+' limit 2',args)).rows}},async maybeSingle(){return {data:(await this.limit()).data[0]}}}}
};
let handler;
const src=read('supabase/functions/hospitalito-setup/index.ts','utf8').replace(/^import .*$/m,'').replace('}catch{return reply({ok:false,error:', '}catch(e){throw e;return reply({ok:false,error:');
new Function('Deno','createClient',stripTypeScriptTypes(src))({env:{get:k=>k.endsWith('KEYS')?'{"default":"fixture"}':'x'.repeat(64)},serve:h=>handler=h},()=>fake);
async function run(action,args={},status=200){
 const r=await handler(new Request('https://example.invalid',{method:'POST',headers:{apikey:'fixture'},body:JSON.stringify({action,...args})}));
 const data=await r.json();assert.equal(r.status,status,action+' '+r.status+' '+data.error);
 assert.ok(!/hash|salt|digest|sealed|password|iterations/i.test(JSON.stringify(Object.keys(data.institution||data))));
 return data
}
allow=false;await run('enter',{password:entry},429);allow=true;
await run('enter',{password:'wrong'},403);
const {visit}=await run('enter',{password:entry});
await run('read',{visit},403);await run('create',{token:visit,name:'A'},403);
const initial=key(),next=key();
await run('create',{id:'a',name:'Centro A',institutionPassword:initial,token});
await run('create',{id:'b',name:'Centro B',token});
await run('reveal',{site:'b',token,password:'incorrect'},403);
const b=(await run('reveal',{site:'b',token,password:personal})).initial;assert.equal(b.length,36);
await run('bind',{visit,name:'Centro B',password:initial},403);
const A={visit,device:(await run('bind',{visit,name:' ceNTro   A ',password:initial})).device};
const v2=(await run('enter',{password:entry})).visit,v3=(await run('enter',{password:entry})).visit;
const other={visit:v2,device:(await run('bind',{visit:v2,name:'a',password:initial})).device};
const B={visit:v3,device:(await run('bind',{visit:v3,name:'b',password:b})).device};
assert.equal((await run('read',{...A,site:'b'})).institution.id,'a');
const nurse={username:'desk',name:'Cuenta ficticia',role:'administrativo',initial:key()};
await run('staff-create',{visit,...nurse},403);
await run('staff-create',{...A,...nurse,role:'superadmin'},403);
await run('staff-create',{...A,...nurse,role:'medico'},403);
assert.equal((await run('staff-create',{...A,...nurse,site:'b'})).users.length,1);
await run('staff-create',{...A,...nurse},403);
assert.deepEqual((await run('staff-list',{...B,site:'a'})).users,[]);
await run('staff-remove',{...B,site:'a',username:'desk'},403);
for(const username of ['patient','disabled','admin','manager','Hospitalito','nobody'])await run('staff-link',{...A,username,role:'medico'},403);
await run('staff-link',{...A,username:'20123456789',role:'enfermero'},403);
const doctors=await run('staff-link',{...A,username:'20-12345678-9',role:'medico'});
assert.equal(doctors.users.length,2);assert.deepEqual(Object.keys(doctors.users[0]).sort(),['name','role','username']);
const C={visit:(await run('enter',{password:entry})).visit,device:A.device};
await run('staff-list',C,403);await run('staff-enable',{...C,password:b},403);
assert.equal((await run('staff-enable',{...C,password:initial})).users.length,2);
await run('staff-link',{...C,username:'desk',role:'contabilidad'});
assert.equal((await run('staff-list',A)).users.find(x=>x.username==='desk').role,'contabilidad');
await run('staff-link',{...B,username:'desk',role:'observador'});
await run('staff-remove',{...A,username:'desk'});
assert.equal((await run('staff-list',B)).users.length,1);
assert.equal((await run('staff-list',C)).users.length,1);
const patch={...A,site:'b',line1:'A synthetic',revision:0,password:initial};
await run('save',{...patch,password:b},403);
await run('save',patch);await run('save',patch,409);
assert.equal((await run('read',B)).institution.line1,'Centro B');
assert.equal((await run('read',other)).institution.line1,'A synthetic');
const replacement={visit,device:(await run('change',{...A,password:initial,next})).device};
await run('staff-list',C,403);await run('staff-list',A,403);await run('read',other,410);await run('read',A,410);await run('read',replacement);
await run('bind',{visit,name:'a',password:initial},403);
assert.equal((await run('reveal',{site:'a',token,password:personal})).initial,initial);
await run('unlink',replacement);await run('read',replacement,410);
await pg.exec("update hc_auth_institutions set active=false where id='b'");
await run('read',B,410);await run('bind',{visit,name:'b',password:b},403);
await run('end',{visit:v3});await run('read',B,401);
await pg.exec(read('v342/rollback.sql','utf8'));await pg.exec(read('v341/rollback.sql','utf8'));await pg.close();
console.log('PASS staff · create, link, CUIL, role, client denial, remove, isolation, setup · gateway, empty session, limit, A/B, two devices, stale write, rotate, revoke, encrypted initial, disabled, logout, rollback');
})().catch(e=>{console.error(e);process.exitCode=1})
