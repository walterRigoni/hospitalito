window.HC335=(()=>{
 'use strict';
 const adm=pid=>{const a=getAdmissionByPatientId(pid);return String(a?.id||a?.admDateTime||'')};
 function measurements(pid,cur){
   const key=adm(pid);
   return (cur?.prescripciones?.measurements335||[]).filter(x=>x.admission===key).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
 }
 function measure(pid,cur){return measurements(pid,cur)[0]||cur?.ingresoFull?.data||cur?.ingresoFull||{}}
 function weightPanel(pid,cur,editing){
   const history=measurements(pid,cur), m=measure(pid,cur),w=m.weightKg||'',h=m.heightCm||'',bmi=calcBMI(w,h);
   const summary='Peso '+(w?w+' kg':'—')+' · Talla '+(h?h+' cm':'—')+' · IMC '+(bmi||'—');
   return '<div class="measure335"><details data-pid="'+escHTML(pid)+'" data-adm="'+escHTML(adm(pid))+'" data-rev="'+escHTML(JSON.stringify([w,h,history[0]?.id]))+'"><summary>'+escHTML(summary)+' · '+(editing?'Datos actuales':'Actualizar medidas')+'</summary>'+
     (editing?'Cerrá la edición de la prescripción para actualizar las medidas.':
     '<form><label>Peso (kg)<input required inputmode="decimal" name="kg" value="'+escHTML(String(w))+'"></label><label>Talla (cm)<input inputmode="decimal" name="cm" value="'+escHTML(String(h))+'"></label><output>IMC '+(bmi||'—')+'</output><button class="btn primary" type="submit">Guardar medidas</button>'+
     '<p>El nuevo peso se usará para cálculos futuros. Revisá por separado las indicaciones vigentes.</p><p role="status"></p></form>')+
     history.map(x=>'<div>'+escHTML([new Date(x.updatedAt).toLocaleString('es-AR'),x.author,x.weightKg+' kg',x.heightCm?x.heightCm+' cm':''].filter(Boolean).join(' · '))+'</div>').join('')+'</details></div>';
 }
 document.addEventListener('input',e=>{
   const f=e.target.closest('.measure335 form');if(f)f.querySelector('output').textContent='IMC '+(calcBMI(f.elements.kg.value,f.elements.cm.value)||'—');
 });
 document.addEventListener('submit',e=>{
   const f=e.target.closest('.measure335 form');if(!f)return;
   e.preventDefault();e.stopImmediatePropagation();
   const {pid,adm:key,rev}=f.parentNode.dataset,me=getCurrentUser(),status=f.querySelector('[role=status]');
   try{
     if(me?.role!=='medico'||window.hc280Locked||window.hc284LicenseMode?.()==='ro'||String(selectedPatientId)!==pid||medTab!=='prescripciones'||key!==adm(pid)||!key)throw Error('Verificá el paciente, la internación y los permisos.');
     const data=getClinical(),cur=data[pid]??={},last=measure(pid,cur);
     if(JSON.stringify([last.weightKg||'',last.heightCm||'',measurements(pid,cur)[0]?.id])!==rev)throw Error('Las medidas cambiaron. Volvé a abrir Prescripciones.');
     const number=(raw,label,max)=>{
       const v=raw.trim().replace(',','.');
       if(!/^\d+(\.\d{1,3})?$/.test(v)||Number(v)<=0||Number(v)>max)throw Error('Revisá '+label+'.');
       return Number(v);
     };
     const weightKg=number(f.elements.kg.value,'el peso en kg',1000);
     const heightCm=f.elements.cm.value.trim()||last.heightCm?number(f.elements.cm.value,'la talla en cm',300):'';
     if(!confirm('Confirmá '+weightKg+' kg'+(heightCm?' y '+heightCm+' cm':'')+' para '+buildPatientDisplayName(findPatient(pid))+'. Las dosis ya indicadas se conservan.'))return;
     const record={id:crypto.randomUUID(),admission:key,author:me.username,updatedAt:new Date().toISOString(),weightKg,heightCm,bmi:calcBMI(weightKg,heightCm)};
     const rx=cur.prescripciones??={infusionesContinuas:[]};
     (rx.measurements335??=[]).push(record);
     if(setClinical(data)===false||measure(pid,getClinical()[pid]).id!==record.id)throw Error('No se pudo verificar el guardado en este equipo.');
     window.hc224MarkClinicalFieldDirty?.(pid,'prescripciones');
     try{logAction('Actualizó medidas para prescripciones',pid);hcBackendScheduleUrgentPush()}catch{}
     renderPrescripciones();HC335.sound('saved');toast('Medidas actualizadas en el equipo. Revisá las dosis vigentes.');
   }catch(err){status.textContent=err.message}
 },true);
 return {measure,weightPanel};
})();
(()=>{
 let actor,failed=false,pending=new Set();
 HC335.warn=(pid,clear=false)=>{
   const who=String(session?.username)+'|'+hc207Inst();
   if(actor!==who){failed=false;pending.clear();actor=who}
   if(pid===null)failed=!clear;
   else if(pid)clear?pending.delete(String(pid)):pending.add(String(pid));
   const parent=document.querySelector('#hc306ClinicalHeader');
   if(!parent)return;
   let el=parent.querySelector('#sync335');
   const need=pending.has(String(selectedPatientId));
   if(!failed&&!need){el?.remove();return}
   if(!el){
     el=document.createElement('div');el.id='sync335';el.setAttribute('role','alert');
     el.innerHTML='<span></span> <button type="button" class="btn small">Reintentar</button>';
     parent.append(el);
     el.lastElementChild.onclick=async()=>{
       el.lastElementChild.disabled=true;
       try{await window.hc335Retry();if(selectedPatientId)await hc221PullPatientClinical(selectedPatientId,true)}
       finally{el.lastElementChild.disabled=false}
     };
   }
   el.firstElementChild.textContent=need?'No se pudo actualizar esta historia. Verificá los datos antes de indicar.':'Sincronización pendiente. Los datos pueden estar desactualizados en este u otros equipos.';
 };
 window.addEventListener('offline',()=>{if(session)HC335.warn(null)});
})();
// A source snapshot lives only as long as its editor. Reconcile changes against the
// visible version so a later word can invalidate a previous spelling suggestion.
(()=>{
 const refreshing=new WeakSet(),states=new WeakMap(),composing=new WeakSet();
 const manual=new WeakSet();
 const words=new Map();
 for(const term of 'actualización además administración alimentación alérgica alérgicos anatomía antibiótica antibiótico antibióticos análisis aproximación asintomática asintomático atención auscultación aéreas bioquímica bioquímico cardiología cardíaca cardíacas cardíaco cardíacos catéter cefálico circulación cirugía clasificación clínica clínicamente clínico clínicos colocación comunicación común conclusión condición confirmación coordinación corazón crónica crónico cánula deglución derivación descripción después diagnóstico diagnósticos diastólica diurético diuréticos diálisis documentación déficit día días ecocardiografía ecografía edición electrolíticos electrónico endoscopía enfermería evaluación evolución expansión extracción extubación función fármaco fármacos ginecología glucémica glucémico gráfico habitación hemodinámica hemodinámicamente hemodinámico hidratación hipertensión hipotensión hídrico imágenes indicación infección inflamación información internación intervención intubación kinesiología lesión líquido líquidos lúcida lúcido mecánica medicación medición método métodos músculo neumonía neurología neurológica neurológicamente neurológico nutrición náuseas número observación obstétrico orientación ortografía oxigenación oxígeno palpación parálisis parámetros patológica patológicos pediatría pediátrico perfusión población presión prevención pronóstico protección próxima próximo puñopercusión párrafos quirófano quirúrgica quirúrgico quirúrgicos radiografía reanimación recuperación reevaluación respiración restricción revisión saturación según sensación sintomático sistólica situación solución séptico síndrome síntomas también tensión terapéutica terapéutico tomografía transfusión traqueostomía traumatología tráquea técnica tórax tóxicos valoración ventilación válvula vómitos úlcera última'.split(' '))words.set(term.normalize('NFD').replace(/[\u0300-\u036f]/g,''),term);
 for(const pair of 'pacinte:paciente pasiente:paciente pacietne:paciente pacinete:paciente pacienet:paciente paciante:paciente paciene:paciente pacietne:paciente paciennte:paciente evolusion:evolución evoluccion:evolución evolucíon:evolución tratamieto:tratamiento tratamineto:tratamiento tratamieno:tratamiento tratameinto:tratamiento precenta:presenta presneta:presenta presnta:presenta preseta:presenta establle:estable estabel:estable difucultad:dificultad dificutad:dificultad respiartoria:respiratoria respirtoria:respiratoria respitaroria:respiratoria respiratioria:respiratoria antecedetes:antecedentes antecendentes:antecedentes antencedentes:antecedentes antecedntes:antecedentes analisís:análisis precion:presión presion:presión dagnostico:diagnóstico diagnostco:diagnóstico diganostico:diagnóstico diangostico:diagnóstico hipertencion:hipertensión hipotencion:hipotensión infeccion:infección infecion:infección neumonia:neumonía neumoníaa:neumonía exámen:examen conciente:consciente exelente:excelente saturacion:saturación labortorio:laboratorio laboratiorio:laboratorio medicasion:medicación medicacion:medicación hemodinamicamente:hemodinámicamente hemodinamica:hemodinámica indicacion:indicación evaulacion:evaluación evaluacion:evaluación nesecita:necesita nesesita:necesita evolucina:evoluciona evolucioan:evoluciona evolucionaá:evoluciona desorientacion:desorientación internaicon:internación ingresaá:ingresa ingersó:ingresó recive:recibe recivió:recibió escrivir:escribir ortografia:ortografía ortogarfia:ortografía oracion:oración parrafo:párrafo uusuario:usuario acutalmente:actualmente actualemnte:actualmente frencuencia:frecuencia freceuncia:frecuencia solicta:solicita solisita:solicita doloror:dolor controlol:control'.split(' ')){
   const [a,b]=pair.split(':');words.set(a,b);
 }
 const protectedWord=/^(?:mg|mcg|ug|kg|g|mgdl|gr|ml|mm|cm|mmhg|meq|mmol|mol|dl|l|h|hs|min|seg|ph|pa|vo|im|iv|ev|sc|ui|bpm|dr|dra|sr|sra|lic|prof|tel|ej|aprox|etc|vs|pág|nro|av|adm|dx|tx|rx|sat|fr|fc|ta|sf|sol|comp|amp|tab|cp|temp|esp|resp|art|izq|der|abd|ext|inf|sup|lab|card|fig|cód|pte|pza)$/i;
 const starts=(left,word)=>{
   if(/(?:^|\n)[\t «“"'(¿¡•\-–—]*$/u.test(left))return true;
   const part=left.replace(/[\s"'”»()[\]¿¡]+$/gu,'');
   if(/[!?…]$/u.test(part))return true;
   if(!part.endsWith('.')||!/[\s¿¡]/u.test(left.slice(left.lastIndexOf('.')+1)))return false;
   const prev=part.slice(0,-1).match(/\p{L}+$/u)?.[0]||'';
   if(/^(?:mg|ml|mcg|kg|mmhg|hs|min|h|mmol|meq|ev|vo|iv|sc|etc|cm)$/i.test(prev)&&/^(?:sin|con|se|el|la|actualmente|sigue|contin[uú]a|permanece|paciente|hoy|no|luego|presenta|evoluciona|niega|refiere|al|solicito)$/i.test(word))return true;
   return prev.length!==1&&!protectedWord.test(prev)&&!/(?:\b\p{L}\.){2,}$/u.test(part);
 };
 function eligible(el){
   if(!el?.matches||el.readOnly||el.disabled||el.closest('[data-verbatim],.hc320RichTools,pre,code')||el.matches('.hc320RichSource'))return false;
   if(el.matches('.hc320RichInput,[contenteditable=true]'))return true;
   if(el.matches('textarea'))return !/json|token|signature|config|clave|codigo|cbu|certifkey/i.test(el.id);
   return el.matches('input')&&el.type==='text'&&!el.inputMode&&/obs|texto|diag|detalle|descri|motivo|nota|coment|indica|hallaz|anamnesis|anteced|in_.._txt|planTxt|evo_dx|recomend|conclus|mensaje|message|sintoma|examen|resumen|informe|justific|freeText|tratam/i.test(el.id+' '+el.name+' '+el.placeholder)&&!/search|busca|filtro|filter|nombre|dni|usuario|clave|alias|password|token|droga|dosis|c[oó]digo|login|mail/i.test(el.id+' '+el.name+' '+el.placeholder);
 }
 function surface(el){
   if(!el.isContentEditable)return {text:el.value,nodes:[]};
   const nodes=[];let text='';
   function walk(n){
     if(n.nodeType===3){nodes.push({n,start:text.length,end:text.length+n.length});text+=n.data;return}
     if(n.nodeName==='BR'){text+='\n';return}
     const block=/^(DIV|LI|P|H[1-6]|BLOCKQUOTE)$/.test(n.nodeName);
     if(block&&text&&!text.endsWith('\n'))text+='\n';
     for(const child of n.childNodes)walk(child);
     if(block&&!text.endsWith('\n'))text+='\n';
   }
   for(const child of el.childNodes)walk(child);
   return {text,nodes};
 }
 function reconcile(state,now){
   if(!state)return {raw:now,pins:[]};
   const {seen,raw,changes,pins}=state;
   if(now===seen)return {raw,pins};
   let i=0,j=0;
   while(i<now.length&&i<seen.length&&seen[i]===now[i])i++;
   while(j<now.length-i&&j<seen.length-i&&seen.at(-1-j)===now.at(-1-j))j++;
   let a=i,b=seen.length-j,c=now.length-j;
   // Expand a partial user edit to the full corrected token before
   // converting either boundary back to the original text.
   for(const x of changes){
     if(x.to<=a||x.from>=b)continue;
     if(x.from<a)a=x.from;
     if(x.to>b){c+=x.to-b;b=x.to}
   }
   const rawIndex=k=>changes.reduce((pos,x)=>pos+(x.to<=k?x.raw.length-x.value.length:0),k);
   const left=rawIndex(a),right=rawIndex(b);
   const replacement=now.slice(a,c),out=raw.slice(0,left)+replacement+raw.slice(right);
   const adjust=out.length-raw.length;
   const keep=pins.filter(t=>t[1]<=left||t[0]>=right).map(([s,e])=>s>=right?[s+adjust,e+adjust]:[s,e]);
   if((changes.some(x=>x.from<b&&x.to>a)||pins.some(t=>t[0]<right&&t[1]>left))&&!/\s/.test(replacement)){
     let l=left,r=left+replacement.length;
     while(l>0&&/\p{L}/u.test(out[l-1]))l--;
     while(r<out.length&&/\p{L}/u.test(out[r]))r++;
     keep.push([l,r]);
   }
   return {raw:out,pins:keep};
 }
 function parse(raw,pins,final,off){
   const changes=[];let seen='',position=0;
   if(off)return {seen:raw,raw,pins,changes};
   for(const m of raw.matchAll(/[\p{L}\p{M}]+/gu)){
     const w=m[0],at=m.index,end=at+w.length;
     if(pins.some(([a,b])=>at<b&&end>a)||!/^[a-záéíóúüñA-ZÁÉÍÓÚÜÑ][a-záéíóúüñ]*$/u.test(w))continue;
     const prev=raw.slice(Math.max(0,at-80),at),next=raw.slice(end,end+60);
     if(/[\d_@/#%=+\-]$/.test(prev)||/^[\d_@/=%+\-]/.test(next)||/\S*(?:@|:\/\/|www\.)\S*$/i.test(prev)||/^\.\p{L}/u.test(next))continue;
     const key=w.toLocaleLowerCase('es'),start=starts(prev,w);
     let correction;
     if(next||final){
       correction=words.get(key);
       if(key==='esta'&&/^\s+(?:estable|afebril|orientad[oa]|l[uú]cid[oa]|consciente|internad[oa]|pendiente|mejor|peor|despiert[oa]|sedad[oa]|compensad[oa]|asintom[aá]tic[oa]|hemodin[aá]micamente)(?=\s|[.,!?;:]|$)/i.test(next))correction='está';
       if(key==='medico'&&/(?:\bel|\bun|\bal|\bdel|tratamiento|control|informe|equipo|criterio|servicio)\s+$/i.test(prev))correction='médico';
       if(key==='fisico'&&/examen\s+$/i.test(prev))correction='físico';
       if(key==='via'&&/^\s+(oral|venosa|central|perif[eé]rica|a[eé]rea)\b/i.test(next))correction='vía';

     }
     const cap=start&&!/^(?:mg|ml|mcg|kg|mmol|ph|mmhg|meq|cm|mm|g|m|h|s|dl|l|ui|ug|min|ev|iv|sc|im|vo|mmhg)$/i.test(w);
     let value=correction||w;
     if(cap||w[0]!==key[0])value=value[0].toLocaleUpperCase('es')+value.slice(1);
     if(value===w)continue;
     seen+=raw.slice(position,at);
     changes.push({from:seen.length,to:seen.length+value.length,value,raw:w});
     seen+=value;position=end;
   }
   return {raw,pins,seen:seen+raw.slice(position),changes};
 }
 function update(el,final=false){
   if(!eligible(el)||composing.has(el)||el.isConnected===false)return;
   const view=surface(el),old=states.get(el);
   if(view.text.length>80000)return;
   const {raw,pins}=reconcile(old,view.text);
   const result=parse(raw,pins,final,manual.has(el));
   if(result.seen===view.text){states.set(el,result);return}
   if(el.maxLength>0&&result.seen.length>el.maxLength)return;
   const edits=[],re=/[\p{L}\p{M}]+/gu;
   const dest=result.seen.matchAll(re);
   for(const m of view.text.matchAll(re)){
     const value=dest.next().value?.[0];if(!value)return;
     if(m[0]!==value)edits.push({start:m.index,end:m.index+m[0].length,value,delta:value.length-m[0].length});
   }
   const move=(at,arr)=>arr.reduce((p,x)=>p+(at>=x.end?x.delta:at>x.start?Math.min(at-x.start,x.value.length)-(at-x.start):0),at);
   if(el.isContentEditable){
     const sel=document.getSelection(),a=sel.anchorNode,b=sel.focusNode;
     let i=sel.anchorOffset,j=sel.focusOffset;
     for(const x of edits){
       const rec=view.nodes.find(t=>x.start>=t.start&&x.end<=t.end);
       if(!rec)return; // never move letters between separately formatted spans
       (rec.ops??=[]).push({...x,start:x.start-rec.start,end:x.end-rec.start});
     }
     for(const {n,ops} of view.nodes){
       if(!ops)continue;
       if(a===n)i=move(i,ops);if(b===n)j=move(j,ops);
       for(const x of ops.reverse())n.replaceData(x.start,x.end-x.start,x.value);
     }
     if(el.contains(a)&&el.contains(b))sel.setBaseAndExtent(a,i,b,j);
   }else{
     const a=el.selectionStart,b=el.selectionEnd,dir=el.selectionDirection,top=el.scrollTop;
     el.value=result.seen;el.setSelectionRange(move(a,edits),move(b,edits),dir);el.scrollTop=top;
   }
   states.set(el,result);return true;
 }
 function refresh(el){
   if(update(el,true)){refreshing.add(el);try{el.dispatchEvent(new Event('input',{bubbles:true}))}finally{refreshing.delete(el)}}
 }
 function toggle(el,button){
   if(manual.has(el))manual.delete(el);else manual.add(el);
   refresh(el);
   button?.setAttribute('aria-pressed',String(!manual.has(el)));
   if(button){button.textContent=manual.has(el)?'abc':'ABC✓';button.title=manual.has(el)?'Reactivar corrección':'Restaurar original y editar sin correcciones'}
   el.focus({preventScroll:true});
 }
 HC335.toggle=toggle;
 HC335.parse=parse;
 document.addEventListener('focusin',e=>{
   const el=e.target;if(!eligible(el))return;
   el.lang='es-AR';el.spellcheck=true;el.setAttribute('autocorrect','off');el.setAttribute('autocapitalize','off');
   const now=surface(el).text;
   if(states.get(el)?.seen!==now)states.set(el,{raw:now,seen:now,changes:[],pins:now?[[0,now.length]]:[]});
 },true);
 document.addEventListener('compositionstart',e=>composing.add(e.target),true);
 document.addEventListener('compositionend',e=>{composing.delete(e.target);refresh(e.target)},true);
 document.addEventListener('input',e=>{if(!e.isComposing&&!refreshing.has(e.target))update(e.target)},true);
 document.addEventListener('focusout',e=>{if(eligible(e.target))refresh(e.target)},true);
 document.addEventListener('keydown',e=>{
   if(!eligible(e.target))return;
   if(e.altKey&&e.code==='KeyZ'){e.preventDefault();toggle(e.target,e.target.closest('.hc320Rich')?.querySelector('[data-command=spelling]'))}
 },true);
})();
(()=>{
 let audio,last=0;
 const muted=()=>localStorage.getItem('hc335.sound')==='off';
 function unlock(){
   try{
     if(muted())return;
     audio??=new (window.AudioContext||window.webkitAudioContext)();
     if(audio.state==='suspended')audio.resume().catch(()=>{});
   }catch{}
 }
 for(const event of ['pointerdown','keydown'])document.addEventListener(event,unlock,{capture:true,passive:true});
 HC335.sound=(event)=>{
   try{
     if(muted()||!audio||document.hidden||audio.state!=='running')return;
     if(event==='move'&&Date.now()-last<180)return;
     last=Date.now();
     const notes={login:[523,659,784],paid:[1319,1976,2637],saved:[587,784],exit:[523,392],move:[622]}[event];
     notes.forEach((f,i)=>{
       const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.067,len=event==='move'?.048:.145;
       o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(event==='move'?.012:.034,t+.008);
       g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len+.01);
     });
   }catch{}
 };
 HC335.soundControl=()=>'<label class="sound335"><input type="checkbox" data-sound335 '+(muted()?'':'checked')+'> Efectos de sonido</label>';
 document.querySelector('#loginWrap .card')?.insertAdjacentHTML('beforeend',HC335.soundControl());
 document.addEventListener('change',e=>{
   if(!e.target.matches('[data-sound335]'))return;
   localStorage.setItem('hc335.sound',e.target.checked?'on':'off');
   document.querySelectorAll('[data-sound335]').forEach(x=>x.checked=!muted());unlock();HC335.sound('login');
 });
 document.addEventListener('click',e=>{
   const b=e.target.closest('button:not(:disabled)');if(!b)return;
   if(b.matches('[data-medtab],.hcSettingsNavBtn,[data-hc289-nav],#btnAccount,#btnSettings,.hc333Expand,[data-hc-settings-page],.hc305PortalNav button'))HC335.sound('move');
   if(b.matches('#btnLogout'))HC335.sound('exit');
 },true);
})();
(()=>{
 const pending=new Set();
 HC335.visitPayment=items=>{
   for(const p of items){
     if(!p.id)continue;
     if(['pending','offered'].includes(p.status))pending.add(p.id);
     else if(pending.delete(p.id)&&p.status==='approved')HC335.sound('paid');
   }
 };
})();
