// Only rendered requests. No background reads and no changes to the underlying orders.
function hc338When(r){
  if(['urgente','urgent'].includes(r.priority))return {tone:'red',label:'Urgente'};
  const shift=({manana:'Mañana',tarde:'Tarde',noche:'Noche',morning:'Mañana',afternoon:'Tarde',night:'Noche'})[r.timing||r.priority]||'';
  const exact=String(r.scheduledAt||'');
  const time=/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/.test(exact)?Date.parse(exact):NaN;
  if(!shift&&!['fechaHora','programado','scheduled'].includes(r.priority)&&!Number.isFinite(time))return {tone:'old',label:'Sin prioridad'};
  const label=shift?'Turno '+shift.toLowerCase():'Programado';
  const date=r.scheduledDate?dmyFromDateISO(r.scheduledDate)+' · ':'';
  return {tone:'green',label,time,when:Number.isFinite(time)?dmyhmFromISODateTime(exact):date+'Sin hora'};
}
function hc338Row(service,r,pid,patient='',location=null,inProcess=false){
  const {tone,label,time,when}=hc338When(r),image=service==='img',micro=service==='micro';
  const attr=hcEscAttr,e=escHTML;
  const text=micro?buildMicroRequestItemsHTML(r):[(image?r.studies:r.items||[])?.join(', '),image?r.note:r.freeText].filter(Boolean).join(' · ');
  const place=location?[location.area,location.cama].filter(Boolean).join(' · '):'';
  const name=[patient,place].filter(Boolean).join(' · ');
  const meta=[dmyhmFromISODateTime(r.createdAt||''),r.createdByName].filter(Boolean).join(' · ');
  const info=image?'data-img-request-id="'+attr(r.id)+'" data-img-patient-id="'+attr(pid)+'"':'data-queue-open="'+service+'"';
  const print=micro?'<button class="qPrint" type="button" aria-label="Imprimir solicitud" title="Imprimir solicitud" data-queue-print><svg viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM16 11h2"/></svg></button>':'';
  return `<div class="q338 ${tone}" data-patient="${attr(pid)}" data-order="${attr(r.id)}">
    <div class="qOpen ${image?'moduleListItem':''}" ${info} role="button" tabindex="0" title="${image?'Responder solicitud':'Abrir solicitud'}">
      <div class="qDetails">${name?'<strong>'+e(name)+'</strong>':''}<span>${e(text||'—')}</span><small>${inProcess?'<b>En proceso · </b>':''}${e(meta)}</small></div>
      <div class="qTime"><span class="qTag" ${Number.isFinite(time)?'data-at="'+time+'"':''}>${e(label)}</span>${when?'<small>'+e(when)+'</small>':''}</div>
    </div>${print}</div>`;
}
(()=>{
  let timer;
  function sync(){
    clearTimeout(timer);
    if(document.hidden)return;
    const now=Date.now();
    let next=Infinity;
    for(const el of document.querySelectorAll('#medPanel .qTag[data-at]')){
      const at=Number(el.dataset.at);
      el.classList.toggle('due',now>=at);
      if(now<at)next=Math.min(next,at);
    }
    if(Number.isFinite(next))timer=setTimeout(sync,Math.min(60000,Math.max(1,next-Date.now())));
  }
  let queued=false;
  window.hc338Schedule=()=>{if(!queued){queued=true;queueMicrotask(()=>{queued=false;sync()})}};
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('focus',sync);
  document.addEventListener('keydown',ev=>{
    const open=ev.target.closest?.('.q338 .qOpen:not([data-img-patient-id]),#medImg .q338 .qOpen');
    if(!open||!['Enter',' '].includes(ev.key)||ev.repeat)return;
    if(open.hasAttribute('data-img-patient-id')&&!selectedPatientId)return; // existing image queue keyboard handler
    ev.preventDefault();open.click();
  });
  document.addEventListener('click',ev=>{
    const item=ev.target.closest?.('#medPanel .q338');
    if(!item)return;
    const {patient,order}=item.dataset;
    if(ev.target.closest('[data-queue-print]'))return printMicroRequest(patient,order);
    const type=ev.target.closest('[data-queue-open]')?.dataset.queueOpen;
    if(type==='lab')openLabRequest(patient,order);
    if(type==='micro')openMicroRequest(patient,order);
  });
})();
