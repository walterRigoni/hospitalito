// Real access handlers with an isolated in-memory PostgreSQL adapter. No network.
const fs=require('fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module'),{PGlite}=require('@electric-sql/pglite'),cryptoNode=require('crypto');
const db=new PGlite();
const query=async(sql,args=[])=>(await db.query(sql,args)).rows;
const client={
 async rpc(name,body){
  const keys=Object.keys(body),params=Object.values(body).map(v=>v&&typeof v==='object'?JSON.stringify(v):v);
  const [r]=await query('select public.'+name+'('+keys.map((k,i)=>k+'=> $'+(i+1)).join(',')+') as v',params);
  return {data:r.v}
 },
 from(t){
  const params=[],conditions=[];let fields='*',mode='read',limit=1000,row;
  function bind(v){params.push(v);return '$'+params.length}
  async function run(){
   const where=conditions.length?' where '+conditions.join(' and '):'';
   if(mode==='insert'){await query('insert into '+t+'('+Object.keys(row)+') values('+Object.values(row).map(bind)+')',params);return {data:null}}
   if(mode==='delete'){await query('delete from '+t+where,params);return {data:null}}
   if(t==='hc_auth_memberships')return {data:(await query('select * from '+t+where,params)).map(x=>({...x,hc_auth_institutions:{id:x.institution_id,name:x.institution_id,active:true}}))};
   return {data:await query('select '+fields+' from '+t+where+' limit '+limit,params)}
  }
  return {select(f){fields=f;return this},eq(k,x){conditions.push(k+'='+bind(x));return this},lt(k,x){conditions.push(k+'<'+bind(x));return this},ilike(k,x){conditions.push(k+' ilike '+bind(x));return this},limit(x){limit=x;return this},order(){return this},insert(x){row=x;mode='insert';return this},delete(){mode='delete';return this},async maybeSingle(){const r=await run();assert(r.data.length<=1);return{data:r.data[0]}},then(a,b){return run().then(a,b)}}
 }
};
function handler(name){
 const code=stripTypeScriptTypes(fs.readFileSync('supabase/functions/hospitalito-'+name+'/index.ts','utf8').replace(/^import .*$/mg,''),{mode:'transform'});
 let h;vm.runInNewContext(code,{performance,console,crypto,Response,TextEncoder,createClient:()=>client,Deno:{serve:fn=>h=fn,env:{get:k=>k==='SUPABASE_PUBLISHABLE_KEYS'?'{"key":"fiction"}':'{}'}}});
 return async b=>{const r=await h(new Request('https://unit.invalid',{method:'POST',headers:{apikey:'fiction'},body:JSON.stringify(b)}));return r.json()}
}
(async()=>{try{
 const schema=fs.readFileSync('tests/platform-db-v337.cjs','utf8').split('await db.exec("')[1].split('");')[0];
 await db.exec(schema+";alter table hc_auth_users add column login_alias text,add column password_hash text,add column password_salt text,add column password_iterations int;alter table hc_auth_sessions add column last_seen_at timestamptz;alter table hc_auth_institutions add column name text,add column display_name text,add column setup_password_salt text,add column setup_password_iterations int;");
 await db.exec("begin;"+fs.readFileSync('supabase/migrations/20261223182300_hospitalito_v337_access.sql','utf8')+'commit;');
 const hash=s=>cryptoNode.pbkdf2Sync(s,Buffer.from('fa','hex'),210000,32,'sha256').toString('hex');
 await query("insert into hc_auth_users values ('test','admin',false,true,null,$1,'fa',210000)",[hash('test-local')]);
 await query("insert into hc_auth_institutions values ('A',true,$1,'dataA','Centro A','Centro A','fa',210000),('B',true,$1,'dataB','Centro B','Centro B','fa',210000)",[hash('clave-test')]);
 await db.exec("insert into hc_auth_memberships values('test','A','admin',true)");
 const login=handler('login'),link=handler('seed-bind');
 const user=await login({action:'authenticateUser',username:'test',password:'test-local'});assert(user.ok,user.error);
 const request={personalToken:user.token,action:'resolveBackend',name:'Centro A',password:'clave-test'};
 for(const args of [{name:'Centro B'},{password:'bad'},{personalToken:''},{action:'rememberDevice'}])assert.equal((await link({...request,...args})).ok,false);
 const ok=await link(request);assert(ok.ok,ok.error);assert.equal(ok.actor,'test');assert.equal(ok.backend.id,'dataA');assert(!JSON.stringify(ok).includes('hash'));
 const again=await link({personalToken:user.token,action:'restoreDevice',deviceToken:ok.deviceToken});assert(again.ok);assert.notEqual(ok.seedAdminToken,again.seedAdminToken);
 const list=await link({token:ok.seedAdminToken,action:'sessions'});assert.equal(list.sessions.length,2);
 const id=list.sessions.find(x=>!x.current).id;
 assert(!(await link({action:'revoke',token:ok.seedAdminToken,id,personal:'wrong'})).ok);
 assert((await link({action:'revoke',token:ok.seedAdminToken,id,personal:'test-local'})).ok);
 assert(!(await link({action:'sessions',token:again.seedAdminToken})).ok);
 console.log('PASS actual handlers via isolated adapter: login, wrong institution/password, setup, device restore, reauthentication, revocation')
}finally{await db.close()}})().catch(e=>{console.error(e.message,e.stack?.slice(0,270));process.exitCode=1})
