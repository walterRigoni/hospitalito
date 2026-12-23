import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS={
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Headers':'content-type, apikey',
  'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Content-Type':'application/json; charset=utf-8',
  'Cache-Control':'no-store'
};
const reply=(body:any,status=200)=>new Response(JSON.stringify(body),{status,headers:CORS});
function requirePublishable(req:Request){
  const given=String(req.headers.get('apikey')||''); let keys:any={};
  try{keys=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}')}catch{}
  if(!given || !Object.values(keys).map(String).includes(given)) throw new Error('Aplicación no autorizada.');
}
function db(){
  let keys:any={}; try{keys=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}')}catch{}
  const secret=String(keys.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'');
  return createClient(Deno.env.get('SUPABASE_URL')!,secret,{auth:{persistSession:false,autoRefreshToken:false}});
}
const hex=(a:Uint8Array)=>Array.from(a).map(x=>x.toString(16).padStart(2,'0')).join('');
const unhex=(s:string)=>new Uint8Array((s.match(/../g)||[]).map(x=>parseInt(x,16)));
async function sha256(s:string){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))))}
function randomHex(n=32){const a=new Uint8Array(n);crypto.getRandomValues(a);return hex(a)}
async function derive(password:string,salt:string,iterations=210000){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(salt),iterations},key,256);
  return hex(new Uint8Array(bits));
}
function same(a:string,b:string){if(a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0}
function institutionReply(institution:any,s:any,deviceToken?:string){
  const dataId=String(institution.data_institution_id||institution.id);
  return {ok:true,seedAdminToken:s.token,expiresAt:s.expiresAt,deviceToken,
    user:{username:'admin',name:'Admin semilla local',role:'admin',localSeed:true},
    institution:{id:String(institution.id),name:String(institution.name),displayName:String(institution.display_name||''),role:'admin',dataInstitutionId:dataId},
    backend:{id:dataId,authInstitutionId:String(institution.id),name:String(institution.name),dataInstitutionId:dataId}};
}
const check=(r:any)=>{if(r.error)throw r.error;return r.data};
const blocked='Verificá la cuenta, la institución y la contraseña. Si el equipo se desvinculó, elegí vincular otra institución.';
function agent(req:Request){
 const ua=req.headers.get('user-agent')||'';
 return (/iPad|Tablet/.test(ua)?'Tableta':/Mobile|Android/.test(ua)?'Móvil':'PC')+' · '+(/Edg/.test(ua)?'Edge':/Chrome/.test(ua)?'Chrome':/Firefox/.test(ua)?'Firefox':/Safari/.test(ua)?'Safari':'Otro')
}
const projection='id,name,display_name,data_institution_id,active,setup_password_salt,setup_password_hash,setup_password_iterations';
async function lookup(c:any,name:string){
 if(/^[\w-]+$/.test(name)){
  const row=check(await c.from('hc_auth_institutions').select(projection).eq('id',name).maybeSingle());
  if(row)return row
 }
 const exact=name.replace(/[\\%_]/g,ch=>'\\'+ch);
 const records=await Promise.all(['name','display_name'].map(async col=>check(await c.from('hc_auth_institutions').select(projection).ilike(col,exact).limit(2))));
 const hits=new Map<string,any>();for(const row of records.flat())hits.set(row.id,row);
 return hits.size===1?[...hits.values()][0]:null
}
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:CORS});
 if(req.method!=='POST')return reply({ok:false},405);
 try{requirePublishable(req)}catch{return reply({ok:false},403)}
 const no=()=>reply({ok:false,error:blocked},403);
 const too=()=>reply({ok:false,error:'Demasiados intentos. Esperá cinco minutos.'},429);
 try{
  const raw=await req.text();if(raw.length>4096)return no();
  const b=JSON.parse(raw),op=String(b.action||''),c=db();
  const valid=(x:unknown)=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
  const source=String(req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim();
  const limit=async (k:string,n:number)=>check(await c.rpc('hc337_limit',{p_key:await sha256(k),p_max:n}))===true;
  if(['history','sessions','revoke','logout'].includes(op)){
   if(!valid(b.token))return no();
   const hash=await sha256(b.token);
   const personal=async(action:string,args:any={})=>check(await c.rpc('hc337_personal',{p_hash:hash,p_op:action,p_args:args}));
   if(op==='revoke'){
    if(!await limit('revoke/'+hash,6))return too();
    const owner=await personal('owner');if(!owner||!b.personal||typeof b.personal!=='string'||b.personal.length>256)return no();
    const u=check(await c.from('hc_auth_users').select('active,password_salt,password_hash,password_iterations').eq('username',owner.actor).maybeSingle());
    if(!u?.active||!u.password_hash||!same(await derive(b.personal,u.password_salt,u.password_iterations||210000),u.password_hash))return no();
   }
   if(op==='history'&&(!/^\d{4}-\d\d-\d\d$/.test(b.from)||!/^\d{4}-\d\d-\d\d$/.test(b.to)||!/^[\w+\-/]{1,64}$/.test(b.zone)))return no();
   const response=await personal(op,{from:b.from,to:b.to,unit:b.unit,page:b.page,zone:b.zone,id:b.id});
   if(!response)return no();
   if(op==='history'){response.more=response.events.length>20;response.events=response.events.slice(0,20)}
   return reply({ok:true,...response})
  }
  if(op==='revokeDevice'){
   if(!valid(b.deviceToken))return no();
   check(await c.from('hc_seed_devices').update({revoked_at:new Date().toISOString()}).eq('token_hash',await sha256(b.deviceToken)));return reply({ok:true})
  }
  if(!['resolveBackend','restoreDevice'].includes(op)||!valid(b.personalToken))return no();
  const restore=op==='restoreDevice',personalHash=await sha256(b.personalToken);
  if(!await limit('link-ip/'+source,45))return too();
  const auth=check(await c.from('hc_auth_sessions').select('username,created_at,expires_at').eq('token_hash',personalHash).maybeSingle());
  if(!auth||Date.parse(auth.expires_at)<=Date.now()||Date.parse(auth.created_at)<Date.now()-300000)return no();
  if(!await limit('link-user/'+auth.username,15))return too();
  let site:any=null,prior:string|null=null;
  if(restore){
   if(!valid(b.deviceToken))return no();
   prior=await sha256(b.deviceToken);
   const device=check(await c.from('hc_seed_devices').select('institution_id,revoked_at').eq('token_hash',prior).maybeSingle());
   if(!device||device.revoked_at)return no();
   site=check(await c.from('hc_auth_institutions').select(projection).eq('id',device.institution_id).maybeSingle())
  }else{
   const name=String(b.name||'').normalize('NFKC').trim().replace(/\s+/g,' ');
   if(!name||name.length>160||!b.password||typeof b.password!=='string'||b.password.length>256)return no();
   if(!await limit('link-name/'+source+'/'+name.toLowerCase(),8))return too();
   site=await lookup(c,name);
   if(!await limit('link-site/'+(site?.id||name.toLowerCase()),40))return too();
   const test=await derive(b.password,site?.setup_password_salt||randomHex(16),Number(site?.setup_password_iterations||210000));
   if(!site?.active||!site.setup_password_hash||!same(test,site.setup_password_hash))return no()
  }
  if(!site?.active)return no();
  const token=randomHex(),device=restore?null:randomHex();
  const grant=check(await c.rpc('hc337_link',{p_personal:personalHash,p_site:site.id,p_check:restore?null:site.setup_password_hash,p_prior:prior,p_device:device?await sha256(device):null,p_seed:await sha256(token),p_agent:agent(req)}));
  if(!grant)return no();
  return reply({...institutionReply(site,{token,expiresAt:grant.expiresAt},device||undefined),actor:grant.actor})
 }catch{return reply({ok:false,error:'No se pudo confirmar la operación. Volvé a verificar antes de repetirla.'},503)}
});
