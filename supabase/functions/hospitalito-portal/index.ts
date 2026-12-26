import {saveRotation,readRotation} from './dni333.ts';
import {emailAddress,verifiedEmail} from './email323.ts';
import {createClient} from 'npm:@supabase/supabase-js@2.57.4';
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type, apikey','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
const response=(body:any,status=200)=>new Response(JSON.stringify(body),{status,headers:CORS});
const BUCKET='hospitalito-portal-private',TZ='America/Argentina/Buenos_Aires';
const hex=(a:Uint8Array)=>[...a].map(n=>n.toString(16).padStart(2,'0')).join('');
const hash=async(s:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
function db(){const keys=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');return createClient(Deno.env.get('SUPABASE_URL')!,String(keys.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||''),{auth:{persistSession:false,autoRefreshToken:false}});}
function pub(req:Request){const keys=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}');if(!Object.values(keys).includes(req.headers.get('apikey')))throw Error('Aplicación no autorizada.');}
const text=(v:any,max=500)=>String(v??'').trim().slice(0,max);
function ok(result:any){if(result.error)throw result.error;return result.data;}
async function audit(c:any,a:any,action:string,inst='',subject='',detail:any={}){ok(await c.from('hc_portal_audit').insert({actor:a.username,action,institution_id:inst,subject,detail}));}
async function actor(c:any,token:string,inst=''){
 if(!token)throw Error('Iniciá sesión nuevamente.');const h=await hash(token);
 const [session,seed]=await Promise.all([c.from('hc_auth_sessions').select('username,expires_at').eq('token_hash',h).maybeSingle(),c.from('hc_seed_sessions').select('institution_id,expires_at').eq('token_hash',h).maybeSingle()]);
 if(seed.data&&Date.parse(seed.data.expires_at)>Date.now()&&inst&&seed.data.institution_id!==inst)throw Error('Sin acceso a esta institución.');
 if(seed.data&&Date.parse(seed.data.expires_at)>Date.now()&&inst&&seed.data.institution_id===inst){const i=ok(await c.from('hc_auth_institutions').select('active').eq('id',inst).single());if(i.active)return{username:'admin',role:'admin',global:false,seed:true,institutionId:inst};}
 if(!session.data||Date.parse(session.data.expires_at)<=Date.now())throw Error('Sesión vencida.');
 const u=ok(await c.from('hc_auth_users').select('username,name,default_role,profile,active,is_global_admin').eq('username',session.data.username).single());if(!u.active)throw Error('Cuenta deshabilitada.');
 if(u.default_role==='cliente')return{username:u.username,role:'cliente',global:false,user:u};
 if(u.is_global_admin)return{username:u.username,role:'superadmin',global:true,user:u};
 if(!inst)return{username:u.username,role:u.default_role,global:false,user:u};
 const m=ok(await c.from('hc_auth_memberships').select('role,active').eq('username',u.username).eq('institution_id',inst).maybeSingle());
 const i=ok(await c.from('hc_auth_institutions').select('active').eq('id',inst).maybeSingle());if(!m?.active||!i?.active)throw Error('Sin acceso a esta institución.');return{username:u.username,role:m.role,global:false,institutionId:inst,user:u};
}
function staff(a:any){if(!a.global&&!['admin','administrativo','medico','enfermero','bioquimico','microbiologo','imagenologo','nutricionista','kinesiologo','hemoterapia'].includes(a.role))throw Error('Acceso profesional no autorizado.');}
function admin(a:any){if(!a.global&&a.role!=='admin')throw Error('Sólo Hospitalito o Administración de esta institución.');}
function client(a:any){if(a.role!=='cliente')throw Error('Acceso exclusivo del cliente.');}
async function institution(c:any,id:string){const i=ok(await c.from('hc_auth_institutions').select('id,data_institution_id,name,display_name,active,logo_data').eq('id',id).single());if(!i.active)throw Error('Institución deshabilitada.');return i;}
async function stateValue(c:any,dataId:string,bucket:string){const rows=ok(await c.from('hc_state').select('payload').eq('institution_id',dataId).eq('bucket',bucket).eq('deleted',false).limit(10));return rows?.[0]?.payload?.value;}
function fileData(file:any,imageOnly=false){
 const data=text(file?.data,7000000),match=data.match(/^data:(image\/(?:png|jpeg|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/);if(!match||imageOnly&&!match[1].startsWith('image/'))throw Error('Formato de archivo no admitido.');
 const binary=atob(match[2]);if(binary.length<10||binary.length>5000000)throw Error('El archivo debe pesar menos de 5 MB.');const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
 const valid=match[1]==='image/jpeg'?bytes[0]===255&&bytes[1]===216:match[1]==='image/png'?bytes[0]===137&&bytes[1]===80&&bytes[2]===78:match[1]==='image/webp'?binary.startsWith('RIFF')&&binary.slice(8,12)==='WEBP':binary.startsWith('%PDF-');if(!valid)throw Error('El contenido no coincide con el formato.');
 return{bytes,mime:match[1],name:text(file?.name||'archivo',150)};
}
async function upload(c:any,file:any,prefix:string,imageOnly=false){const f=fileData(file,imageOnly),path=prefix+'/'+crypto.randomUUID();ok(await c.storage.from(BUCKET).upload(path,f.bytes,{contentType:f.mime,upsert:false}));return{path,name:f.name,mime:f.mime};}
function safeDate(value:any){const s=text(value,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s+'T12:00:00Z'))||new Date(s+'T12:00Z').toISOString().slice(0,10)!==s)throw Error('Fecha inválida.');return s;}
function cleanWeekly(raw:any){const days:any={};for(let d=0;d<7;d++){const item=raw?.days?.[d]||raw?.days?.[d===0?7:d]||{};const start=text(item.start||'08:00',5),end=text(item.end||'12:00',5),minutes=Number(item.minutes||30);if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(end)||item.active&&start>=end||![10,15,20,30,40,60].includes(minutes))throw Error('Revisá los horarios.');days[d]={active:!!item.active,start,end,minutes};}return{days,updatedAt:new Date().toISOString()};}
function cleanPosition(p:any){const latitude=p.latitude===''||p.latitude==null?null:Number(p.latitude),longitude=p.longitude===''||p.longitude==null?null:Number(p.longitude);if(latitude!==null&&(!Number.isFinite(latitude)||Math.abs(latitude)>90)||longitude!==null&&(!Number.isFinite(longitude)||Math.abs(longitude)>180)||(latitude===null)!==(longitude===null))throw Error('Coordenadas inválidas.');return{latitude,longitude};}
function identityError(code:string,message:string){return Object.assign(new Error(message),{code});}
const literalLike=(value:string)=>value.replace(/[\\%_]/g,c=>'\\'+c);
function validUsername(username:string){return /^[a-z0-9][a-z0-9_.+@-]{2,99}$/.test(username)&&(!username.includes('@')||/^[^@\s]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(username))&&!['admin','hospitalito'].includes(username);}
async function register(c:any,b:any,req:Request){
 let operator:any=null;
 if(b.assisted===true){
  const site=text(b.institutionId);
  if(b.visit&&b.device&&site){
   const confirmed=ok(await c.rpc('hc344_workspace',{op:'client',args:{site,visit:await hash(String(b.visit)),device:await hash(String(b.device))}}));
   if(confirmed!==site)throw Error('Verificá la vinculación.');
   operator={username:'admin'};
  }else{
   operator=await actor(c,text(b.token,300),site);
   if(!operator.global&&(!site||operator.institutionId!==site||!['admin','administrativo'].includes(operator.role)))throw Error('Sin acceso a esta institución.');
  }
 }
 const username=text(b.username,101).toLowerCase(),password=String(b.password||''),legal_name=text(b.name,150),dni=text(b.dni,20).replace(/\D/g,''),dob=safeDate(b.dob);
 if(!validUsername(username)||!username.includes('@'))throw identityError('INVALID_USERNAME','Escribí un correo electrónico válido.');
 await verifiedEmail(c,username,b.emailProof);
 if(password.length<10||password.length>200)throw Error('Usá una contraseña de 10 a 200 caracteres.');
 if(!legal_name||!/^\d{6,9}$/.test(dni)||dob>new Date().toISOString().slice(0,10)||dob<'1900-01-01')throw Error('Revisá nombre, DNI y nacimiento.');
 if(b.confirmedData!==true)throw Error('Confirmá tus datos y el uso de las fotos para verificar tu identidad.');
 if(!operator){
 if(!b.document?.data)throw identityError('MISSING_FRONT','Agregá la foto del frente del DNI.');
 if(!b.documentBack?.data)throw identityError('MISSING_BACK','Agregá también la foto del dorso del DNI.');
 fileData(b.document,true);fileData(b.documentBack,true);
 if(b.document.data===b.documentBack.data)throw Error('Las dos fotos son iguales. Agregá el frente y el dorso del DNI.');
 }
 const ip=text(req.headers.get('x-forwarded-for')||'unknown',200).split(',')[0];
 const rate=ok(await c.rpc('hc289_rate_hit',{p_key:await hash('signup:'+ip),p_limit:8,p_seconds:3600}));if(!rate)throw Error('Demasiados intentos. Reintentá más tarde.');
 // A username is a literal value: underscores and percent signs are not wildcards.
 const existing=ok(await c.from('hc_auth_users').select('username').ilike('username',literalLike(username)).limit(1));
 if(existing.length)throw identityError('USERNAME_TAKEN','Ese correo o usuario ya tiene una cuenta. Iniciá sesión o elegí otro.');
 const institutionId=text(b.institutionId);if(institutionId)await institution(c,institutionId);
 const saved:Array<any>=[];let created=false;
 try{
   if(!operator){
   saved.push(await upload(c,b.document,'identity/'+username+'/front',true));
   saved.push(await upload(c,b.documentBack,'identity/'+username+'/back',true));
   saved[0].upright=b.document.upright===true;
   saved[1].upright=b.documentBack.upright===true;
   }
   const salt=crypto.getRandomValues(new Uint8Array(16)),iterations=210000,key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
   const derived=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations},key,256);
   ok(await c.from('hc_auth_users').insert({username,name:legal_name,email:username,verified_email:username,default_role:'cliente',profile:{preferences:{showSyncStatus:false}},password_salt:hex(salt),password_hash:hex(new Uint8Array(derived)),password_iterations:iterations,active:false,legacy_migrated:true}));created=true;
   // Keep the original front column for existing accounts and clients. The reverse is server-owned profile metadata.
   ok(await c.from('hc_portal_clients').insert({username,legal_name,dni,dob,document_path:operator?"":saved[0].path,profile:{email:username.includes('@')?username:'',identityDocuments:operator?{}:{front:saved[0],back:saved[1]}}}));
   if(institutionId)ok(await c.from('hc_portal_verifications').insert({username,institution_id:institutionId}));
   await audit(c,operator||{username},'register',institutionId,username,{identity:'pending',documentSides:operator?[]:['front','back']});
   ok(await c.from('hc_auth_users').update({active:true}).eq('username',username));
   return{ok:true,username,pending:true};
 }catch(error){
   if(created){await c.from('hc_portal_verifications').delete().eq('username',username);await c.from('hc_portal_clients').delete().eq('username',username);await c.from('hc_auth_users').delete().eq('username',username);}
   if(saved.length)await c.storage.from(BUCKET).remove(saved.map(f=>f.path));
   if((error as any)?.code==='23505'&&!created)throw identityError('USERNAME_TAKEN','Ese correo o usuario ya tiene una cuenta. Iniciá sesión o elegí otro.');
   throw error;
 }
}
async function identityDocuments(c:any,username:string){
 const p=ok(await c.from('hc_portal_clients').select('document_path,profile').eq('username',username).single());
 const paths=[{side:'front',path:p.document_path},{side:'back',path:p.profile?.identityDocuments?.back?.path}].filter(f=>f.path);
 const documents=await Promise.all(paths.map(async entry=>{
   const storage=c.storage.from(BUCKET);
   const rotated=await readRotation(storage,entry.path);
   const file=rotated?.file||ok(await storage.download(entry.path));
   const upright=!!rotated||p.profile?.identityDocuments?.[entry.side]?.upright===true;
   if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error('La foto guardada no tiene un formato admitido.');
   const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16000)binary+=String.fromCharCode(...bytes.slice(i,i+16000));
   return{side:entry.side,upright,turns:rotated?.turns||0,data:'data:'+file.type+';base64,'+btoa(binary)};
 }));
 return{ok:true,documents,data:documents.find(f=>f.side==='front')?.data||''};
}

async function profile(c:any,a:any){client(a);const p=ok(await c.from('hc_portal_clients').select('username,legal_name,dni,dob,profile,created_at').eq('username',a.username).single());const links=ok(await c.from('hc_portal_verifications').select('institution_id,status,patient_id,reviewed_at,note').eq('username',a.username));return{ok:true,client:p,verifications:links};}
async function verified(c:any,username:string,inst:string){const link=ok(await c.from('hc_portal_verifications').select('*').eq('username',username).eq('institution_id',inst).maybeSingle());if(link?.status!=='verified')throw Error('Identidad pendiente de verificación en esta institución.');return link;}
async function directory(c:any){
 const institutions=ok(await c.from('hc_portal_institutions').select('*').eq('enabled',true)),ids=institutions.map((i:any)=>i.institution_id);if(!ids.length)return{ok:true,institutions:[],providers:[]};
 const [ir,pr]=await Promise.all([c.from('hc_auth_institutions').select('id,name,display_name,logo_data,active').in('id',ids).eq('active',true),c.from('hc_portal_providers').select('id,username,institution_id,specialty,description,telemedicine,private_practice,address').in('institution_id',ids).eq('public_visible',true)]);
 const irs=ok(ir),prs=ok(pr).filter((p:any)=>irs.some((i:any)=>i.id===p.institution_id));const names=[...new Set(prs.map((p:any)=>p.username))];
 const us=names.length?ok(await c.from('hc_auth_users').select('username,name,default_role,profile,active').in('username',names).eq('active',true)):[];
 const ms=names.length?ok(await c.from('hc_auth_memberships').select('username,institution_id,role').in('username',names).in('institution_id',ids).eq('active',true)):[];
 return{ok:true,institutions:irs.map((i:any)=>({...institutions.find((x:any)=>x.institution_id===i.id),id:i.id,name:i.display_name||i.name,logo:i.logo_data})),providers:prs.flatMap((p:any)=>{const u=us.find((u:any)=>u.username===p.username),m=ms.find((m:any)=>m.username===p.username&&m.institution_id===p.institution_id);return u&&m?[{...p,name:u.name,role:m.role,photo:text(u.profile?.photo,400000)}]:[];})};
}
async function provider(c:any,id:string){const p=ok(await c.from('hc_portal_providers').select('*').eq('id',id).single());return p;}
async function providerAuthority(c:any,a:any,p:any){staff(a);if(!a.global&&p.institution_id!==a.institutionId)throw Error('Agenda de otra institución.');if(!a.global&&a.role!=='admin'&&p.username!==a.username)throw Error('Sólo podés modificar tu propia agenda.');}
async function busyFor(c:any,p:any,from:string,to:string){
 const others=ok(await c.from('hc_portal_providers').select('id').eq('username',p.username));const ids=others.map((x:any)=>x.id);
 const [br,bl,priv]=await Promise.all([
   c.from('hc_portal_bookings').select('starts_at,ends_at,status').in('provider_id',ids).in('status',['pending','confirmed']).gt('ends_at',from).lt('starts_at',to),
   c.from('hc_portal_blocks').select('starts_at,ends_at').in('provider_id',ids).lt('starts_at',to).gt('ends_at',from),
   c.rpc('hc317_private_busy',{who:p.username,first_at:from,last_at:to})
 ]);
 const busy=[...ok(br),...ok(bl)].map((x:any)=>({start:x.starts_at,end:x.ends_at}));
 busy.push(...ok(priv).map((x:any)=>({start:x.start_at,end:x.end_at})));
 const memberships=ok(await c.from('hc_auth_memberships').select('institution_id').eq('username',p.username).eq('active',true));const institutions=memberships.length?ok(await c.from('hc_auth_institutions').select('data_institution_id').in('id',memberships.map((m:any)=>m.institution_id)).eq('active',true)):[];
 for(const inst of institutions){const arr=await stateValue(c,inst.data_institution_id,'appointments');for(const a of Array.isArray(arr)?arr:[]){if(a.doctorId!==p.username||['cancelado','cancelled','anulado'].includes(a.status))continue;const start=new Date(String(a.date)+'T'+String(a.time)+'-03:00');const finish=+start+(Number(a.durationMinutes||a.minutes)||30)*60000;if(Number.isFinite(+start)&&finish>Date.parse(from)&&+start<Date.parse(to))busy.push({start:start.toISOString(),end:new Date(finish).toISOString()});}}
 return busy;
}
async function effectiveWeekly(c:any,p:any){if(p.private_practice)return p.weekly;const i=await institution(c,p.institution_id),s=await stateValue(c,i.data_institution_id,'doctorSchedules'),n=s?.[p.username];return n?.days&&Date.parse(n.updatedAt?(/(Z|[+-]\d{2}:\d{2})$/.test(n.updatedAt)?n.updatedAt:n.updatedAt+'-03:00'):'1970-01-01Z')>Date.parse(p.weekly?.updatedAt||'1970-01-01')?n:p.weekly;}
async function calendar(c:any,p:any,month:string){
 p={...p,weekly:await effectiveWeekly(c,p)};
 if(!/^\d{4}-\d{2}$/.test(month))throw Error('Mes inválido.');const from=new Date(month+'-01T00:00:00-03:00');if(!Number.isFinite(+from))throw Error('Mes inválido.');const until=new Date(Date.UTC(from.getUTCFullYear(),from.getUTCMonth()+1,1,3));
 const busy=await busyFor(c,p,from.toISOString(),until.toISOString()),days:any[]=[];for(let n=0;n<31;n++){const date=new Date(+from+n*86400000),local=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);if(!local.startsWith(month))break;const dow=new Date(local+'T12:00Z').getUTCDay(),d=p.weekly?.days?.[dow],slots:any[]=[];if(d?.active){let minute=Number(d.start.slice(0,2))*60+Number(d.start.slice(3)),end=Number(d.end.slice(0,2))*60+Number(d.end.slice(3)),span=Number(d.minutes)||30;while(minute+span<=end){const clock=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0'),start=Date.parse(local+'T'+clock+':00-03:00'),finish=start+span*60000;slots.push({local:local+'T'+clock,start:new Date(start).toISOString(),end:new Date(finish).toISOString(),available:start>Date.now()&&!busy.some(b=>Date.parse(b.start)<finish&&Date.parse(b.end)>start)});minute+=span;}}days.push({date:local,slots,total:slots.length,free:slots.filter(s=>s.available).length});}
 return{ok:true,days,externalConnected:false};
}
function publicOrder(r:any){return{id:r.id,institutionId:r.institution_id,kind:r.kind,requestedText:r.requested_text,status:r.status,createdAt:r.created_at,publishedAt:r.published_at,revision:r.revision,text:r.status==='published'?r.report_text:'',files:r.status==='published'?(r.report_files||[]).map((f:any,i:number)=>({index:i,name:f.name,mime:f.mime})):[]};}
const STUDY_TABLE='hc_institution_study_reports';
const STUDY_COLUMNS='id,institution_id,patient_id,title,report,attachment,created_at,author_name,created_by,published_at,admission_id';
const STUDY_WRITERS=['medico','imagenologo'];
const STUDY_READERS=[...STUDY_WRITERS,'observador'];
const studyUuid=(value:unknown)=>/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(value||''));

function studySummary(row:any,author='',institutionName=''){
 return {
   id:row.id,institutionId:row.institution_id,institutionName,admissionId:row.admission_id||null,patientId:row.patient_id,
   kind:'image',source:'clinical-study',title:row.title,text:row.report,date:row.created_at,
   authorName:row.author_name,attachmentName:row.attachment?.name||'',
   published:!!row.published_at,canPublish:!!author&&row.created_by===author
 };
}

async function studyAccess(c:any,a:any,inst:string,write=false){
 const roles=write?STUDY_WRITERS:STUDY_READERS;
 if(!inst||a.institutionId!==inst||!roles.includes(a.role))throw Error('Acceso a informes de estudios no autorizado.');
 const site=await institution(c,inst);
 if(write){
   const permission=ok(await c.rpc('hc284_access_mode',{p_data_id:site.data_institution_id,p_username:a.username}));
   if(permission==='ro')throw Error('La licencia permite consultar los informes.');
 }
 return site;
}

async function clinicalStudyAction(c:any,a:any,inst:string,action:string,b:any){
 if(action==='clinicalStudyFile'){
   const id=text(b.id,50);
   if(!inst||!studyUuid(id))throw Error('Informe no disponible.');
   if(a.role==='cliente')await institution(c,inst);
   else await studyAccess(c,a,inst);
   const row=ok(await c.from(STUDY_TABLE).select('id,patient_id,published_at,attachment').eq('institution_id',inst).eq('id',id).maybeSingle());
   if(!row?.attachment)throw Error('Informe no disponible.');
   if(a.role==='cliente'){
     const link=await verified(c,a.username,inst);
     if(!row.published_at||!link.patient_id||String(link.patient_id)!==String(row.patient_id))throw Error('Informe no disponible.');
   }
   await audit(c,a,'open_clinical_study',inst,id);
   const signed=ok(await c.storage.from(BUCKET).createSignedUrl(row.attachment.path,60));
   return response({ok:true,url:signed.signedUrl,name:row.attachment.name,mime:row.attachment.mime});
 }

 const site=await studyAccess(c,a,inst,action!=='clinicalStudyList');
 const patientId=text(b.patientId,160);
 if(!patientId)throw Error('Seleccioná un paciente.');
 if(action==='clinicalStudyList'){
   const offset=Number(b.offset||0);if(!Number.isSafeInteger(offset)||offset<0||offset>20000)throw Error('Pagina no valida');
   const reports=ok(await c.from(STUDY_TABLE).select(STUDY_COLUMNS).eq('institution_id',inst).eq('patient_id',patientId).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+200));
   const author=STUDY_WRITERS.includes(a.role)?a.username:'';
   return response({ok:true,more:reports.length>200,reports:reports.slice(0,200).map((row:any)=>studySummary(row,author))});
 }
 if(action==='clinicalStudyPublish'){
   const id=text(b.id,50);
   if(!studyUuid(id)||typeof b.published!=='boolean')throw Error('Solicitud de publicación inválida.');
   const row=ok(await c.from(STUDY_TABLE).update({published_at:b.published?new Date().toISOString():null})
     .eq('id',id).eq('institution_id',inst).eq('patient_id',patientId).eq('created_by',a.username)
     .select(STUDY_COLUMNS).maybeSingle());
   if(!row)throw Error('El autor del informe puede cambiar su publicación.');
   await audit(c,a,b.published?'publish_clinical_study':'withdraw_clinical_study',inst,id);
   return response({ok:true,report:studySummary(row,a.username)});
 }
 const id=text(b.requestId,50),title=text(b.title,160),report=text(b.report,15000);
 if(!studyUuid(id)||!title||!report&&!b.attachment)throw Error('Indicá el estudio y agregá un informe o un archivo.');
 const prior=ok(await c.from(STUDY_TABLE).select(STUDY_COLUMNS).eq('id',id).eq('institution_id',inst).eq('patient_id',patientId).eq('created_by',a.username).maybeSingle());
 if(prior)return response({ok:true,report:studySummary(prior,a.username)});
 const admissionId=text(b.admissionId,160)||null;
 if(admissionId){
   const reg=await stateValue(c,site.data_institution_id,'registry');
   if(!Array.isArray(reg)||!reg.some((r:any)=>r.id===admissionId&&r.patientId===patientId&&r.active!==false))throw Error('La internación cambió. Abrí el episodio correcto.');
 }
 const patients=await stateValue(c,site.data_institution_id,'patients');
 if(!Array.isArray(patients)||!patients.some((patient:any)=>String(patient.id)===patientId))throw Error('Esperá a que se sincronice la ficha de este paciente.');
 let attachment:any=null,committed=false;
 try{
   if(b.attachment)attachment=await upload(c,b.attachment,'clinical-studies/'+encodeURIComponent(inst)+'/'+id);
   const saved=await c.from(STUDY_TABLE).insert({
     id,institution_id:inst,patient_id:patientId,title,report,attachment,admission_id:admissionId,
     created_by:a.username,author_name:text(a.user?.name||a.username,160),published_at:b.published===true?new Date().toISOString():null
   }).select(STUDY_COLUMNS).single();
   if(saved.error?.code==='23505'){
     const retry=ok(await c.from(STUDY_TABLE).select(STUDY_COLUMNS).eq('id',id).eq('institution_id',inst).eq('patient_id',patientId).eq('created_by',a.username).maybeSingle());
     if(retry)return response({ok:true,report:studySummary(retry,a.username)});
   }
   const row=ok(saved);
   committed=true;
   await audit(c,a,b.published===true?'publish_clinical_study':'save_clinical_study',inst,id);
   return response({ok:true,report:studySummary(row,a.username)});
 }finally{
   if(attachment&&!committed){
     // If the response to the write was lost, keep any object referenced by the committed row.
     const saved=await c.from(STUDY_TABLE).select('attachment').eq('id',id).maybeSingle();
     if(!saved.error&&saved.data?.attachment?.path!==attachment.path)await c.storage.from(BUCKET).remove([attachment.path]);
   }
 }
}

function reportContent(item:any,field:string){
 const lab=field==='labResults';
 const text=String(lab?(item.prettyText||item.resultText||item.text||item.freeNote||''):(item.report||item.prettyText||item.resultText||item.text||''));
 const files=(!lab&&Array.isArray(item.files)?item.files:[]).filter((f:any)=>/^data:(application\/pdf|image\/(jpeg|png|webp));base64,[a-z0-9+/=]+$/i.test(f?.dataUrl||'')).map((f:any)=>({name:String(f.name||'Adjunto'),data:f.dataUrl}));
 return {id:String(item.id),field,title:lab?'Laboratorio':String(item.study||'Estudio'),text,files,date:item.editedAt||item.reportedAt||item.reported_at,author:item.reportedBy};
}
const REPORT_PERMISSIONS='hc_clinical_report_permissions';
async function reportAction(c:any,a:any,inst:string,b:any){
 const field=b.field,id=text(b.id,160),patientId=text(b.patientId,160);
 if(!['labResults','imageResults'].includes(field)||!id||!inst)throw Error('Informe inválido.');
 const site=await institution(c,inst);
 const downloading=b.action==='publishedClinicalFile';
 let pid=patientId;
 if(downloading){
   client(a);
   const link=await verified(c,a.username,inst);
   pid=link?.patient_id;
   if(!pid||field!=='imageResults')throw Error('Estudio no disponible.');
 }else{
   if(!pid||a.institutionId!==inst||!['medico',field==='labResults'?'bioquimico':'imagenologo'].includes(a.role))throw Error('Acceso no autorizado.');
   const permission=ok(await c.rpc('hc284_access_mode',{p_data_id:site.data_institution_id,p_username:a.username}));
   if(permission==='ro')throw Error('Acceso de solo lectura.');
 }
 const state=ok(await c.from('hc_state').select('payload').eq('institution_id',site.data_institution_id).eq('bucket','clinical').eq('record_id',pid+'::'+field).eq('deleted',false).maybeSingle());
 const item=state?.payload?.value?.find((r:any)=>String(r?.id)===id&&!r.deletedAt&&!r.deleted);
 if(!item||!item.reportedBy||!item.reportedAt)throw Error('El informe todavía no está sincronizado.');
 const report=reportContent(item,field);
 const digest=await hash(JSON.stringify(report));
 const key={institution_id:inst,patient_id:pid,field,result_id:id};
 if(downloading){
   const permit=ok(await c.from(REPORT_PERMISSIONS).select('published').match({...key,author:item.reportedBy,digest,published:true}).maybeSingle());
   const file=Number.isInteger(b.index)&&report.files[b.index];
   if(!permit||!file)throw Error('Adjunto no disponible.');
   await audit(c,a,'read_published_attachment',inst,id,{field,index:b.index});
   return response({ok:true,...file});
 }
 if(item.reportedBy!==a.username)throw Error('Solo el autor puede autorizar la publicación.');
 if(b.digest!==digest)throw Error('Esperá a que se sincronice la última versión y volvé a intentar.');
 if(!report.text.trim()&&!report.files.length)throw Error('Se necesita texto, un PDF o una imagen.');
 if(b.action==='reportVisibility'){
   const r=ok(await c.from(REPORT_PERMISSIONS).select('published').match({...key,author:a.username,digest}).maybeSingle());
   return response({ok:true,published:r?.published===true});
 }
 if(typeof b.published!=='boolean')throw Error('Elegí si querés publicar este informe.');
 ok(await c.from(REPORT_PERMISSIONS).upsert({...key,author:a.username,digest,published:b.published,changed_at:new Date().toISOString()}));
 await audit(c,a,b.published?'authorize_report':'withdraw_report',inst,id,{field});
 return response({ok:true,published:b.published});
}
async function clientData(c:any,a:any){
 client(a);const links=ok(await c.from('hc_portal_verifications').select('institution_id,patient_id,status').eq('username',a.username).eq('status','verified'));
 const [br,or]=await Promise.all([c.from('hc_portal_bookings').select('id,starts_at,ends_at,status,provider_id,reason,telemedicine').eq('username',a.username).order('starts_at',{ascending:false}).limit(300),c.from('hc_portal_orders').select('*').eq('username',a.username).order('created_at',{ascending:false}).limit(300)]);
 const results:any[]=[],admissions:any[]=[];
 for(const link of links){const inst=await institution(c,link.institution_id);if(!link.patient_id)continue;const fields=['labResults','microResults','imageResults'],ids=fields.map(f=>link.patient_id+'::'+f);const rows=ok(await c.from('hc_state').select('record_id,payload').eq('institution_id',inst.data_institution_id).eq('bucket','clinical').in('record_id',ids).eq('deleted',false));
  const permissions=ok(await c.from(REPORT_PERMISSIONS).select('field,result_id,author,digest').eq('institution_id',inst.id).eq('patient_id',link.patient_id).eq('published',true));
  for(const row of rows){
   const field=fields.find(f=>row.record_id===link.patient_id+'::'+f);
   if(!field)continue;
   for(const item of Array.isArray(row.payload?.value)?row.payload.value:[]){
    if(item?.deletedAt||item?.deleted||(!item?.reportedAt&&!item?.reported_at))continue;
    if(field==='microResults'){
      results.push({id:String(item.id),institutionId:inst.id,institutionName:inst.display_name||inst.name,kind:'micro',date:item.editedAt||item.reportedAt||item.reported_at,text:text(item.prettyText||item.resultText||item.text,40000)});
      continue;
    }
    const permit=permissions.find((p:any)=>p.field===field&&p.result_id===String(item.id)&&p.author===item.reportedBy);
    if(!permit)continue;
    const report=reportContent(item,field);
    if(permit.digest!==await hash(JSON.stringify(report)))continue;
    results.push({id:report.id,institutionId:inst.id,institutionName:inst.display_name||inst.name,
     kind:field==='labResults'?'lab':'image',source:'approved-result',date:report.date,title:report.title,text:report.text,
     files:report.files.map((f:any)=>f.name)});
   }
  }
  const published=ok(await c.from(STUDY_TABLE).select(STUDY_COLUMNS).eq('institution_id',inst.id).eq('patient_id',link.patient_id).not('published_at','is',null).order('created_at',{ascending:false}).limit(200));
  results.push(...published.map((row:any)=>studySummary(row,'',inst.display_name||inst.name)));
  const archived=await stateValue(c,inst.data_institution_id,'archive');for(const item of Array.isArray(archived)?archived:[]){if(String(item.patientId||item.patient?.id||'')!==link.patient_id)continue;admissions.push({id:String(item.id),institutionName:inst.display_name||inst.name,date:item.date||item.closedAt||item.admission?.closedAt||'',start:item.admission?.admDateTime||'',destination:text(item.destination,150),summary:text(item.historySnapshot?.modules?.epicrisisFull?.prettyText||item.epicrisis?.prettyText||'',40000)});}
 }
 return{ok:true,bookings:ok(br),orders:ok(or).filter((o:any)=>links.some((l:any)=>l.institution_id===o.institution_id)).map(publicOrder),results,admissions};
}
const reportRoles:any={lab:'bioquimico',micro:'microbiologo',image:'imagenologo'};
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:CORS});if(req.method!=='POST')return response({ok:false,error:'Método no permitido.'},405);
 try{
 pub(req);const raw=await req.text();if(raw.length>14500000)throw Error('Solicitud demasiado grande.');const b=JSON.parse(raw||'{}'),action=text(b.action),c=db();
 if(action==='register')return response(await register(c,b,req));
 if(action==='directory')return response(await directory(c));
 const inst=text(b.institutionId),a=await actor(c,text(b.token,300),inst);
 if(action==='me')return response(await profile(c,a));
 if(['reportVisibility','changeReportVisibility','publishedClinicalFile'].includes(action))return await reportAction(c,a,inst,b);
 if(action==='saveIdentityRotation'){
   let username=a.username;
   if(inst){
     admin(a);await institution(c,inst);
     const link=ok(await c.from('hc_portal_verifications').select('username').eq('username',text(b.username)).eq('institution_id',inst).maybeSingle());
     if(!link)throw Error('No hay solicitud de verificación.');
     username=link.username;
   }else client(a);
   const p=ok(await c.from('hc_portal_clients').select('document_path,profile').eq('username',username).single());
   const path=b.side==='front'?p.document_path:b.side==='back'?p.profile?.identityDocuments?.back?.path:null;
   if(!path)throw Error('No hay foto disponible.');
   await saveRotation(c.storage.from(BUCKET),path,b.turns,b.base);
   await audit(c,a,'rotate_identity',inst,username,{side:b.side,turns:b.turns});
   return response({ok:true});
 }
 if(action==='addMyIdentityDocuments'){
   client(a);
   const mine=ok(await c.from('hc_portal_clients').select('document_path,profile,updated_at').eq('username',a.username).single());
   if(mine.document_path||mine.profile?.identityDocuments?.back?.path)throw Error('Ya hay un DNI guardado.');
   fileData(b.document,true);fileData(b.documentBack,true);
   if(b.document.data===b.documentBack.data||!b.confirmedData)throw Error('Confirmá las dos caras del DNI.');
   if(!ok(await c.rpc('hc289_rate_hit',{p_key:await hash('document:'+a.username),p_limit:8,p_seconds:3600})))throw Error('Reintentá más tarde.');
   const saved:any[]=[];
   try{
    saved.push(await upload(c,b.document,'identity/'+a.username+'/front',true));
    saved.push(await upload(c,b.documentBack,'identity/'+a.username+'/back',true));
    const profile={...mine.profile,identityDocuments:{front:saved[0],back:saved[1]}};
    const written=ok(await c.from('hc_portal_clients').update({document_path:saved[0].path,profile,updated_at:new Date().toISOString()}).eq('username',a.username).eq('document_path','').eq('updated_at',mine.updated_at).select('username').maybeSingle());
    if(!written){await c.storage.from(BUCKET).remove(saved.map(f=>f.path));throw Error('Tu perfil cambió. Volvé a abrirlo.')}
   }catch(error){
    if(saved.length===1)await c.storage.from(BUCKET).remove([saved[0].path]);
    throw error
   }
   await audit(c,a,'add_own_identity','',a.username);
   return response({ok:true})
 }
 if(action==='myIdentityDocuments'){client(a);const result=await identityDocuments(c,a.username);await audit(c,a,'view_own_identity','',a.username);return response(result);}
 if(['clinicalStudyList','clinicalStudyFile','clinicalStudySave','clinicalStudyPublish'].includes(action))return await clinicalStudyAction(c,a,inst,action,b);
 if(action==='clientData')return response(await clientData(c,a));
 if(action==='updateClientProfile'){client(a);const p=b.profile||{},position=cleanPosition(p);const old=ok(await c.from('hc_portal_clients').select('profile').eq('username',a.username).single());ok(await c.from('hc_portal_clients').update({profile:{...old.profile,address:text(p.address),phone:text(p.phone,80),email:text(p.email,200),...position},updated_at:new Date().toISOString()}).eq('username',a.username));return response(await profile(c,a));}
 if(action==='requestVerification'){client(a);await institution(c,inst);const existing=ok(await c.from('hc_portal_verifications').select('status').eq('username',a.username).eq('institution_id',inst).maybeSingle());if(existing?.status==='verified')return response({ok:true});ok(await c.from('hc_portal_verifications').upsert({username:a.username,institution_id:inst,status:'pending',note:''},{onConflict:'username,institution_id'}));return response({ok:true});}
 if(action==='pendingClients'){admin(a);await institution(c,inst);const links=ok(await c.from('hc_portal_verifications').select('*').eq('institution_id',inst).order('created_at',{ascending:false}).limit(150));const names=links.map((l:any)=>l.username),clients=names.length?ok(await c.from('hc_portal_clients').select('username,legal_name,dni,dob,profile').in('username',names)):[];const patients=await stateValue(c,(await institution(c,inst)).data_institution_id,'patients');return response({ok:true,clients:links.map((l:any)=>({...l,client:clients.find((p:any)=>p.username===l.username),matches:(Array.isArray(patients)?patients:[]).filter((p:any)=>String(p.dni||'').replace(/\D/g,'')===clients.find((x:any)=>x.username===l.username)?.dni).map((p:any)=>({id:p.id,name:[p.lastName,p.firstNames].filter(Boolean).join(', ')}))}))});}
 if(action==='identityDocument'){admin(a);await institution(c,inst);const link=ok(await c.from('hc_portal_verifications').select('username').eq('username',text(b.username)).eq('institution_id',inst).maybeSingle());if(!link)throw Error('No hay solicitud de verificación para esta institución.');const result=await identityDocuments(c,link.username);await audit(c,a,'view_identity',inst,link.username);return response(result);}
 if(action==='verifyIdentity'){admin(a);const i=await institution(c,inst),username=text(b.username),p=ok(await c.from('hc_portal_clients').select('dni').eq('username',username).single());const existing=ok(await c.from('hc_portal_verifications').select('username').eq('username',username).eq('institution_id',inst).maybeSingle());if(!existing)throw Error('El cliente debe solicitar la verificación en esta institución.');const status=['verified','rejected','revoked'].includes(b.status)?b.status:'verified',patientId=text(b.patientId,160);if(status==='verified'&&b.identityChecked!==true)throw Error('Confirmá la verificación de identidad realizada.');if(!text(b.note))throw Error('Registrá el fundamento de la verificación.');if(patientId){const rows=await stateValue(c,i.data_institution_id,'patients'),patient=(Array.isArray(rows)?rows:[]).find((r:any)=>String(r.id)===patientId);if(!patient||String(patient.dni||'').replace(/\D/g,'')!==p.dni)throw Error('La ficha elegida no coincide con el DNI verificado.');}ok(await c.from('hc_portal_verifications').update({status,patient_id:patientId,reviewed_by:a.username,reviewed_at:new Date().toISOString(),note:text(b.note,2000)}).eq('username',username).eq('institution_id',inst));await audit(c,a,'identity_'+status,inst,username,{patientId});return response({ok:true});}
 if(action==='institutionSettings'){admin(a);const i=await institution(c,inst),settings=ok(await c.from('hc_portal_institutions').select('*').eq('institution_id',inst).maybeSingle());return response({ok:true,institution:{id:i.id,name:i.display_name||i.name},settings});}
 if(action==='saveInstitutionSettings'){admin(a);if(!a.global)throw Error('Institución de solo lectura.');await institution(c,inst);const p=b.settings||{};if(p.enabled&&!text(p.address))throw Error('Indicá la dirección de la institución antes de publicarla.');ok(await c.from('hc_portal_institutions').upsert({institution_id:inst,enabled:!!p.enabled,address:text(p.address),phone:text(p.phone,80),...cleanPosition(p),external_connected:false,updated_at:new Date().toISOString()}));await audit(c,a,'institution_directory',inst);return response({ok:true});}
 if(action==='providerSettings'){staff(a);const i=await institution(c,inst),username=a.global||a.role==='admin'?text(b.username||a.username):a.username;const providers=ok(await c.from('hc_portal_providers').select('*').eq('institution_id',inst).eq('username',username));const schedules=await stateValue(c,i.data_institution_id,'doctorSchedules');return response({ok:true,providers,weekly:schedules?.[username]||{days:{}}});}
 if(action==='saveProvider'){staff(a);const i=await institution(c,inst),p=b.provider||{},username=a.global||a.role==='admin'?text(p.username||a.username):a.username,m=ok(await c.from('hc_auth_memberships').select('role').eq('username',username).eq('institution_id',inst).eq('active',true).maybeSingle());if(!m||!['medico','enfermero','bioquimico','microbiologo','imagenologo','nutricionista','kinesiologo','hemoterapia'].includes(m.role))throw Error('Se requiere un profesional activo de esta institución.');if(p.public_visible&&b.consentPublish!==true)throw Error('Confirmá publicar los datos profesionales.');const schedules=await stateValue(c,i.data_institution_id,'doctorSchedules'),weekly=cleanWeekly(p.weekly||schedules?.[username]||{});const row=ok(await c.from('hc_portal_providers').upsert({username,institution_id:inst,private_practice:!!p.private_practice,public_visible:!!p.public_visible,telemedicine:!!p.telemedicine,specialty:text(p.specialty,150),description:text(p.description,2000),address:text(p.address||'',500),weekly,updated_at:new Date().toISOString()},{onConflict:'username,institution_id,private_practice'}).select('*').single());await audit(c,a,'provider_settings',inst,username);return response({ok:true,provider:row});}
 if(action==='providerBlocks'){const p=await provider(c,text(b.providerId));await providerAuthority(c,a,p);return response({ok:true,blocks:ok(await c.from('hc_portal_blocks').select('*').eq('provider_id',p.id).order('starts_at'))});}
 if(action==='saveBlock'){const p=await provider(c,text(b.providerId));await providerAuthority(c,a,p);const start=new Date(String(b.start)),end=new Date(String(b.end));if(!Number.isFinite(+start)||!Number.isFinite(+end)||+start>=+end||+end-+start>366*86400000)throw Error('Intervalo inválido.');const busy=await busyFor(c,p,start.toISOString(),end.toISOString());if(busy.some((x:any)=>Date.parse(x.start)<+end&&Date.parse(x.end)>+start))throw Error('Hay turnos o bloqueos en ese período. Revisalos antes de bloquear.');ok(await c.from('hc_portal_blocks').insert({provider_id:p.id,starts_at:start.toISOString(),ends_at:end.toISOString(),created_by:a.username,note:text(b.note)}));await audit(c,a,'block',inst,p.id);return response({ok:true});}
 if(action==='removeBlock'){const block=ok(await c.from('hc_portal_blocks').select('*').eq('id',text(b.id)).single()),p=await provider(c,block.provider_id);await providerAuthority(c,a,p);ok(await c.from('hc_portal_blocks').delete().eq('id',block.id));await audit(c,a,'remove_block',inst,p.id);return response({ok:true});}
 if(action==='calendar'){const p=await provider(c,text(b.providerId));if(a.role==='cliente'){const d=await directory(c);if(!d.providers.some((x:any)=>x.id===p.id))throw Error('Agenda no publicada.');}else await providerAuthority(c,a,p);return response(await calendar(c,p,text(b.month,7)));}
 if(action==='book'){client(a);const p=await provider(c,text(b.providerId)),startLocal=text(b.startLocal,16);
 if(!ok(await c.rpc('hc335_new_booking',{patient_name:a.username,professional_name:p.username,site_id:p.institution_id})))throw Error('El servicio de nuevas reservas está suspendido. Consultá a administración.');
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(startLocal))throw Error('Horario inválido.');p.weekly=await effectiveWeekly(c,p);const day=new Date(startLocal.slice(0,10)+'T12:00Z').getUTCDay(),span=Number(p.weekly?.days?.[day]?.minutes)||30,start=new Date(startLocal+':00-03:00');if(!Number.isFinite(+start))throw Error('Horario inválido.');const booking=ok(await c.from('hc_portal_bookings').insert({provider_id:p.id,username:a.username,starts_at:start.toISOString(),ends_at:new Date(+start+span*60000).toISOString(),reason:text(b.reason,1000),telemedicine:!!b.telemedicine}).select('id,starts_at,ends_at,status').single());await audit(c,a,'book',p.institution_id,booking.id);return response({ok:true,booking});}
 if(action==='listBookings'){staff(a);const providers=ok(await c.from('hc_portal_providers').select('id,username').eq('institution_id',inst).eq('private_practice',false));const allowed=providers.filter((p:any)=>a.global||a.role==='admin'||p.username===a.username).map((p:any)=>p.id);const bookings=allowed.length?ok(await c.from('hc_portal_bookings').select('*').in('provider_id',allowed).order('starts_at',{ascending:false}).limit(300)):[];const names=[...new Set(bookings.map((b:any)=>b.username))],clients=names.length?ok(await c.from('hc_portal_clients').select('username,legal_name,dni').in('username',names)):[];return response({ok:true,bookings:bookings.map((b:any)=>({...b,client:clients.find((p:any)=>p.username===b.username)}))});}
 if(action==='joinWaitlist'||action==='myWaitlist'||action==='leaveWaitlist'){
   client(a);
   if(action==='joinWaitlist'){
     const firstDay=text(b.date,10);
     if(!/^\d{4}-\d{2}-\d{2}$/.test(firstDay))throw Error('Fecha inválida');
     const entry=ok(await c.rpc('hc317_join_waitlist',{
       patient:a.username,care_mode:text(b.mode,30),care_role:text(b.role,30),care_specialty:text(b.specialty,150),first_day:firstDay
     }));
     return response({ok:true,entry});
   }
   if(action==='leaveWaitlist'){
     ok(await c.from('hc_appointment_waitlist').delete().eq('id',text(b.id,40)).eq('username',a.username));
     return response({ok:true});
   }
   const today=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
   const entries=ok(await c.from('hc_appointment_waitlist').select('id,mode,role,specialty,from_day,until_day').eq('username',a.username).gte('until_day',today).order('from_day'));
   return response({ok:true,entries});
 }
 if(action==='rescheduleBooking'){
   client(a);
   const start=text(b.startLocal,16),previous=text(b.previousStart,40);
   if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start)||!Number.isFinite(Date.parse(previous)))throw Error('Horario inválido');
   const booking=ok(await c.rpc('hc317_change_institution_booking',{
     patient:a.username,booking:text(b.id,40),previous_start:previous,new_start:start+':00-03:00'
   }));
   const p=await provider(c,booking.provider_id);
   await audit(c,a,'booking_rescheduled',p.institution_id,booking.id,{previousStart:previous,startsAt:booking.starts_at});
   return response({ok:true,booking});
 }
 if(action==='bookingStatus'){
   const booking=ok(await c.from('hc_portal_bookings').select('*').eq('id',text(b.id)).single());
   const status=text(b.status);
   if(a.role==='cliente'){
     if(booking.username!==a.username||status!=='cancelled')throw Error('Reserva no autorizada.');
     ok(await c.rpc('hc317_change_institution_booking',{
       patient:a.username,booking:booking.id,previous_start:typeof b.previousStart==='string'?text(b.previousStart,40):booking.starts_at,new_start:null
     }));
     if(booking.status!=='cancelled'){
       const p=await provider(c,booking.provider_id);
       await audit(c,a,'booking_cancelled',p.institution_id,booking.id);
     }
   }else{
     const p=await provider(c,booking.provider_id);await providerAuthority(c,a,p);
     if(!['confirmed','cancelled','attended'].includes(status))throw Error('Estado inválido.');
     ok(await c.from('hc_portal_bookings').update({status,updated_at:new Date().toISOString()}).eq('id',booking.id));
     await audit(c,a,'booking_'+status,p.institution_id,booking.id);
   }
   return response({ok:true});
 }
 if(action==='linkedClients'){staff(a);await institution(c,inst);const links=ok(await c.from('hc_portal_verifications').select('username,patient_id').eq('institution_id',inst).eq('status','verified').limit(300));const users=links.length?ok(await c.from('hc_portal_clients').select('username,legal_name,dni').in('username',links.map((l:any)=>l.username))):[];return response({ok:true,clients:users});}
 if(action==='listOrders'){staff(a);let q=c.from('hc_portal_orders').select('*').eq('institution_id',inst).order('created_at',{ascending:false}).limit(300);if(['bioquimico','microbiologo','imagenologo'].includes(a.role))q=q.eq('kind',Object.keys(reportRoles).find(k=>reportRoles[k]===a.role));else if(!a.global&&!['admin','medico'].includes(a.role))throw Error('Bandeja no autorizada.');return response({ok:true,orders:ok(await q)});}
 if(action==='createOrder'){if(a.role!=='medico')throw Error('La solicitud debe emitirla un médico de la institución.');await verified(c,text(b.username),inst);if(!reportRoles[b.kind]||!text(b.text,4000))throw Error('Indicá servicio y estudios.');const order=ok(await c.from('hc_portal_orders').insert({institution_id:inst,username:text(b.username),kind:b.kind,requested_text:text(b.text,4000),requested_by:a.username}).select('*').single());await audit(c,a,'order',inst,order.id);return response({ok:true,order});}
 if(action==='saveReport'){staff(a);const order=ok(await c.from('hc_portal_orders').select('*').eq('id',text(b.id)).single());if(order.institution_id!==inst||a.role!==reportRoles[order.kind])throw Error('Sólo el servicio correspondiente puede informar.');await verified(c,order.username,inst);const body=text(b.text,50000),files:Array<any>=Array.isArray(b.keepFiles)?[...(order.report_files||[]),...(order.draft_files||[])].filter((f:any,i:number,all:any[])=>b.keepFiles.includes(f.path)&&all.findIndex(x=>x.path===f.path)===i):[];let added:any=null,committed=false;try{if(b.file){added=await upload(c,b.file,'reports/'+order.id);files.push(added);}if(!body&&!files.length)throw Error('El informe está vacío.');const result=ok(await c.rpc('hc289_save_report',{p_order:order.id,p_revision:Number(b.revision),p_author:a.username,p_text:body,p_files:files,p_publish:b.publish===true}));committed=true;await audit(c,a,b.publish?'publish_report':'draft_report',inst,order.id,{revision:result.revision});return response({ok:true,order:result});}catch(error){if(added&&!committed)await c.storage.from(BUCKET).remove([added.path]);throw error;}}
 if(action==='reportFile'){const order=ok(await c.from('hc_portal_orders').select('*').eq('id',text(b.id)).single());if(a.role==='cliente'){if(order.username!==a.username||order.status!=='published')throw Error('Informe no disponible.');await verified(c,a.username,order.institution_id);}else{staff(a);if(order.institution_id!==inst)throw Error('Informe de otra institución.');}const f=order.report_files?.[Number(b.index)];if(!f)throw Error('Archivo no disponible.');const url=ok(await c.storage.from(BUCKET).createSignedUrl(f.path,60));await audit(c,a,'download_report',order.institution_id,order.id);return response({ok:true,url:url.signedUrl,name:f.name});}
 throw Error('Acción no disponible.');
 }catch(error){const msg=String((error as any)?.message||error);return response({ok:false,error:msg,code:['USERNAME_TAKEN','INVALID_USERNAME','MISSING_FRONT','MISSING_BACK'].includes((error as any)?.code)?(error as any).code:undefined},/Sesión|sesión|acceso|autorizad/i.test(msg)?403:400);}
});
