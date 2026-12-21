window.HC336=(()=>{
 'use strict';
 const by=id=>document.getElementById(id);
 const numeric=x=>/^\d+(?:[.,]\d+)?$/.test(String(x??'').trim())?Number(String(x).replace(',','.')):0;
 const DAY=86400000;
 function latest(results,admission,now=Date.now()){
   let best=null;
   for(const r of results||[]){
     if(!r?.id||!r.reportedBy||r.deleted||r.deletedAt||r.cancelled||r.voided||r.gas?.sampleType!=='arterial')continue;
     const drawn=Date.parse(r.gas.sampledAt),sent=Date.parse(r.reportedAt);
     if(!Number.isFinite(drawn)||!Number.isFinite(sent)||drawn>sent||sent>now||now-drawn>DAY)continue;
     if(!admission?.id||!r.gas.admissionId||String(r.gas.admissionId)!==String(admission.id))continue;
     if(admission?.admDateTime&&drawn+59999<Date.parse(admission.admDateTime))continue;
     const rows=(r.resultRows||[]).filter(x=>x.key==='po2'&&/^mmhg$/i.test(x.unit));
     if(rows.length!==1||!numeric(rows[0].value))continue;
     if(!best||drawn>best.drawn||drawn===best.drawn&&sent>best.sent)best={value:String(rows[0].value),resultId:r.id,sampledAt:r.gas.sampledAt,drawn,sent};
   }
   return best;
 }
 let arm,timer;
 function checkOxygen(){
   if(!arm||!arm.input.isConnected||arm.pid!==selectedPatientId||arm.manual||!by('arm_on')?.checked)return false;
   const a=arm,best=latest(getClinical()?.[a.pid]?.labResults,getAdmissionByPatientId(a.pid));
   const changed=(!a.auto&&!!best)||!!a.auto&&(a.auto.resultId!==best?.resultId||a.auto.value!==best?.value||a.auto.drawn!==best?.drawn);
   a.auto=best;
   a.input.value=best?.value||'';
   a.hint.textContent=best?'Arterial · '+dmyhmFromISODateTime(best.sampledAt)+' · Verificá la FiO₂ de esa muestra.':'Sin gasometría arterial vigente. Carga manual.';
   a.update();clearTimeout(timer);
   if(best)timer=setTimeout(checkOxygen,Math.max(5,best.drawn+DAY-Date.now()+2));
   return changed;
 }
 function attachOxygen(box,saved,update){
   const input=by('arm_r_po2');
   clearTimeout(timer);arm=null;if(!input)return;
   const hint=document.createElement('small');hint.className='hint336';
   input.after(hint);
   const a=arm={pid:selectedPatientId,input,hint,update,manual:!!(saved.fromRecord||saved.manual||saved.po2),auto:null,history:saved.source336};
   const manual=()=>{a.manual=true;a.auto=null;a.history=null;clearTimeout(timer);hint.textContent='Carga manual';update()};
   input.addEventListener('input',manual);
   if(a.manual)hint.textContent=saved.fromRecord?'Dato de la evolución guardada':'Carga manual';
   else checkOxygen();
   const button=document.createElement('button');button.type='button';button.className='btn small gasBtn336';button.textContent='Traer de Laboratorio';
   button.onclick=()=>{if(a!==arm||a.pid!==selectedPatientId)return;
     const available=latest(getClinical()?.[a.pid]?.labResults,getAdmissionByPatientId(a.pid));
     if(!available){hint.textContent='Sin muestra arterial vigente. Se conserva la carga manual.';return}
     if(input.value&&a.manual&&!confirm('¿Reemplazar el valor por la última PaO₂ arterial?'))return;
     a.manual=false;a.history=null;checkOxygen();
   };
   hint.after(button);
 }
 function verifyOxygen(){
   if(arm&&arm.input.isConnected&&(arm.pid!==selectedPatientId||checkOxygen())){alert('La gasometría cambió o venció. Revisá la PaO₂ y la FiO₂ antes de guardar.');return false}
   const f=by('arm_p_fio2')?.value,p=by('arm_r_po2')?.value;
   if(f&&(numeric(f)<21||numeric(f)>100)){alert('Ingresá la FiO₂ en porcentaje, entre 21 y 100.');return false}
   if(p&&!numeric(p)){alert('Revisá la PaO₂ en mmHg.');return false}
   return true;
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkOxygen()});
 window.addEventListener('focus',checkOxygen);
 function header({line1,p,age,dom,areaTxt,camaTxt,ingresoTxt,dxTxt}){
   const e=x=>escHTML(String(x??''));
   const item=(label,value)=>value&&value!=='—'?'<span><b>'+label+'</b> '+e(value)+'</span>':'';
   const bed=camaTxt.startsWith(areaTxt)?camaTxt:[areaTxt,camaTxt].filter(x=>x!=='—').join(' · ');
   const more=item('Cobertura',p?.os)+item('Afiliado',p?.aff)+item('Domicilio',dom);
   return `<section class="patient336">
     <div class="l1">${e(line1)}</div><div class="hc323PatientLocation">${e(bed)}</div>
     <div class="id336">${item('DNI',p?.dni)}${item('Edad',String(age??''))}${item('Sexo',p?.sex)}</div>
     <div class="when336">${item('Ingreso / turno',ingresoTxt)}</div>
     <div class="dx336">${item('Motivo / Dx',dxTxt)}</div>
     ${more?'<details><summary>Cobertura y domicilio</summary><div>'+more+'</div></details>':''}
   </section>`;
 }
 function invOther(sel,focus){
   const custom=sel.value==='__otro__',input=by('invOtherTxt');
   by('invOtherWrap').style.display=custom?'block':'none';
   input.required=custom;input.disabled=!custom;
   if(custom&&focus)input.focus();
 }
 const extras={imgResultModality:'modalidad',pharmPresentationForm:'forma farmacéutica',fqSpecialty:'especialidad',fqPosition:'posición',fqApproach:'abordaje',fqDrain:'drenaje',fqImplant:'implante'};
 const custom=sel=>sel&&Object.hasOwn(extras,sel.id)&&/^otr[oa](?: |$)/i.test(sel.value);
 function otherValue(sel){return String((custom(sel)?by(sel.id+'Extra336'):sel)?.value||'').trim()}
 function displayOther(sel){
   if(!Object.hasOwn(extras,sel.id))return;
   const id=sel.id+'Extra336';
   if(!custom(sel)){by(id)?.remove();return}
   const input=by(id)||document.createElement('input');
   input.id=id;input.placeholder='Especificá '+extras[sel.id];input.setAttribute('aria-label',input.placeholder);
   input.required=true;input.className='extra336';
   sel.after(input);input.focus();
 }
 document.addEventListener('change',e=>{if(e.target.tagName==='SELECT')displayOther(e.target)},true);
 document.addEventListener('click',e=>{
   const button=e.target.closest?.('button');if(!button)return;
   const ids=button.id==='fqSave'?Object.keys(extras).filter(id=>id.startsWith('fq')):button.id==='btnSaveImgResult'?['imgResultModality']:/pharm.*save|save.*pharm/i.test(button.id)?['pharmPresentationForm']:[];
   for(const id of ids)if(custom(by(id))&&!otherValue(by(id))){
     e.preventDefault();e.stopImmediatePropagation();displayOther(by(id));by(id+'Extra336').reportValidity();return;
   }
 },true);
 function stable(obj){
   return JSON.stringify(obj,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);
 }
 function catalog(value){
   if(!Array.isArray(value))throw Error('Catálogo incompleto');
   return value.map(d=>{
     if(!Array.isArray(d?.protocolProfiles))return d;
     const seen=new Set();
     const list=d.protocolProfiles.slice().reverse().filter(p=>{
       if(!p?.profileId)return true;
       const key=stable(p);if(seen.has(key))return false;seen.add(key);return true;
     }).reverse();
     return {...d,protocolProfiles:list};
   });
 }
 // Estimate paper brightness locally so gradual shadows don't become ink.
 function ink(canvas,signup){
   const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,n=w*h,stride=w+1;
   const img=ctx.getImageData(0,0,w,h),px=img.data;
   const lum=new Uint8Array(n),integral=new Uint32Array((h+1)*stride),mask=new Uint8Array(n);
   const radius=Math.max(6,Math.ceil(Math.min(w,h)/35));
   for(let y=0;y<h;y++){
     let row=0;
     for(let x=0;x<w;x++){
       const i=y*w+x,j=i*4,k=(y+1)*stride+x+1;
       lum[i]=(px[j]*3+px[j+1]*6+px[j+2])/10;
       row+=lum[i];integral[k]=row+integral[k-stride];
     }
   }
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=y*w+x,j=i*4,x0=Math.max(0,x-radius),x1=Math.min(w,x+radius+1),y0=Math.max(0,y-radius),y1=Math.min(h,y+radius+1);
     const paper=(integral[y1*stride+x1]+integral[y0*stride+x0]-integral[y1*stride+x0]-integral[y0*stride+x1])/((x1-x0)*(y1-y0));
     const score=(paper-lum[i])/Math.max(75,paper);
     if(score>.095)mask[i]=Math.min(255,(score-.095)*1150);
   }
   let left=w,top=h,right=-1,bottom=-1,total=0;
   const stack=new Int32Array(n),seen=new Uint8Array(n);
   for(let i=0;i<n;i++){
     if(!mask[i]||seen[i])continue;
     stack[0]=i;seen[i]=1;let size=1,peak=0;
     for(let a=0;a<size;a++){
       const k=stack[a],x=k%w,y=Math.floor(k/w);
       peak=Math.max(peak,mask[k]);
       for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
         const m=k+dy*w+dx;
         if(x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h&&mask[m]&&!seen[m]){stack[size++]=m;seen[m]=1}
       }
     }
     const keep=size>=Math.max(2,Math.floor(n/280000))&&peak>65;
     for(let a=0;a<size;a++){
       const k=stack[a],x=k%w,y=Math.floor(k/w);
       if(!keep){mask[k]=0;continue}
       total++;left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
     }
   }
   if(total<35||total>n*.45||right-left<10||bottom-top<4)throw Error('No se distingue la firma. Probá con papel claro, buena luz y la foto de frente.');
   for(let i=0;i<n;i++){
     const j=i*4,blue=px[j+2]>px[j]+22,red=px[j]>px[j+2]+35;
     px[j]=red?133:21;px[j+1]=blue?55:30;px[j+2]=blue?132:43;px[j+3]=mask[i];
   }
   ctx.putImageData(img,0,0);
   const pad=Math.max(5,Math.round((right-left)*.024));
   const cw=right-left+1+2*pad,ch=bottom-top+1+2*pad,out=document.createElement('canvas');
   const limit=signup?399990:69990;
   for(let scale=Math.min(1,(signup?1150:850)/cw,(signup?620:410)/ch),step=0;step<5;step++,scale*=.82){
     out.width=Math.ceil(cw*scale);out.height=Math.ceil(ch*scale);
     const c=out.getContext('2d');c.imageSmoothingQuality='high';
     if(signup){c.fillStyle='#fff';c.fillRect(0,0,out.width,out.height)}
     c.drawImage(canvas,left-pad,top-pad,cw,ch,0,0,out.width,out.height);
     const url=signup?out.toDataURL('image/jpeg',.93):out.toDataURL('image/png');
     if(url.length<=limit)return url;
   }
   throw Error('La imagen tiene demasiado ruido. Acercá la cámara a la firma y al sello.');
 }
 return {ink,stable,catalog,numeric,latest,checkOxygen,attachOxygen,verifyOxygen,header,otherValue,invOther,source:()=>arm?.auto||arm?.history||{manual:true},
 readManual:()=>arm?.manual&&arm.input.isConnected&&arm.pid===selectedPatientId?{manual:true,po2:arm.input.value,source336:arm.history}:{}};
})();
