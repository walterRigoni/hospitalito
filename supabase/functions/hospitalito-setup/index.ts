import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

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
const check=(r:any)=>{if(r.error)throw r.error;return r.data};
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
// Separate from user sessions and clinical sync. No user or clinical tokens are issued here.
const utf=new TextEncoder();
async function envelope(site:string,value:string,opening=false){
 const secret=Deno.env.get('HC341_HISTORY_SECRET')||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!secret||secret.length<32)throw Error();
 const master=await crypto.subtle.importKey('raw',utf.encode(secret),'HKDF',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:utf.encode('Hospitalito/initial/v1'),info:utf.encode(site)},master,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const iv=opening?unhex(value.slice(0,24)):crypto.getRandomValues(new Uint8Array(12));
 const alg={name:'AES-GCM',iv,additionalData:utf.encode(site)};
 return opening?new TextDecoder().decode(await crypto.subtle.decrypt(alg,key,unhex(value.slice(24)))):hex(iv)+hex(new Uint8Array(await crypto.subtle.encrypt(alg,key,utf.encode(value))));
}
const valid=(s:unknown)=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const strong=(s:string)=>s.length>=10&&s.length<=160&&new Set(s).size>=5;
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:CORS});
 const no=()=>reply({ok:false,error:'No se pudo verificar la operación. Revisá los datos y la vinculación.'},403);
 const slow=()=>reply({ok:false,error:'Demasiados intentos. Esperá cinco minutos.'},429);
 if(req.method!=='POST')return no();
 try{
  requirePublishable(req);
  const raw=await req.text();if(raw.length>920000)return no();
  const b=JSON.parse(raw),op=b.action,c=db(),pass=String(b.password||'');
  if(pass.length>256)return no();
  const source=String(req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim();
  const limit=async(k:string,n:number)=>check(await c.rpc('hc337_limit',{p_key:await sha256('setup341/'+k),p_max:n}))===true;
  const rpc=async(op:string,args:any={})=>check(await c.rpc('hc341_setup',{op,args}));
  if(op==='create'||op==='reveal'){
    if(!valid(b.token)||!await limit('platform/'+source,20))return no();
    const owner=await sha256(b.token);
    const a=check(await c.from('hc_auth_sessions').select('username,expires_at').eq('token_hash',owner).maybeSingle());
    if(!a||!(Date.parse(a.expires_at)>Date.now()))return no();
    const u=check(await c.from('hc_auth_users').select('active,is_global_admin,password_salt,password_hash,password_iterations').eq('username',a.username).maybeSingle());
    if(!u?.active||!u.is_global_admin)return no();
    const site=String(b.site||b.id||(op==='create'?'inst_'+randomHex(12):''));
    if(!/^[\w-]{1,160}$/.test(site))return no();
    if(op==='reveal'){
      if(!await limit('reveal/'+a.username,6))return slow();
      if(!pass||!u.password_hash||!same(await derive(pass,u.password_salt,u.password_iterations||210000),u.password_hash))return no();
      const record=await rpc('reveal',{owner,site});if(!record)return no();
      return reply({ok:true,initial:record.sealed?await envelope(site,record.sealed,true):null});
    }
    const name=String(b.name||'').normalize('NFKC').trim().replace(/\s+/g,' '),password=String(b.institutionPassword||randomHex(18));
    if(!name||name.length>160||!strong(password))return reply({ok:false,error:'Revisá el nombre y usá una clave de 10 a 160 caracteres con al menos 5 distintos.'},400);
    const salt=randomHex(16);
    const saved=await rpc('create',{site,owner,name,display:String(b.displayName||name).slice(0,160),description:String(b.description||'').slice(0,1200),salt,digest:await derive(password,salt),sealed:await envelope(site,password)});
    return saved?reply({ok:true,id:site}):no();
  }
  if(op==='enter'){
    if(!await limit('enter/'+source,25))return slow();
    const gate=await rpc('gate');if(!pass||!gate||!same(await derive(pass,gate.salt),gate.digest))return no();
    const token=randomHex();await rpc('start',{visit:await sha256(token)});
    return reply({ok:true,visit:token});
  }
  if(!valid(b.visit))return no();
  const visit=await sha256(b.visit);
  if(op==='end'){await rpc('end',{visit});return reply({ok:true})}
  if(!await rpc('check',{visit}))return reply({ok:false,error:'Volvé a ingresar en ADMIN para continuar.'},401);
  const staff=async(op:string,device:string,params:any={})=>check(await c.rpc('hc342_staff',{op,args:{visit,device,...params}}));
  if(['staff-enable','staff-list','staff-create','staff-link','staff-remove'].includes(op)){
    if(!valid(b.device))return no();
    const device=await sha256(b.device),action=op.slice(6);
    if(!await limit('staff/'+device,70))return slow();
    if(action==='enable'){
      if(!pass||!await limit('edit/'+device,12)||!await limit('edit-ip/'+source,25))return no();
      const site=await rpc('proof',{visit,device});if(!site?.digest)return no();
      const proof=await derive(pass,site.salt,site.iterations||210000);
      if(!same(proof,site.digest)||!await staff('enable',device,{proof}))return no();
    }
    const attrs:any={};
    if(['link','remove','create'].includes(action)){
      attrs.role=String(b.role||'');
      attrs.username=String(b.username||'').trim();
      if(action==='link')attrs.username=attrs.username.replace(/^(\d{2})-(\d{8})-(\d)$/,'$1$2$3');
      if(!attrs.username||attrs.username.length>160)return no();
      if(action==='create'){
        const initial=String(b.initial||'');
        attrs.username=attrs.username.toLowerCase();attrs.name=String(b.name||'').trim();
        if(!strong(initial)||initial.toLowerCase()===attrs.username)return reply({ok:false,error:'Usá una contraseña de 10 a 160 caracteres con al menos 5 distintos, diferente del usuario.'},400);
        if(!await limit('staff-new/'+source,25))return slow();
        attrs.salt=randomHex(16);attrs.digest=await derive(initial,attrs.salt);
      }
    }
    const result=await staff(action==='enable'?'list':action,device,attrs);
    if(!result)return reply({ok:false,error:action==='enable'||action==='list'?'Confirmá la clave de la institución para gestionar usuarios.':'No se confirmó el cambio. Revisá el identificador, el rol y la vigencia del vínculo.'},403);
    return reply({ok:true,site:result.site,users:result.users});
  }
  if(op==='bind'){
    const name=String(b.name||'').normalize('NFKC').trim().replace(/\s+/g,' ');
    if(!name||name.length>160||!pass)return no();
    if(!await limit('bind/'+source,18)||!await limit('visit/'+visit,8))return slow();
    const site=await lookup(c,name);
    if(!await limit('site/'+(site?.id||name.toLowerCase()),25))return slow();
    const proof=await derive(pass,site?.setup_password_salt||randomHex(16),site?.setup_password_iterations||210000);
    if(!site?.active||!site.setup_password_hash||!same(proof,site.setup_password_hash))return no();
    const device=randomHex();
    const institution=await rpc('bind',{visit,site:site.id,proof,device:await sha256(device)});
    if(!institution)return no();
    const staffReady=await staff('enable',await sha256(device),{proof});
    return reply({ok:true,device,institution,staffReady:staffReady===true});
  }
  if(!valid(b.device)||!['read','unlink','save','change'].includes(op))return no();
  const device=await sha256(b.device);
  if(op==='unlink'){await rpc('unlink',{visit,device});return reply({ok:true})}
  if(op==='read'){
    const institution=await rpc('read',{visit,device});
    return institution?reply({ok:true,institution}):reply({ok:false,error:'La vinculación ya no está activa.'},410);
  }
  if(!pass||!await limit('edit/'+device,12)||!await limit('edit-ip/'+source,25))return no();
  const site=await rpc('proof',{visit,device});if(!site?.digest)return no();
  const proof=await derive(pass,site.salt,site.iterations||210000);
  if(!same(proof,site.digest))return no();
  if(op==='change'){
    const next=String(b.next||'');
    if(!strong(next)||next===pass)return reply({ok:false,error:'Usá una clave distinta de 10 a 160 caracteres con al menos 5 distintos.'},400);
    const salt=randomHex(16),replacement=randomHex();
    const institution=await rpc('change',{visit,device,proof,salt,digest:await derive(next,salt),replacement:await sha256(replacement)});
    return institution?reply({ok:true,institution,device:replacement}):no();
  }
  const patch:any={visit,device,proof,revision:b.revision};
  if(!Number.isSafeInteger(b.revision))return no();
  for(const k of ['line1','line2','line3'])patch[k]=String(b[k]||'').trim().slice(0,400);
  if(!patch.line1)return no();
  if(b.logoData){
    if(typeof b.logoData!=='string'||b.logoData.length>900000||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.logoData))return no();
    patch.logoData=b.logoData;
  }
  const institution=await rpc('save',patch);
  return institution?reply({ok:true,institution}):reply({ok:false,error:'Los datos cambiaron. Volvé a consultar la institución.'},409);
 }catch{return reply({ok:false,error:'No se pudo confirmar la operación. Verificá el estado antes de repetirla.'},503)}
});
