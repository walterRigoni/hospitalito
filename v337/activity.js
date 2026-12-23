(()=>{
'use strict';
const endpoint='https://frbuhczonftjtvmviehw.supabase.co/functions/v1/hospitalito-seed-bind';
const error='Sin confirmación del servidor. Verificá el estado antes de repetir.';
async function call(action,data={},keepalive=false){
 let r,j;
 try{
  r=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json',apikey:'sb_publishable_izvgUn3YKK4i_GD1OB5C6A_UJQl93ol'},cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000),body:JSON.stringify({operationId:crypto.randomUUID(),...data,action}),keepalive});
  j=await r.json();
 }catch{throw Error(error)}
 if(!r.ok||!j.ok)throw Error(r.status===429?'Demasiados intentos. Esperá cinco minutos.':r.status>=500?error:'No se pudo autorizar. Revisá los datos o volvé a ingresar.');
 return j;
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const mfa='<label>Tu contraseña<input name="personal" type="password" autocomplete="off" required></label>';
function dialog(title){
 const d=document.createElement('dialog');d.className='h337';d.setAttribute('aria-label',title);
 d.innerHTML='<button type="button" class="exit" aria-label="Cerrar">×</button><h2>'+title+'</h2><section></section><div role="status"></div>';
 d.querySelector('.exit').onclick=()=>d.close();
 d.addEventListener('close',()=>{d.replaceChildren();d.remove()},{once:true});
 document.body.append(d);d.showModal();return d
}
const tokenNow=()=>window.hc289ClientSession?.token||window.hcGlobalAuthToken?.();
const date=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const local=s=>new Date(s).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'medium'});
function activity(token=tokenNow(),institutionId=''){
 const d=dialog('Mi actividad'),q=s=>d.querySelector(s),zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
 const since=new Date();since.setDate(since.getDate()-29);
 const send=(action,x={})=>call(action,{...x,token,institutionId});
 q('section').innerHTML='<p>Uso y seguridad · '+esc(zone)+' · '+(institutionId?'Administración institucional':'Cuenta personal')+'</p><form><div class="pair"><label>Desde<input type="date" name="from" required value="'+date(since)+'"></label><label>Hasta<input type="date" name="to" required value="'+date(new Date())+'"></label><label>Agrupar<select name="unit"><option value="day">Día</option><option value="week">Semana</option><option value="month">Mes</option></select></label></div><button type="submit">Aplicar</button> Hasta 90 días</form><div data-rows></div><div data-list></div>';
 let filters,page=0,serial=0;
 const message=q('[role=status]');
 async function load(n){
  const version=++serial;message.textContent='Consultando…';q('[data-rows]').replaceChildren();q('[data-list]').replaceChildren();
  try{
   const [a,s]=await Promise.all([send('history',{...filters,zone,page:n}),send('sessions')]);
   if(!d.open||version!==serial)return;
   const max=Math.max(1,...a.series.map(x=>x.logins));
   const kinds={login:'Ingreso',failed:'Intento fallido',logout:'Salida confirmada',revoked:'Revocación'};
   page=n;
   q('[data-rows]').innerHTML='<h3>Inicios por período</h3>'+(a.series.length?a.series.map(x=>'<div>'+esc(x.label)+' · '+Number(x.logins)+' inicios · '+Number(x.sessions)+' sesiones · '+Number(x.failures)+' fallos<meter min="0" max="'+max+'" value="'+Number(x.logins)+'" aria-label="Inicios del '+esc(x.label)+'"></meter></div>').join(''):'Sin actividad registrada en este período.')+
    '<h3>Eventos</h3><ol>'+a.events.map(e=>'<li><strong>'+esc(kinds[e.kind])+'</strong> · '+local(e.at_time)+'<br>'+esc(e.agent)+(e.seconds!=null?' · Sesión de '+Number(e.seconds)+' s':'')+'</li>').join('')+'</ol><button type="button" id="prev337" '+(!n?'disabled':'')+'>Anterior</button> '+(n+1)+' <button type="button" id="next337" '+(!a.more?'disabled':'')+'>Siguiente</button>';
   q('#prev337').onclick=()=>load(page-1);q('#next337').onclick=()=>load(page+1);
   q('[data-list]').innerHTML='<h3>Sesiones activas de esta versión</h3><p>La duración solo se informa con salida confirmada. El cierre de una pestaña no confirma una salida.</p>'+s.sessions.map((x,i)=>'<details><summary>'+esc(x.agent)+' · '+local(x.started)+(x.current?' · Actual':'')+'</summary>Vence el '+local(x.expires)+(x.current?'':'<form data-i="'+i+'">'+mfa+'<button type="submit">Revocar sesión</button></form>')+'</details>').join('');
   d.querySelectorAll('[data-i]').forEach(f=>f.onsubmit=async ev=>{
    ev.preventDefault();const data=Object.fromEntries(new FormData(f));f.reset();f.querySelector('button').disabled=true;
    try{await send('revoke',{...data,id:s.sessions[f.dataset.i].id});if(d.open)load(page)}catch(e){message.textContent=e.message;f.querySelector('button').disabled=false}
   });
   message.textContent='';
  }catch(e){if(version===serial)message.textContent=e.message}
 }
 q('form').onsubmit=e=>{e.preventDefault();filters=Object.fromEntries(new FormData(e.target));load(0)};q('form').requestSubmit()
}
function leave(token=tokenNow()){
 document.querySelectorAll('dialog.h337').forEach(d=>d.close());document.getElementById('sync337')?.remove();last=null;
 if(token)call('logout',{token},true).catch(()=>{});
}
let last=null;
function state(text='',cls='',ack=false){
 if(!window.hcGlobalAuthToken?.()||!document.body||!session||session.role==='superadmin'||session.localSeed)return;
 let b=document.getElementById('sync337');
 if(!b){b=document.createElement('button');b.id='sync337';b.type='button';b.title='Volver a consultar la sincronización';b.onclick=()=>window.hc215SyncCycle?.(false);document.body.append(b)}
 const site=localStorage.getItem('hc.globalAuth.currentInstitution.v180');
 if(ack&&navigator.onLine)last={at:new Date(),site};
 if(last?.site!==site)last=null;
 const ok=!!ack&&navigator.onLine;
 b.dataset.ok=String(ok);
 b.textContent=(!navigator.onLine?'Sin conexión':ok?'En línea':/sin enviar|sin conexión|reconectando/.test(text)?'Error · Reintentar':/pendiente|local|envío/.test(text)?'Pendiente':cls==='bad'||cls==='err'||/sin enviar|sin conexión|reconectando/.test(text)?'Error · Reintentar':'Degradado · Por verificar')+' · '+(last?'Última sincronización '+last.at.toLocaleTimeString('es-AR'):'Sin sincronización confirmada');
}
addEventListener('offline',()=>state());addEventListener('online',()=>state());
document.addEventListener('click',e=>{if(e.target.closest('[data-activity337]'))activity();});
const traces=[];
function measure(phase,start,rid){
 if(traces.length>=80)traces.shift();
 traces.push({phase,ms:Math.round(performance.now()-start),id:/^[0-9a-f-]{36}$/.test(rid)?rid:null})
}
function timing(){
 const t=performance.getEntriesByType('navigation')[0];if(!t)return {traces};
 return {dns:t.domainLookupEnd-t.domainLookupStart,tls:t.secureConnectionStart?t.connectEnd-t.secureConnectionStart:null,ttfb:t.responseStart-t.requestStart,download:t.responseEnd-t.responseStart,interactive:t.domInteractive,bytes:t.transferSize,traces:traces.slice()}
}
window.HC337={measure,timing,call,activity,leave,state,mfa,esc}
})();
