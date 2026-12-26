const {stripTypeScriptTypes}=require('node:module'),fs=require('node:fs'),assert=require('node:assert/strict'),cryptoNode=require('node:crypto');
const hash=p=>cryptoNode.createHash('sha256').update(p).digest('hex');
const t={hc_auth_users:[],hc_auth_sessions:[],hc_seed_sessions:[],hc_auth_memberships:[],hc_auth_institutions:[{id:'a',active:true},{id:'b',active:true}],hc_portal_clients:[],hc_portal_verifications:[],hc_portal_audit:[]};
for(const role of ['administrativo','medico','superadmin','admin','cliente']){
 t.hc_auth_users.push({username:role,default_role:role,is_global_admin:role==='superadmin',active:true});
 t.hc_auth_sessions.push({username:role,token_hash:hash(role),expires_at:new Date(Date.now()+60000).toISOString()});
 if(role!=='cliente')t.hc_auth_memberships.push({username:role,institution_id:'a',role,active:true})
}
let uploads=0;
const fake={
 storage:{from:()=>({upload:async()=>{uploads++;return {data:true}},remove:async()=>({data:true})})},
 rpc:async(name,b)=>({data:name==='hc344_workspace'?b.args.site==='a'&&b.args.visit===hash('visit')&&b.args.device===hash('device')?'a':null:true}),
 from(k){
  if(!t[k])throw Error(k);let rows=t[k],patch,one=false,add;
  function result(){if(add){t[k].push(add);return {data:add}}if(patch)rows.forEach(r=>Object.assign(r,patch));return {data:one?rows[0]||null:rows}}
  return {select(){return this},insert(a){add=a;return this},update(x){patch=x;return this},eq(a,v){rows=rows.filter(r=>r[a]===v);return this},ilike(a,v){return this.eq(a,v)},or(){rows=[];return this},limit(n){rows=rows.slice(0,n);return this},maybeSingle(){one=true;return result()},single(){one=true;return result()},then(res){res(result())}}
 }
};
function handler(name){
 const code=fs.readFileSync('supabase/functions/hospitalito-'+name+'/index.ts','utf8').replace(/^import .*$/gm,'');
 let serve;
 new Function('Deno','createClient','verifiedEmail',stripTypeScriptTypes(code))({env:{get:k=>k.endsWith('KEYS')?'{"default":"fixture"}':''},serve:h=>serve=h},()=>fake,async(c,email,proof)=>{if(proof!=='verified')throw Error('Falta correo');return {email}});
 return serve
}
const portal=handler('portal'),auth=handler('auth');
const call=async(b,expected=true,route=portal)=>{
 const r=await route(new Request('https://example.invalid/',{method:'POST',headers:{apikey:'fixture'},body:JSON.stringify(b)}));
 const data=await r.json();assert.equal(data.ok,expected,b.action+': '+(data.error||''));return data
};
(async()=>{
 const input={action:'register',assisted:true,token:'administrativo',institutionId:'a',username:'client1@example.invalid',password:'MiPrueba2026',name:'Prueba local',dni:'12345678',dob:'1991-01-02',confirmedData:true,emailProof:'verified'};
 for(const args of [{token:''},{token:'medico'},{token:'cliente'},{institutionId:'b'},{institutionId:''},{assisted:false},{emailProof:''},{token:'',visit:'visit',device:'other'}])await call({...input,...args},false);
 assert.equal(t.hc_portal_clients.length,0);
 await call(input);
 await call({...input,username:'client2@example.invalid',token:'superadmin',institutionId:''});
 await call({...input,username:'client3@example.invalid',token:'',visit:'visit',device:'device'});
 assert.equal(uploads,0);assert.equal(t.hc_portal_clients.length,3);assert.equal(t.hc_portal_verifications.length,2);
 const account=t.hc_portal_clients[0];assert.equal(account.document_path,'');assert.deepEqual(account.profile.identityDocuments,{});
 t.hc_auth_sessions.push({username:account.username,token_hash:hash('mine'),expires_at:new Date(Date.now()+60000).toISOString()});
 const file=x=>({name:'side.jpg',data:'data:image/jpeg;base64,'+Buffer.from([255,216,255,0,1,2,3,4,5,6,7,8,9,x]).toString('base64')});
 const photos={token:'mine',username:'client2@example.invalid',action:'addMyIdentityDocuments',confirmedData:true,document:file(1),documentBack:file(2)};
 await call({...photos,token:'medico'},false);await call({...photos,token:'administrativo'},false);await call({...photos,documentBack:photos.document},false);
 await call(photos);assert(account.document_path);assert(!t.hc_portal_clients[1].document_path);assert.equal(uploads,2);
 await call(photos,false);
 const admin={action:'registerOffice',email:'secretaria@example.invalid',password:'MiPrueba2026',emailProof:'verified',dni:'23456789',cuil:'20234567897',name:'Secretaría',role:'superadmin',institutionId:'a'};
 await call({...admin,emailProof:null},false,auth);await call(admin,true,auth);
 const u=t.hc_auth_users.at(-1);assert.equal(u.default_role,'administrativo');assert.equal(u.is_global_admin,false);assert.equal(t.hc_auth_memberships.some(m=>m.username===admin.email),false);
 console.log('PASS servidor de registro, permisos de oficina, cliente asistido, fotos opcionales aisladas')
})().catch(e=>{console.error(e);process.exitCode=1})
