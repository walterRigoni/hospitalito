import {saveRotation,readRotation} from './dni333.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type, apikey','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
const R=(body:any,status=200)=>new Response(JSON.stringify(body),{status,headers:CORS});
function db(){const keys=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}');return createClient(Deno.env.get('SUPABASE_URL')!,String(keys.default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||''),{auth:{persistSession:false,autoRefreshToken:false}})}
async function sha(s:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function actor(c:any,token:string,i:string){
 if(!token||!i)throw Error('Ingresá nuevamente y seleccioná la institución.');
 const h=await sha(token),[ss,us,ir]=await Promise.all([c.from('hc_seed_sessions').select('institution_id,expires_at').eq('token_hash',h).maybeSingle(),c.from('hc_auth_sessions').select('username,expires_at').eq('token_hash',h).maybeSingle(),c.from('hc_auth_institutions').select('active,data_institution_id').eq('id',i).maybeSingle()]);
 if(!ir.data?.active)throw Error('Institución no habilitada.');
 if(ss.data&&Date.parse(ss.data.expires_at)>Date.now()&&String(ss.data.institution_id)===i)return{username:'admin',role:'admin',dataId:ir.data.data_institution_id||i};
 if(!us.data||Date.parse(us.data.expires_at)<=Date.now())throw Error('Sesión vencida.');
 const [u,m]=await Promise.all([c.from('hc_auth_users').select('active,is_global_admin').eq('username',us.data.username).maybeSingle(),c.from('hc_auth_memberships').select('active,role').eq('username',us.data.username).eq('institution_id',i).maybeSingle()]);
 if(u.data?.active&&u.data.is_global_admin)return{username:us.data.username,role:'superadmin',dataId:ir.data.data_institution_id||i};
 if(!u.data?.active||!m.data?.active)throw Error('No tenés acceso a esta institución.');
 return{username:us.data.username,role:m.data.role,dataId:ir.data.data_institution_id||i};
}
const MIME:any={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',txt:'text/plain',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',doc:'application/msword'};
function permit(role:string,kind:string){return kind==='donor'||kind==='blood_unit'?role==='hemoterapia'||role==='admin':role==='medico'||role==='admin'}
function text(x:any,max=500){return String(x??'').trim().slice(0,max)}
function clean(kind:string,p:any){
 const fields=kind==='donor'?['name','document','dob','contact','address','group','rh','donationCode','donationAt','evaluation','evaluatedBy','consentRef','notes','patientId','justification']:['code','component','group','rh','phenotype','lot','origin','donorId','collectedAt','expiresAt','volume','location','status','patientId','compatibility','responsible','transfusedAt','notes'];
 const out:any={};for(const k of fields)out[k]=text(p[k],k==='notes'?2000:500);
 if(kind==='donor'){if(!out.name||!out.document)throw Error('Completá nombre y documento.');if(out.patientId&&!out.justification)throw Error('La vinculación a un paciente requiere justificación terapéutica.');}
 if(kind==='blood_unit'){
  if(!out.code||!out.component||!out.expiresAt||!out.origin)throw Error('Completá código único, componente, origen y vencimiento.');
  if(!['Cuarentena','Disponible','Reservada','Entregada','Transfundida','Devuelta','Descartada'].includes(out.status))throw Error('Estado de unidad inválido.');
  if(['Reservada','Entregada','Transfundida'].includes(out.status)&&!out.patientId)throw Error('Seleccioná el paciente receptor.');
  if(['Disponible','Reservada','Entregada','Transfundida'].includes(out.status)&&(!out.responsible||!out.compatibility))throw Error('Registrá validación / compatibilidad y responsable de Hemoterapia.');
  if(!Number.isFinite(Date.parse(out.expiresAt)))throw Error('Vencimiento inválido.');
  if(['Disponible','Reservada','Entregada'].includes(out.status)&&Date.parse(out.expiresAt)<Date.now())throw Error('La unidad está vencida: revisá su estado.');
  if(out.status==='Transfundida'&&(!Number.isFinite(Date.parse(out.transfusedAt))||Date.parse(out.transfusedAt)>Date.parse(out.expiresAt)))throw Error('Registrá una fecha de transfusión válida y anterior al vencimiento.');
 }
 return out;
}
const HC286_DEFAULT_PORTALS={portals:[{id:'informe-medico',name:'Informe Médico',url:'https://portal.informemedico.com.ar/'}],activeId:'informe-medico'};
function hc286PortalURL(raw:any){
 const url=new URL(String(raw||'').trim());
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password||!url.hostname||url.href.length>2048)throw Error('Ingresá una dirección web válida, sin usuario ni contraseña.');
 return url.href;
}
function hc286CleanPortals(raw:any){
 if(!Array.isArray(raw?.portals)||raw.portals.length>30)throw Error('Se admiten hasta 30 portales por institución.');
 const ids=new Set(),urls=new Set();
 const portals=raw.portals.map((p:any)=>{const id=String(p.id||'').trim(),name=String(p.name||'').trim();if(!/^[\w-]{1,80}$/.test(id)||!name||name.length>120||ids.has(id))throw Error('Revisá el nombre y el identificador de cada portal.');ids.add(id);const url=hc286PortalURL(p.url);if(urls.has(url))throw Error('Esa dirección ya está en la lista.');urls.add(url);return{id,name,url};});
 const activeId=String(raw.activeId||'');if(activeId&&!ids.has(activeId))throw Error('Seleccioná un portal de la lista.');return{portals,activeId:activeId||portals[0]?.id||''};
}
async function hc286ImagePortals(c:any,a:any,institutionId:string,b:any){
 if(a.role==='contabilidad')throw Error('Este rol no accede a los módulos clínicos.');
 const canManage=['admin','superadmin','medico','imagenologo'].includes(a.role);
 const old=await c.from('hc_imaging_portals').select('payload,revision').eq('institution_id',institutionId).maybeSingle();if(old.error)throw old.error;
 if(b.action==='imagePortals')return R({ok:true,config:old.data?.payload||HC286_DEFAULT_PORTALS,revision:Number(old.data?.revision||0),canManage});
 if(!canManage)throw Error('Tu rol puede elegir y abrir portales. Sólo Medicina, Imágenes o Administración pueden modificar la lista.');
 if(Number(b.revision)!==Number(old.data?.revision||0))return R({ok:false,error:'Otro usuario cambió los portales. Actualizá la lista antes de guardar.'},409);
 const payload=hc286CleanPortals(b.config),revision=Number(old.data?.revision||0)+1;
 const row={payload,revision,updated_by:a.username,updated_at:new Date().toISOString()};
 const saved=old.data?await c.from('hc_imaging_portals').update(row).eq('institution_id',institutionId).eq('revision',old.data.revision).select('revision'):await c.from('hc_imaging_portals').insert({institution_id:institutionId,...row}).select('revision');
 if(saved.error&&saved.error.code!=='23505')throw saved.error;if(!saved.data?.length)return R({ok:false,error:'Otro usuario cambió los portales. Actualizá la lista.'},409);
 return R({ok:true,config:payload,revision,canManage});
}

const intakeDniBucket='hospitalito-portal-private';
function intakePhoto(data:unknown){
  const match=typeof data==='string'&&data.length<=2800000?
    /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(data):null;
  if(!match)throw Error('La foto del DNI debe ser JPEG y pesar como máximo 2 MB.');
  const bytes=Uint8Array.from(atob(match[1]),value=>value.charCodeAt(0));
  if(bytes.length<8||bytes.length>2000000||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||
     bytes.at(-2)!==255||bytes.at(-1)!==217)throw Error('La foto del DNI es inválida o pesa más de 2 MB.');
  return bytes;
}
async function intakeDni(c:any,a:any,institutionId:string,b:any){
  const prefix='intake-dni/'+encodeURIComponent(institutionId)+'/';
  if(b.action==='readIntakeDni'){
    if(!['admin','administrativo','medico','enfermero'].includes(a.role))throw Error('Sin acceso a las fotos del DNI.');
    if(typeof b.id!=='string'||!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(b.id)||
       !['front','back'].includes(b.side))throw Error('Foto del DNI inválida.');
    const path=prefix+b.id+'/'+b.side+'.jpg',storage=c.storage.from(intakeDniBucket);
    const copies=b.upright===true?null:await storage.list(prefix+b.id);
    const rotated=copies?.data?.some((item:any)=>item.name===b.side+'.jpg.upright.jpg');
    const result=await storage.createSignedUrl(rotated?path+'.upright.jpg':path,60);
    if(result.error||!result.data?.signedUrl)throw Error('La foto del DNI no está disponible.');
    return R({ok:true,upright:b.upright===true||!!rotated,url:result.data.signedUrl});
  }
  if(!['admin','administrativo'].includes(a.role))throw Error('Sólo Administración puede adjuntar fotos de DNI al ingreso.');
  const license=await c.rpc('hc284_access_mode',{p_data_id:a.dataId,p_username:a.username});
  if(license.error)throw license.error;
  if(license.data==='ro')throw Error('La licencia permite consulta. Revisá Facturación para habilitar nuevas cargas.');
  if(b.action==='saveIntakeRotation'){
    if(typeof b.id!=='string'||!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(b.id)||
       !['front','back'].includes(b.side))throw Error('Foto del DNI inválida.');
    await saveRotation(c.storage.from(intakeDniBucket),prefix+b.id+'/'+b.side+'.jpg',b.turns,0);
    return R({ok:true});
  }
  const photos:[string,Uint8Array][]=[['front',intakePhoto(b.front)]];
  if(b.back!==undefined)photos.push(['back',intakePhoto(b.back)]);
  const id=crypto.randomUUID(),storage=c.storage.from(intakeDniBucket),uploaded:string[]=[];
  try{
    for(const [side,bytes] of photos){
      const path=prefix+id+'/'+side+'.jpg';
      const result=await storage.upload(path,bytes,{contentType:'image/jpeg',upsert:false,cacheControl:'0'});
      if(result.error)throw Error('No se pudieron guardar las fotos del DNI. Volvé a intentar.');
      uploaded.push(path);
    }
  }catch(error){
    if(uploaded.length)await storage.remove(uploaded).catch(()=>{});
    throw error;
  }
  return R({ok:true,document:{id,hasBack:photos.length===2,upright:{front:b.upright?.front===true,back:b.upright?.back===true}}});
}

Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:CORS});
 try{
  const keys=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}');if(!Object.values(keys).includes(req.headers.get('apikey')))throw Error('Aplicación no autorizada.');
  const b=await req.json(),c=db(),i=text(b.institutionId),a=await actor(c,text(b.token,500),i),act=text(b.action),kind=text(b.kind);
  if(['saveIntakeDni','readIntakeDni','saveIntakeRotation'].includes(act))return await intakeDni(c,a,i,b);
  if(['imagePortals','saveImagePortals'].includes(act))return await hc286ImagePortals(c,a,i,b);
  if(act==='saveInstitutionBrand'){
   if(!['admin','superadmin'].includes(a.role))throw Error('Sólo Administración y Hospitalito pueden cambiar el membrete.');const logo=text(b.logoData,500000);
   if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logo))throw Error('Logo inválido. Usá PNG, JPG o WebP.');
   const ir=await c.from('hc_auth_institutions').update({logo_data:logo,updated_at:new Date().toISOString()}).eq('id',i);if(ir.error)throw ir.error;
   for(let n=0;n<6;n++){
    const old=await c.from('hc_state').select('payload,revision').eq('institution_id',a.dataId).eq('bucket','inst').eq('record_id','main').maybeSingle();if(old.error)throw old.error;
    const branding:any={logoData:logo,updatedAt:new Date().toISOString(),updatedBy:a.username};
    if(b.programLogo){const pl=text(b.programLogo,300000);if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(pl))throw Error('Logo de Hospitalito inválido.');branding.programLogo=pl;}
    const row={payload:{...(old.data?.payload||{}),value:{...(old.data?.payload?.value||{}),...branding}},deleted:false,writer:a.username};
    const u=old.data?await c.from('hc_state').update(row).eq('institution_id',a.dataId).eq('bucket','inst').eq('record_id','main').eq('revision',old.data.revision).select('revision'):await c.from('hc_state').insert({institution_id:a.dataId,bucket:'inst',record_id:'main',sort_index:0,...row}).select('revision');
    if(u.error&&u.error.code!=='23505')throw u.error;if(u.data?.length)return R({ok:true,branding});
   }throw Error('Hubo otro cambio de membrete. Reintentá.');
  }
  if(a.role==='superadmin'||a.role==='contabilidad')throw Error('Este rol no accede a registros clínicos.');if(['save','uploadConsent','finishConsent','signConsent'].includes(act)){const l=await c.rpc('hc284_access_mode',{p_data_id:a.dataId,p_username:a.username});if(l.error)throw l.error;if(l.data==='ro')throw Error('La licencia permite consulta. Revisá Facturación para habilitar nuevas cargas.');}
  if(!['donor','blood_unit','consent_template','consent_patient'].includes(kind))throw Error('Registro inválido.');
  if(act==='list'){
   if(kind==='donor'&&!['hemoterapia','admin'].includes(a.role))throw Error('Los datos personales de donantes son exclusivos de Hemoterapia.');
   let q=c.from('hc_service_records').select('*').eq('institution_id',i).eq('kind',kind).order('updated_at',{ascending:false}).limit(1000);if(kind==='consent_patient')q=q.eq('patient_id',text(b.patientId));
   const r=await q;if(r.error)throw r.error;return R({ok:true,records:(r.data||[]).map((row:any)=>row.payload?.signature?{...row,payload:{...row.payload,signature:{at:row.payload.signature.at}}}:row)});
  }
  if(act==='save'){
   if(!permit(a.role,kind)||kind.startsWith('consent'))throw Error('Tu rol dispone de lectura en este registro.');
   const payload=clean(kind,b.payload||{}),id=b.id?text(b.id):crypto.randomUUID();
   if(kind==='blood_unit'&&payload.donorId){const dr=await c.from('hc_service_records').select('id').eq('institution_id',i).eq('kind','donor').eq('id',payload.donorId).maybeSingle();if(!dr.data)throw Error('Donante no encontrado en la institución.');}
   const row={payload,patient_id:payload.patientId||null,updated_by:a.username};
   const r=b.id?await c.from('hc_service_records').update(row).eq('institution_id',i).eq('kind',kind).eq('id',id).eq('revision',Number(b.revision)).select('*'):await c.from('hc_service_records').insert({institution_id:i,kind,id,...row}).select('*');
   if(r.error)throw Error(r.error.code==='23505'?'Ya existe una unidad con ese código.':r.error.message);if(!r.data?.length)return R({ok:false,error:'Otro usuario modificó el registro. Actualizá antes de guardar.'},409);return R({ok:true,record:r.data[0]});
  }
  if(act==='audit'){
   if(!['hemoterapia','admin'].includes(a.role))throw Error('Sólo Hemoterapia puede consultar esta trazabilidad.');const r=await c.from('hc_service_audit').select('actor,at,before_payload,after_payload').eq('institution_id',i).eq('kind',kind).eq('record_id',text(b.id)).order('id');if(r.error)throw r.error;return R({ok:true,movements:r.data||[]});
  }
  if(act==='uploadConsent'){
   if(!permit(a.role,kind)||!kind.startsWith('consent'))throw Error('Sólo el médico o Administración puede cargar consentimientos.');
   const filename=text(b.filename,200),ext=filename.split('.').pop()?.toLowerCase()||'',mime=MIME[ext];if(!mime||Number(b.size)>10485760||Number(b.size)<=0)throw Error('Archivo no admitido o mayor a 10 MB.');
   const id=crypto.randomUUID(),path=`${i}/${kind}/${id}.${ext}`,r=await c.storage.from('hc-consents').createSignedUploadUrl(path);if(r.error)throw r.error;
   return R({ok:true,id,path,mime,uploadUrl:r.data.signedUrl});
  }
  if(act==='finishConsent'){
   if(!permit(a.role,kind)||!kind.startsWith('consent'))throw Error('Carga no autorizada.');const path=text(b.path),id=text(b.id);
   if(!new RegExp('^'+i.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'/'+kind+'/'+id+'\\.(pdf|png|jpg|jpeg|txt|docx|doc)$').test(path)||! /^[0-9a-f-]{36}$/.test(id))throw Error('Ruta de archivo inválida.');
   const ext=path.split('.').pop()!,folder=path.slice(0,path.lastIndexOf('/')),filename=path.slice(path.lastIndexOf('/')+1),info=await c.storage.from('hc-consents').list(folder,{search:filename,limit:5});if(info.error)throw info.error;const file=info.data.find((x:any)=>x.name===filename);if(!file)throw Error('El archivo todavía no terminó de subirse.');
   const payload={title:text(b.title,200)||text(b.filename,200),filename:text(b.filename,200),path,mime:MIME[ext],size:Number(file.metadata?.size||0),signedPaper:!!b.signedPaper,purpose:b.purpose==='voluntary_discharge'?'voluntary_discharge':'general'};
   if(kind==='consent_patient'&&!text(b.patientId))throw Error('Seleccioná el paciente.');
   const r=await c.from('hc_service_records').insert({institution_id:i,kind,id,patient_id:kind==='consent_patient'?text(b.patientId):null,payload,updated_by:a.username}).select('*');if(r.error)throw r.error;return R({ok:true,record:r.data[0]});
  }
  if(act==='signConsent'){
   if(!kind.startsWith('consent')||!['admin','medico'].includes(a.role))throw Error('Tu rol no puede guardar firmas de consentimiento.');
   const id=text(b.id,100),requestId=text(b.requestId,40),patientId=text(b.patientId,100),name=text(b.name,150),dni=text(b.dni,14).replace(/[.\s-]/g,''),image=String(b.image||'');
   if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId))throw Error('Solicitud de firma inválida.');
   if(!patientId||!name||!/^\d{6,12}$/.test(dni))throw Error('Completá el paciente, el nombre y el DNI de quien firma.');
   if(image.length>250000||!/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(image))throw Error('La firma en pantalla no tiene un formato válido.');
   const source=await c.from('hc_service_records').select('payload,patient_id').eq('institution_id',i).eq('kind',kind).eq('id',id).maybeSingle();
   if(source.error)throw source.error;
   if(!source.data||kind==='consent_patient'&&source.data.patient_id!==patientId)throw Error('El documento no corresponde a este paciente.');
   if(source.data.payload.signature)throw Error('El consentimiento ya tiene una firma.');
   if(!['application/pdf','image/png','image/jpeg','text/plain'].includes(source.data.payload.mime))throw Error('Usá un PDF, una imagen o un archivo de texto para firmar en pantalla.');
   const patients=await c.from('hc_state').select('payload,record_id').eq('institution_id',a.dataId).eq('bucket','patients').eq('deleted',false).or('record_id.eq.main,record_id.eq.'+(/^[a-zA-Z0-9_-]+$/.test(patientId)?patientId:'invalid'));
   if(patients.error)throw patients.error;
   const matches=patients.data.some((row:any)=>{
     const value=row.payload?.value??row.payload;
     return Array.isArray(value)?value.some((p:any)=>String(p.id)===patientId):String(value?.id||row.record_id)===patientId;
   });
   if(!matches)throw Error('La ficha del paciente todavía no está sincronizada con la institución.');
   const payload={...source.data.payload,signedPaper:false,sourceId:id,signature:{image,name,dni,at:new Date().toISOString(),professional:a.username}};
   const saved=await c.from('hc_service_records').insert({institution_id:i,kind:'consent_patient',id:requestId,patient_id:patientId,payload,updated_by:a.username}).select('*').single();
   if(saved.error?.code==='23505'){
     const prior=await c.from('hc_service_records').select('*').eq('institution_id',i).eq('kind','consent_patient').eq('id',requestId).eq('patient_id',patientId).maybeSingle();
     if(prior.data?.payload?.sourceId===id&&prior.data?.updated_by===a.username)return R({ok:true,record:prior.data});
   }
   if(saved.error)throw saved.error;
   return R({ok:true,record:saved.data});
  }
  if(act==='openConsent'){
   if(!kind.startsWith('consent'))throw Error('Documento inválido.');const r=await c.from('hc_service_records').select('payload,patient_id').eq('institution_id',i).eq('kind',kind).eq('id',text(b.id)).maybeSingle();if(r.error)throw r.error;if(!r.data)throw Error('Documento no encontrado.');
   const u=await c.storage.from('hc-consents').createSignedUrl(r.data.payload.path,300);if(u.error)throw u.error;return R({ok:true,url:u.data.signedUrl,payload:r.data.payload});
  }
  return R({ok:false,error:'Acción no reconocida.'},400);
 }catch(e){return R({ok:false,error:String((e as any)?.message||e)},400)}
});
