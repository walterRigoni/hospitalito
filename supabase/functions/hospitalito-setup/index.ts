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
  // Opt-in pilot. Never forward unknown fields or grant an agent a clinical session.
  const pilot354=(site:string):string=>{
    try{
      const enabled=JSON.parse(Deno.env.get('HC354_SITES')||'{}');
      return site.length>0&&site.length<=160&&valid(enabled?.[site])?enabled[site]:''
    }catch{return ''}
  };
  if(op==='bridge354'){
    const site=String(b.site||''),task=String(b.task||'');
    if(!pilot354(site))return no();
    const args:Record<string,unknown>={site};
    if(task==='offer'||task==='pulse'){
      if(!valid(b.agent))return no();
      if(!await limit('bridge354/'+source,160))return slow();
      args.agent=await sha256(JSON.stringify(['bridge354/agent',site,pilot354(site),b.agent]));
      if(task==='offer'&&!await limit('bridge354/offer/'+source,10))return slow();
      if(task==='offer'&&(!valid(b.install)||await sha256(b.install)!==pilot354(site)))return no();
      if(task==='pulse'){
        if(!Number.isSafeInteger(b.seq)||b.seq<1)return no();
        args.seq=b.seq
      }
    }else{
      if(!['pair','status','remove','mode'].includes(task)||!valid(b.visit)||!valid(b.device))return no();
      args.visit=await sha256(b.visit);args.device=await sha256(b.device);
      if(!await limit('bridge354/admin/'+args.device,40))return slow();
      if(task==='pair'&&!await limit('bridge354/pair/'+site,12))return slow();
      if(task==='remove')args.generation=String(b.generation||'')
    }
    if(task==='pair'||task==='offer'){
      const code=String(b.code||'').replace(/[ -]/g,'').toUpperCase();
      if(!/^[A-HJ-NP-Z2-9]{12}$/.test(code))return no();
      args.proof=await sha256(JSON.stringify(['bridge354/code',site,code]))
    }
    let pilot=false;
    try{
      const sites=JSON.parse(Deno.env.get('HC355_SITES')||'[]');
      pilot=Array.isArray(sites)&&sites.includes(site)
    }catch{}
    if(task==='mode'){
      if(!pilot||!['cloud','hybrid'].includes(b.mode)||!Number.isSafeInteger(b.revision))return no();
      Object.assign(args,{generation:String(b.generation||''),mode:b.mode,revision:b.revision})
    }
    if(task==='pulse'&&b.protocol===355){
      if(!pilot||!Array.isArray(b.batch)||b.batch.length>32)return no();
      const batch=[];
      for(const x of b.batch){
        if(!x||!Number.isSafeInteger(x.seq)||x.seq<1||!['demo-1','demo-2'].includes(x.chart)
         ||!['medica','enfermero'].includes(x.author)||!['evolution-1','evolution-2','nursing-1','nursing-2'].includes(x.entry)
         ||(x.author==='medica')!==x.entry.startsWith('evolution-')
         ||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(String(x.id))
         ||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(String(x.at))||Object.keys(x).length!==6)return no();
        batch.push({seq:x.seq,id:x.id,chart:x.chart,author:x.author,entry:x.entry,at:x.at})
      }
      Object.assign(args,{protocol:355,generation:b.generation||null,revision:b.revision,batch,
       drained:Number.isSafeInteger(b.drained)?b.drained:null})
    }
    const state=check(await c.rpc(pilot?'hc355_pilot':'hc354_bridge',{op:task,args}));
    if(state?.blocked)return reply({ok:false,error:'Actualizá el estado. La sede debe confirmar la modalidad y los envíos pendientes.'},409);
    return state?reply({ok:true,state}):no()
  }
  if(op==='support'){
    const task=String(b.task||''),alias=String(b.alias||'').trim().toLowerCase();
    const service=async(op:string,args:any)=>check(await c.rpc('hc346_support',{op,args}));
    const bad=(error:string)=>reply({ok:false,error},400);
    if(task==='login'){
      if(!pass||!await limit('trial/'+source,25)||!await limit('trial/'+alias,10))return slow();
      const found=await service('salt',{alias}),trial=randomHex();
      const proof=await derive(pass,found?.salt||randomHex(16));
      const account=await service('login',{alias,proof,session:await sha256(trial)});
      return account?reply({ok:true,account,trial}):no();
    }
    const auth=valid(b.visit)?{visit:await sha256(b.visit)}:valid(b.token)?{token:await sha256(b.token)}:
      valid(b.trial)?{trial:await sha256(b.trial)}:null;
    if(!auth)return no();
    if(!await limit('support/'+task+'/'+Object.values(auth)[0],task==='send'?12:80))return slow();
    let result;
    if(task==='create'){
      const data:Record<string,string>={};
      for(const k of ['name','role','dob','email','cuil','professionalTitle','licenseIssuer','licenseNumber','specialty','verificationEntity','verificationWebsite']){
        data[k]=String(b.fields?.[k]||'').trim().slice(0,240);
      }
      data.name=data.name||alias;
      if(!pass||!/^[a-z0-9._-]{1,64}$/.test(alias)||!['cliente','medico','enfermero','administrativo','admin','bioquimico','microbiologo','imagenologo','kinesiologo','nutricionista','farmaceutico','hemoterapia','observador','contabilidad'].includes(data.role))return bad('Revisá el usuario, la contraseña y el rol.');
      const salt=randomHex(16),digest=await derive(pass,salt);
      for(let i=0;i<3;i++){
        const doc=String(b.doc||crypto.getRandomValues(new Uint32Array(1))[0]).trim().replace(/^0+(?=\d)/,'');
        if(!/^\d+$/.test(doc))return bad('Usá solo números en el DNI.');
        result=await service(task,{...auth,alias,doc,salt,digest,data});
        if(!result?.duplicate||b.doc)break;
      }
      if(result?.duplicate)return bad('Ese usuario o DNI ya existe.');
    }else if(task==='send'){
      const body=String(b.body||'').trim(),area=String(b.area||'');
      if(body.length<6||body.length>1800||!['Interfaz','Funcionamiento','Cálculo','Sincronización','Otro'].includes(area))return bad('Elegí una categoría y describí el problema.');
      result=await service(task,{...auth,id:b.id,body,area});
    }else if(['resolve','list','book','accept','agenda','end'].includes(task)){
      result=await service(task,{...auth,id:b.id,state:b.state==='done'?'done':'open',offset:Math.max(0,parseInt(b.offset)||0),alias,slot:b.slot});
    }else return no();
    return result?reply({ok:true,result}):no();
  }
  if(op==='social'){
    const task=String(b.task||'');
    const auth=valid(b.visit)&&valid(b.device)?{visit:await sha256(b.visit),device:await sha256(b.device)}:
      valid(b.token)?{token:await sha256(b.token)}:null;
    if(!auth||!['list','add','remove','directory','delivered','confirm','status'].includes(task))return no();
    if(!await limit('profile/'+(auth.visit||auth.token),80))return slow();
    const args={...auth,site:String(b.site||''),peer:String(b.peer||''),kind:String(b.kind||''),value:String(b.value||'').trim(),id:String(b.id||''),ids:Array.isArray(b.ids)?b.ids.slice(0,100):[]};
    const result=check(await c.rpc('hc347_social',{op:task,args}));
    return result?reply({ok:true,result}):no();
  }
  if(op==='phone'){
    const task=String(b.task||''),site=String(b.site||'');
    if(!['feed','ring','config','dial','offer','answer','pulse','hangup'].includes(task)||!site)return no();
    const auth=valid(b.visit)&&valid(b.device)?{visit:await sha256(b.visit),device:await sha256(b.device)}:
      valid(b.token)?{token:await sha256(b.token)}:null;
    if(!auth)return no();
    if(['config','dial'].includes(task)&&!await limit('phone/'+(auth.visit||auth.token),35))return slow();
    const args={...auth,site,id:b.id,peer:String(b.peer||''),video:b.video===true,waiting:b.waiting===true,sdp:String(b.sdp||'')};
    if(args.sdp.length>100000)return no();
    const data=check(await c.rpc('hc345_phone',{op:task,args}));
    if(!data)return no();
    if(task==='config'){
 const urls=String(Deno.env.get('HC_TURN_URLS')||'').split(',').map(x=>x.trim()).filter(x=>/^turns?:/.test(x)),secret=Deno.env.get('HC_TURN_SECRET')||'';
 const iceServers:any[]=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
 const cfKey=Deno.env.get('HC_TURN_CF_KEY_ID')||'',cfToken=Deno.env.get('HC_TURN_CF_API_TOKEN')||'';
 if(cfKey&&cfToken){const res=await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/'+encodeURIComponent(cfKey)+'/credentials/generate-ice-servers',{method:'POST',headers:{Authorization:'Bearer '+cfToken,'Content-Type':'application/json'},body:JSON.stringify({ttl:3600}),signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error('El servicio de relevo no pudo generar la conexión. Revisá su configuración.');const j=await res.json(),servers=Array.isArray(j.iceServers)?j.iceServers:[];if(!servers.some((x:any)=>(Array.isArray(x.urls)?x.urls:[x.urls]).some((u:any)=>/^turns?:/.test(String(u)))))throw Error('El servicio de relevo devolvió una conexión inválida.');iceServers.push(...servers);}
 if(urls.length&&secret){const username=String(Math.floor(Date.now()/1000)+3600)+':'+randomHex(12),key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-1'},false,['sign']),sig=new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(username))),credential=btoa(String.fromCharCode(...sig));iceServers.push({urls,username,credential})}
 return reply({ok:true,relayConfigured:iceServers.length>1,rtcConfig:{iceServers,iceCandidatePoolSize:2}});
 }

    return reply({ok:true,...data});
  }
  const sessions=async(op:string,args:any)=>check(await c.rpc('hc344_session',{op,args}));
  const expired=()=>reply({ok:false,error:'La sesión venció o fue revocada.'},401);
  if(op==='resume'||op==='continueAccount'){
    if(!await limit('continue/'+source,180))return slow();
    if(op==='resume'){
      if(!valid(b.visit)||!valid(b.ticket))return expired();
      if(b.unlock===true){
        if(!await limit('enter/'+source,25))return slow();
        const gate=await rpc('gate');
        if(!pass||!gate||!same(await derive(pass,gate.salt),gate.digest))return no()
      }
      const args={visit:await sha256(b.visit),ticket:await sha256(b.ticket),device:valid(b.device)?await sha256(b.device):null};
      return await sessions('resume',args)?reply({ok:true}):expired()
    }
    if(!valid(b.token)||!['platform','portal','institution','chooser'].includes(b.kind))return expired();
    const args={token:await sha256(b.token),username:String(b.username||''),site:String(b.site||''),kind:b.kind,role:String(b.role||'')};
    return await sessions('account',args)?reply({ok:true}):expired();
  }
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
    const ticket=randomHex();
    if(!await sessions('issue',{ticket:await sha256(ticket),visit:await sha256(token),device:valid(b.device)?await sha256(b.device):null,salt:gate.salt}))return no();
    return reply({ok:true,visit:token,ticket});
  }
  const access=async(op:string,args:any)=>check(await c.rpc('hc343_access',{op,args}));
  if(op==='activity'){
   if(!valid(b.visit)&&!valid(b.token))return no();
   const ok=valid(b.visit)?await access('activity',{visit:await sha256(b.visit)}):await sessions('account',{token:await sha256(b.token)});
   return ok?reply({ok:true}):reply({ok:false,error:'La autorización venció.'},401);
  }
  if(op==='personal'){
   if(!valid(b.token)||!b.site||!await limit('directory/'+source,90))return no();
   const r=await access('personal',{token:await sha256(b.token),site:String(b.site)});
   return r?reply({ok:true,site:r.site,users:r.users}):no();
  }
  if(op==='activate'){
   const username=String(b.username||'').trim().toLowerCase(),code=String(b.code||'').trim().toLowerCase(),tax=String(b.cuil||'').replace(/[-\s]/g,'');
   if(!await limit('act/'+source,15)||!await limit('activate/'+username,8))return slow();
   if(!/^[a-f0-9]{24}$/.test(code)||!/^\d{11}$/.test(tax)||!strong(pass)||pass.includes(tax.slice(2,10))||pass.toLowerCase()===username)return no();
   const salt=randomHex(16);
   return await access('activate',{username,cuil:tax,proof:await sha256(code),salt,digest:await derive(pass,salt)})?reply({ok:true}):no()
  }
  if(!valid(b.visit))return no();
  const visit=await sha256(b.visit);
  if(op==='end'){await sessions('end',{visit});return reply({ok:true})}
  if(!await rpc('check',{visit}))return reply({ok:false,error:'Volvé a ingresar en ADMIN para continuar.'},401);
  if(op.startsWith('workspace-')){
   const task=op.slice(10);
   if(!valid(b.device)||!['profile','field','members','messages','send'].includes(task))return no();
   const device=await sha256(b.device);
   if(!await limit('workspace/'+device,150))return slow();
   if(task==='send'&&!await limit('send/'+device,45))return slow();
   const data=check(await c.rpc('hc344_workspace',{op:task,args:{visit,device,site:String(b.site||''),peer:String(b.peer||''),id:b.id,body:String(b.body||'').trim(),field:b.field,value:b.value,revision:b.revision}}));
   if(!data)return no();
   if(data.conflict)return reply({ok:false,error:'El perfil cambió en otro equipo. Volvé a abrirlo para actualizarlo.'},409);
   if(task==='profile'&&pilot354(String(b.site||'')))return reply({ok:true,...data,bridge354:true});
   return reply({ok:true,...data})
  }
  if(op.startsWith('people-')){
   if(!valid(b.device))return no();
   const device=await sha256(b.device),action=op.slice(7);
   if(!['list','search','create','link','remove','role','reissue'].includes(action))return no();
   if(!await limit('directory/'+device,100)||!await limit('directory-ip/'+source,220))return slow();
   const attrs:any={visit,device,username:String(b.username||'').trim(),role:String(b.role||''),query:String(b.query||'').trim().replace(/^(\d{2})-(\d{8})-(\d)$/,'$1$2$3').replace(/^(\d{1,2})\.(\d{3})\.(\d{3})$/,'$1$2$3')};
   let code='';
   if(action==='create'||action==='reissue'){
     if(!await limit('enrol/'+device,25))return slow();
     code=randomHex(12);attrs.proof=await sha256(code);
   }
   if(action==='create'){
    attrs.name=String(b.name||'').trim();attrs.dni=String(b.dni||'').replace(/[. ]/g,'');attrs.cuil=String(b.cuil||'').replace(/[ -]/g,'');
    const tax=attrs.cuil;
    const sum=[5,4,3,2,7,6,5,4,3,2].reduce((a,w,i)=>a+w*Number(tax[i]),0);
    if(!/^\d{11}$/.test(tax)||!/^\d{6,8}$/.test(attrs.dni)||tax.slice(2,10)!==attrs.dni.padStart(8,'0')||(11-sum%11)%11!==Number(tax[10]))return reply({ok:false,error:'Revisá el DNI y el CUIL. Deben coincidir y ser válidos.'},400);
    attrs.salt=randomHex(16);attrs.digest=randomHex(32);
   }
   const result=await access(action,attrs);
   if(!result||result.ambiguous)return reply({ok:false,error:result?.ambiguous?'Hay más de una coincidencia. Buscá por usuario.':'No se confirmó la operación. Revisá la vinculación, el identificador y el rol.'},403);
   return action==='search'?reply({ok:true,match:result.match,kind:result.kind}):reply({ok:true,site:result.site,users:result.users,...(code?{code}:{})})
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
    await sessions('link',{visit,device:await sha256(device)});
    const staffReady=true;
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
    if(!institution)return no();
    const ticket=randomHex(),gate=await rpc('gate');
    await sessions('issue',{ticket:await sha256(ticket),visit,device:await sha256(replacement),salt:gate.salt});
    return reply({ok:true,institution,device:replacement,ticket});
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
