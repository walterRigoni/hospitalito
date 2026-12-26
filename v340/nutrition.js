// Resolve only by stable link within the same patient's current plan.
// A read never repairs, deletes or reactivates any saved indication.
function hc340State(req){
  if(!req||req.deletedAt||req.deleted||req.suspendedAt||/^(suspended|suspendida|deleted|cancelled|canceled|finished|completed)$/i.test(req.status||''))return 'suspended';
  return req.active===false||/^(paused|pausada|inactive)$/i.test(req.status||'')?'paused':'active';
}
function hc340Diet(item){
  return !!item&&hcIsFreeTextPrescriptionItem(item)&&
    (hc286IsDiet(item)||/^nutrici[oó]n\b/i.test(item.drugName||'')||!!item.nutritionStatus);
}
function hc340Link(cur,it){
  if(!hc340Diet(it))return null;
  const id=String(it.linkedModuleId??'').trim();
  if(!id&&!it.modulePrescription&&!it.nutritionStatus)return null; // independent free text
  const matches=id?(cur?.nutritionRequests||[]).filter(r=>r&&String(r.id)===id):[];
  if(matches.length!==1)return {state:'review'};
  const request=matches[0],state=hc340State(request);
  if(state==='suspended')return {state,request};
  const copies=(cur?.prescripciones?.infusionesContinuas||[]).filter(x=>hc340Diet(x)&&
    String(x.linkedModuleId??'')===id&&!hcIsDeletedPrescriptionItem(x)&&!hcIsTerminalPrescriptionItem(x)&&x.nutritionStatus!=='suspended');
  if(copies.length!==1)return {state:'review',request};
  if(state==='active'&&(it.active===false||it.nutritionStatus==='paused'||it.nutritionStatus==='suspended'||hc340State(it)!=='active'))return {state:'review',request};
  return {state,request};
}
function hc340Current(cur,items,includePaused=false){
  return items.filter(item=>{
    const link=hc340Link(cur,item);
    return !link||link.state==='active'||(includePaused&&link.state==='paused');
  });
}
function hc340Review(cur){
  const messages=new Set();
  for(const it of cur?.prescripciones?.infusionesContinuas||[]){
    if(!hc340Diet(it)||hcIsDeletedPrescriptionItem(it)||hcIsTerminalPrescriptionItem(it))continue;
    const link=hc340Link(cur,it);
    if(link?.state==='review')messages.add(String(it.text||it.freeText||it.drugName||'Nutrición'));
  }
  for(const req of cur?.nutritionRequests||[]){
    if(hc340State(req)!=='active')continue;
    const present=(cur?.prescripciones?.infusionesContinuas||[]).some(row=>
      hc340Diet(row)&&!hcIsDeletedPrescriptionItem(row)&&!hcIsTerminalPrescriptionItem(row)&&
      String(row.linkedModuleId??'')===String(req.id)&&row.nutritionStatus!=='suspended');
    if(!present)messages.add((req.type||'Nutrición')+' · Solicitud sin prescripción vinculada vigente.');
  }
  return messages.size?'<aside class="hc340Review" role="alert"><strong>Nutrición · Revisar vínculo</strong><p>Hay diferencias entre la solicitud y la prescripción. Verificá el estado antes de indicar o administrar.</p>'+
    [...messages].map(msg=>'<div>'+escHTML(msg)+'</div>').join('')+'<button type="button" class="btn small" data-hc340-retry>Reintentar sincronización</button></aside>':'';
}
document.addEventListener('click',event=>{
  const btn=event.target.closest?.('[data-hc340-retry]');
  if(!btn||btn.disabled)return;
  btn.disabled=true;
  Promise.resolve(window.hc339RetryBoth?.()).finally(()=>btn.disabled=false);
});
