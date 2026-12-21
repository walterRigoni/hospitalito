window.HCReview=(()=>{
 'use strict';
 const el=id=>document.getElementById(id),norm=x=>String(x??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[\s,]+/g,' ').trim();
 const dni=v=>{const x=String(v??'').trim();return /^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(x)?x.replaceAll('.',''):''};
 function age(iso,now=new Date()){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return '';
   const [y,m,d]=iso.split('-').map(Number),b=new Date(y,m-1,d,12);
   if(b.getFullYear()!==y||b.getMonth()!==m-1||b.getDate()!==d)return '';
   const a=now.getFullYear()-y-Number(now.getMonth()+1<m||now.getMonth()+1===m&&now.getDate()<d);
   return a>=0?a:'';
 }
 function issue(id,msg){
   const input=el(id);
   if(!input){alert(msg);return false}
   const key=id+'Issue336',box=el(key)||document.createElement('span');
   box.id=key;box.className='issue336';box.setAttribute('role','alert');box.textContent=msg;
   input.after(box);input.setAttribute('aria-invalid','true');input.setAttribute('aria-errormessage',key);
   input.addEventListener('input',()=>{box.remove();input.removeAttribute('aria-invalid');input.removeAttribute('aria-errormessage')},{once:true});
   input.focus();return false;
 }
 const fields=['lastName','firstNames','dni','dob','sex','os','aff','famPhone','street','streetNo','neighborhood','city','province'];
 function patch(p,data){
   for(const k of fields)if(data[k]!=null&&String(data[k]).trim()!=='')p[k]=data[k];
   p.name=[p.lastName,p.firstNames].filter(Boolean).join(', ')||p.name||'';
   p.updatedAt=isoNowLocalFull();return p;
 }
 function resolve(list,data,id,prefix,ask=true){
   const key=dni(data.dni);
   if(!key&&(data.dni||prefix!=='appt'))return issue(prefix+'Dni','DNI inválido. Usá dígitos sin separadores o con puntos de miles. Para otro documento pedí revisión de identidad.');
   if(data.dob&&age(data.dob)==='')return issue(prefix+'Dob','Revisá la fecha de nacimiento. No puede ser futura.');
   const found=list.filter(p=>key&&dni(p.dni)===key);
   const current=id&&list.find(x=>String(x.id)===String(id));
   const p=current||found[0];
   if((id&&!current)||found.length>1||(current&&found[0]&&found[0]!==current)||p&&(
     (p.dni&&key&&dni(p.dni)!==key)||['dob','lastName','firstNames'].some(k=>norm(data[k])&&norm(p[k])&&norm(data[k])!==norm(p[k])))){
     return issue(prefix+'Dni','Identidad discordante o duplicada. Verificá la ficha original antes de continuar. No se guardaron cambios.');
   }
   if(p&&ask&&!confirm('Ficha encontrada · '+[p.lastName,p.firstNames,p.dni,p.dob].filter(Boolean).join(' · ')+'\n¿Confirmás la identidad y los datos completados? Los campos vacíos se conservan.'))return false;
   return p||null;
 }
 function search(a,q){
   const key=dni(q),str=norm(q);if(!str)return true;
   if(key)return dni(a.dni).includes(key);
   const text=norm([a.name,a.lastName,a.firstNames,a.patientName,a.os,a.aff,a.phone,a.street,a.city,a.neighborhood,a.province,a.doctorName,a.reason].join(' '));
   return str.split(' ').every(x=>text.includes(x));
 }
 const scope=()=>JSON.stringify([session?.username,session?.role,window.hc207Inst?.()||session?.institutionId]);
 const context=(pid=selectedPatientId)=>JSON.stringify([scope(),pid,getAdmissionByPatientId(pid)?.id||'',getAdmissionByPatientId(pid)?.bedId||'']);
 function notify(msg,warning=false){
   let note=el('note336');if(!note){note=document.createElement('div');note.id='note336';document.body.append(note)}
   note.setAttribute('role',warning?'alert':'status');note.textContent=msg;note.hidden=false;
   clearTimeout(notify.timer);notify.timer=setTimeout(()=>note.hidden=true,warning?12500:4800);
 }
 const readers={patients:()=>getPatients(),appointments:()=>getAppointments(),registry:()=>getRegistry()};
 const originals=new Map();
 function remember(kind,record,p=getPatients().find(x=>x.id===record.patientId)){
   originals.set(kind,{owner:scope(),id:record.id,appointments:HC336.stable(record),patients:p?.id?HC336.stable(p):null});
 }
 const writers={patients:v=>setPatients(v),appointments:v=>setAppointments(v),registry:v=>setRegistry(v)};
 let busy=false;
 async function commit(kind,rows){
   if(busy)return false;
   const owner=scope(),changes=[];
   for(const [bucket,next] of Object.entries(rows)){
     const all=readers[bucket](),old=all.find(x=>x.id===next.id)||null;
     const base=originals.get(kind);
     if(base&&base.id===rows.appointments?.id&&(base.owner!==owner||base[bucket]&&base[bucket]!==HC336.stable(old))){
       notify('Cambió la ficha o el turno desde que lo abriste. Conservá tu borrador y comparalo con el registro actualizado.',true);return false;
     }
     changes.push({bucket,old,next});
   }
   busy=true;
   try{
     notify('Esperando confirmación…');
     await send(kind,changes);
     originals.delete(kind);
     if(scope()!==owner)return false;
     const writes=[];
     for(const {bucket,old,next} of changes){
       const all=readers[bucket](),i=all.findIndex(x=>x.id===next.id);
       if(HC336.stable(all[i]||null)!==HC336.stable(old)&&HC336.stable(all[i])!==HC336.stable(next))throw Error('Hay otra versión de la ficha. Sincronizá y compará los cambios antes de repetir.');
       if(i<0)all.push(next);else all[i]=next;
       writes.push([bucket,all]);
     }
     for(const [bucket,all] of writes){
       if(hcBackendConfigured()){
         if(!window.hc336Cache(bucket,all))throw Error('El servidor confirmó la operación. Falta actualizar la copia local.');
       }else writers[bucket](all);
     }
     notify(hcBackendConfigured()?'Operación confirmada por el servidor.':'Guardado en este equipo. Sin confirmación del servidor.');
     return true;
   }catch(e){notify('No se confirmó la operación. Revisá el estado antes de repetir. '+e.message,true);return false}
   finally{busy=false}
 }
 function area(value){
   if(!selectedPatientId||norm(value)==='todo')return false;
   const a=getAdmissionByPatientId(selectedPatientId),bed=getBeds().find(b=>b.id===a?.bedId);
   if(bed&&norm(bed.area)===norm(value))return false;
   window.hc280PersistDrafts?.();
   selectedPatientId=null;
   for(const id of ['evoEditorWrap','ingresoFormWrap','medPres','medInv','medEpic','medSV','medBAL'])el(id)?.replaceChildren();
   if(typeof closeLabModal==='function')closeLabModal();
   renderMed();
   notify('Cambió el área. Elegí un paciente del censo para continuar.');
   return true;
 }
 const validMl=v=>/^\d{1,5}$/.test(String(v));
 function check(snap){
   if(!snap||snap.pid!==String(selectedPatientId)||snap.scope&&snap.scope!==context())return notify('Cambió la ficha o la internación. Abrí la correcta antes de guardar.',true),false;
   let n=0;
   if(snap.kind==='bal'){
     for(const [key,id] of [['ingresos','bal_ing_ml'],['egresos','bal_egr_ml']]){
       const raw=String(snap.values[key]??'').trim();
       if(raw===''){snap.values[key]=null;continue}
       if(!validMl(raw))return issue(id,'Ingresá ml enteros sin signo, punto ni coma. Ejemplo para un litro: 1000.');
       snap.values[key]=Number(raw);n++;
     }
     return n>0||issue('bal_ing_ml','Falta el volumen de ingreso o egreso en ml. Si fue cero, escribí 0.');
   }
   for(const k of ['ta_sys','ta_dia','fc','fr','temp','sat','glucemia']){
     const v=String(snap.values[k]??'').trim();if(!v)continue;
     if(!/^\d+(?:[.,]\d+)?$/.test(v)||!Number.isFinite(Number(v.replace(',','.'))))return issue('sv_'+k,'Ingresá una medición numérica sin unidades.');
     if(k==='sat'&&Number(v.replace(',','.'))>100)return issue('sv_sat','La saturación debe estar entre 0 y 100 %.');
     snap.values[k]=v.replace(',','.');n++;
   }
   return n>0||issue('sv_ta_sys','Ingresá al menos una medición antes de guardar.');
 }
 function validRow(r){
   const values=[r.ingresos,r.egresos].filter(x=>x!=null&&x!=='');
   return values.length>0&&values.every(validMl);
 }
 function editorValid(id){
   const node=el(id);
   if(!node||node.dataset.context336!==context()||session.role!=='medico'){notify('Cambió el paciente, el episodio o el permiso. Se detuvo el guardado.',true);return false}
   if(node.dataset.hc280EditId){
     const item=getClinical()?.[selectedPatientId]?.evolucionesFull?.find(x=>x.id===node.dataset.hc280EditId);
     if(!item||node.dataset.base336!==(item.updatedAt||item.createdAt||'')){notify('La evolución cambió en otro puesto. Conservá el borrador y revisá la versión más reciente.',true);return false}
   }
   return true;
 }
 function labels(root){
   for(const label of root.querySelectorAll('.field>label:not([for])')){
     const field=label.nextElementSibling;
     if(field?.id&&field.matches('input,textarea,select'))label.htmlFor=field.id;
   }
 }
 document.addEventListener('DOMContentLoaded',()=>{
   labels(document);
   const observer=new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&n.childElementCount)labels(n)});
   observer.observe(document.body,{subtree:true,childList:true});
 });
 // Only explicit identifiers identify a report across the two storage paths.
 function combine(local,remote,pid,inst){
   const results=new Map();
   for(const x of local||[]){
     if(!x?.id||x.deleted||x.deletedAt||x.patientId&&x.patientId!==pid||x.institutionId&&x.institutionId!==inst)continue;
     results.set(x.clinicalStudyId?'report:'+x.clinicalStudyId:x.id,x);
   }
   for(const r of remote||[]){
     if(!r?.id||r.deleted||r.deletedAt||r.patientId&&r.patientId!==pid||r.institutionId&&r.institutionId!==inst)continue;
     const id='report:'+r.id;
     results.set(id,{...results.get(id),...r,id,study:r.title,reportedAt:r.date,report:r.text||r.report||'',reportedByName:r.authorName,admissionId:r.admissionId||results.get(id)?.admissionId||'',clinicalStudyId:r.id});
   }
   return [...results.values()];
 }
 async function reports(pid,inst){
   if(!inst||!window.hc289PortalApi||!hcGlobalAuthToken())throw Error('Sin acceso a la consulta institucional.');
   const owner=scope(),all=[],ids=new Set();
   for(;;){
     const response=await window.hc289PortalApi('clinicalStudyList',{institutionId:inst,patientId:pid,offset:all.length});
     if(owner!==scope()||!Array.isArray(response.reports)||response.partial||response.more==null&&response.reports.length>=200)throw Error('Consulta de informes incompleta');
     for(const r of response.reports){
       if(!r.id||ids.has(r.id)||r.patientId!==pid||r.institutionId!==inst)throw Error('Verificá el origen de los informes');
       ids.add(r.id);all.push(r);
     }
     if(!response.more)return all;
     if(!response.reports.length||all.length>20000)throw Error('Consulta de informes incompleta');
   }
 }
 function studyPicker(host,pid,adm,local,saved){
   const capture=context(pid),inst=hcGlobalCurrentInstitutionId(),selected=new Set(saved.attachedImageIds||[]);
   const model={ready:false,items:[],missing:false};
   const e=escHTML;
   const valid=()=>host.isConnected&&capture===context();
   async function refresh(){
     host.textContent='Consultando informes…';model.ready=false;
     let remote=[],failed=false;
     try{remote=await reports(pid,inst)}catch{failed=true}
     if(!valid())return;
     const items=combine(local,remote,pid,inst);
     model.items=items.filter(x=>x.admissionId&&x.admissionId===adm.id);
     model.missing=[...selected].some(id=>!model.items.some(x=>x.id===id));
     model.ready=!failed;
     host.innerHTML=items.map(r=>{
       const eligible=model.items.includes(r);
       const reason=eligible?'':r.admissionId?' · Otro episodio':' · Sin episodio identificado. Solicitá revisión al autor.';
       return '<label><input type="checkbox" data-epic-img="'+e(r.id)+'" '+(eligible?'':'disabled ')+(eligible&&selected.has(r.id)?'checked':'')+'> '+e([r.study||'Estudio',r.reportedAt?dmyhmFromISODateTime(r.reportedAt):'',r.reportedByName,r.attachmentName].filter(Boolean).join(' · ')+reason)+'</label>';
     }).join('')+(failed?'<p role="alert">No pudimos consultar todos los informes. <button type="button" class="btn small">Reintentar</button></p>':items.length?'':'Sin estudios informados.')+(model.missing?'<p role="alert">Hay adjuntos previos sin verificar. No se reemplazará la epicrisis.</p>':'');
     host.onchange=ev=>{const id=ev.target.dataset.epicImg;if(id)ev.target.checked?selected.add(id):selected.delete(id)};
     const retry=host.querySelector('button');if(retry)retry.onclick=refresh;
   }
   refresh();return model;
 }
 async function send(kind,changes){
   const owner=scope(),operationId=crypto.randomUUID();
   if(!hcBackendConfigured()){
     if(session?.globalToken||window.hc207GlobalToken?.())throw Error('Verificá la conexión a la institución.');
     return;
   }
   const request=window.hc207Req;
   let result;
   try{result=await request('commit336',{kind,operationId,changes})}
   catch(error){
     if(owner!==scope())throw Error('Cambió la sesión.');
     const receipt=await request('status336',{operationId}).catch(()=>null);
     if(receipt?.operationId!==operationId)throw error;
     result=receipt;
   }
   if(owner!==scope()||!result.ok||result.operationId!==operationId)throw Error('Sin confirmación en esta sesión.');
 }
 async function move(active,previous,d,record,transfers){
   const changes=[{bucket:'registry',old:previous,next:active},{bucket:'epicrisisFull',old:record.epicrisisFull||null,next:d},{bucket:'epicrisisTransfers',old:record.epicrisisTransfers||null,next:transfers}];
   await send('transfer',changes);
 }
 function tabs(){
   const bar=document.querySelector('#medPanel .medModuleTabs');if(!bar)return;
   const groups=[['Historia','historia ingreso consultorios'],['Seguimiento','evolucion sv bal informes_enfermeria monitoreos escalas'],['Tratamiento','prescripciones nutricion hemoterapia kinesiologia'],['Estudios','laboratorio micro imagenes'],['Procedimientos','invasiones foja_quirurgica'],['Egreso','epicrisis consentimientos']];
   const buttons=[...bar.querySelectorAll('[data-medtab]')];
   for(const b of buttons){
     const i=groups.findIndex(g=>g[1].split(' ').includes(b.dataset.medtab));
     if(session.role!=='medico'){b.style.removeProperty('order');b.removeAttribute('data-group336');continue}
     if(i<0)continue;
     b.dataset.group336=groups[i][0];b.style.removeProperty("order");b.title=groups[i][0]+' · '+b.textContent.trim();
   }
   if(session.role==='medico'){
     const rank=b=>groups.findIndex(g=>g[0]===b.dataset.group336);
     const sorted=buttons.slice().sort((a,b)=>rank(a)-rank(b));
     if(sorted.some((b,i)=>b!==buttons[i])&&buttons.every(b=>b.parentNode===bar))bar.append(...sorted);
   }
 }
 return {remember,tabs,combine,reports,studyPicker,move,validRow,editorValid,age,dni,resolve,patch,search,scope,context,area,issue,check,notify,commit};
})();
