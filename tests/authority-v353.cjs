// Exercise the actual Edge handler with a local projection-aware data source.
const fs=require('node:fs'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module');
const username='usuario1',me={username,active:true,is_global_admin:false,default_role:'medico',
 profile:{photo:'X'.repeat(16384),signature:'Y'.repeat(8192)},password_hash:'dummy'};
let handler,reads=[],expired=false,bad=false,missing=false;
const client={from(table){
 let projection,filter={};
 const result=(data,error=null)=>({data,error});
 return {
  select(fields){projection=fields;return this},
  eq(k,v){filter[k]=v;return this},order(){return this},limit(){return this},
  update(){return this},then(resolve){resolve(result([]))},
  async maybeSingle(){
   if(table==='hc_seed_sessions')return result(null);
   if(table==='hc_auth_sessions')return result({username,expires_at:new Date(Date.now()+(expired?-3600000:3600000)).toISOString()});
   if(table==='hc_auth_memberships')return result({role:'medico',active:filter.institution_id==='A'});
   if(table!=='hc_auth_users')throw Error('Unexpected table '+table);
   if(bad)return result(null,Error('synthetic offline'));
   if(missing)return result(null);
   const projected=projection==='*'?me:Object.fromEntries(projection.split(',').map(k=>[k,me[k]]));
   reads.push(projected);return result(projected)
  }
 }
}};
const DenoShim={serve:f=>{handler=f},env:{get:k=>k==='SUPABASE_PUBLISHABLE_KEYS'?'{"default":"test"}':''}};
function load(path){
 const code=fs.readFileSync(path,'utf8').replace(/^import .*$/gm,'');
 Function('Deno','createClient','fetch',stripTypeScriptTypes(code))(DenoShim,()=>client,()=>{throw Error('unexpected network')})
}
async function action(action,site='A'){
 reads=[];
 const response=await handler(new Request('https://mock.invalid/',{method:'POST',headers:{apikey:'test'},body:JSON.stringify({action,institutionId:site,token:'synthetic'})}));
 return response.json()
}
async function bench(path){
 load(path);
 const reply=await action('getNotifications');
 assert.equal(reply.ok,true,JSON.stringify(reply));
 return {reads:reads.length,bytes:reads.reduce((n,r)=>n+Buffer.byteLength(JSON.stringify(r)),0)}
}
(async()=>{
 if(process.argv[2])console.log('base',await bench(process.argv[2]));
 console.log('current',await bench('supabase/functions/hospitalito-auth/index.ts'));
 assert.equal(reads.length,1);
 assert.deepEqual(Object.keys(reads[0]).sort(),['active','default_role','is_global_admin','username']);
 assert.equal((await action('listInstitutionUsers','A')).ok,true);
 assert.equal((await action('listInstitutionUsers','B')).ok,false);
 assert.equal((await action('platformOverview')).ok,false);
 assert.equal((await action('listContacts')).ok,true);
 for(const x of reads)assert(!x.profile&&!x.password_hash);
 me.default_role='cliente';
 assert.equal((await action('listContacts')).ok,false);
 assert.equal((await action('getNotifications')).ok,true);
 me.active=false;assert.equal((await action('getNotifications')).ok,false);
 me.active=true;expired=true;assert.equal((await action('getNotifications')).ok,false);
 expired=false;missing=true;assert.equal((await action('getNotifications')).ok,false);
 missing=false;bad=true;assert.equal((await action('getNotifications')).ok,false);
 console.log('PASS minimal access projection, scope, inactive, expired, missing and error')
})().catch(e=>{console.error(e);process.exitCode=1})
