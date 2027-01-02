(()=>{
 const $=s=>document.getElementById(s),json=JSON.stringify;
 let stream,frame,base,latest,actor='',draft,editing=false,pending,busy=false,serial=0,tab,connected=false,ready=false;
 function notice(s,good=false){$('notice').className=good?'good':'';$('notice').textContent=s}
 function close(){
  ++serial;stream?.close();stream=null;frame=base=latest=draft=pending=tab=null;actor='';editing=busy=ready=connected=false;
  for(const k of ['container','review','users','who','info','state'])$(k).replaceChildren();
  for(const k of ['workspace','admin','container','exit'])$(k).hidden=true;
  $('login').hidden=false;notice('')
 }
 async function api(path,b){
  const prior=actor;
  const res=await fetch('/'+path,{method:'POST',headers:{'content-type':'application/json','x-operator':actor},body:json(b),signal:AbortSignal.timeout(6000)});
  if(prior!==actor)throw Error('Cambio de operador');
  if(res.status===401){close();throw Error('Ingresá al ensayo')}
  if(!res.ok)throw Object.assign(Error('Solicitud rechazada'),{status:res.status});
  return res.json()
 }
 function controls(){
  const cloud=latest?.state.side==='cloud';
  $('save').disabled=busy||!connected||!ready||!draft||!!latest?.pending.length||!latest?.state.writable||latest?.role==='observador';
  $('save').textContent=pending?'Reintentar envío':cloud?'Proponer cambio':'Guardar en sede';
  $('chart').disabled=$('refresh').disabled=busy||!!pending;
  if(frame)frame.inert=busy||!!pending||!!latest?.pending.length
 }
 function mount(r){
  base=r;draft=null;editing=false;ready=false;
  frame=document.createElement('iframe');frame.title='Historia clínica de ensayo';
  frame.sandbox='allow-scripts allow-modals';frame.src='/forms';$('container').replaceChildren(frame);controls()
 }
 function changed(data){
  const patch={};
  for(const [k,v] of Object.entries(data)){
   if(json(v)===json(base.body[k]))continue;
   if(!(k in base.body)&&(v==null||v===''||json(v)==='[]'||json(v)==='{}'))continue;
   if(!base.fields.includes(k)){notice('Campo fuera del permiso de ensayo. Revisá '+k+'. No se envió.');return null}
   patch[k]=v
  }
  return Object.keys(patch).length?patch:null
 }
 window.addEventListener('message',e=>{
  if(!frame||e.source!==frame.contentWindow||e.origin!=='null')return;
  const x=e.data;
  if(x?.type==='boot')frame.contentWindow.postMessage({type:'start',chart:base.chart,body:base.body,user:actor,role:base.role,name:base.state.name,tab},'*');
  if(x?.type==='error')notice('No se pudo abrir el formulario.');
  if(x?.type==='ready'){ready=true;controls()}
  if(x?.type==='editing')editing=true;
  if(x?.type==='data'&&x.body&&x.chart===base.chart&&!pending&&!busy){
   draft=changed(x.body);tab=x.tab;
   if(draft)notice(base.rev!==latest.rev?'La historia cambió. El borrador debe revisarse.':'Borrador del formulario. Falta enviarlo con el botón superior.');
   controls()
  }
 });
 function review(r){
  const el=$('review');el.replaceChildren();
  for(const c of r.conflicts){
   const d=document.createElement('details'),title=document.createElement('summary'),pre=document.createElement('pre'),btn=document.createElement('button');
   title.textContent='Cambio sin aplicar · '+({conflict:'Versión anterior',expired:'Propuesta vencida',denied:'Acceso suspendido'}[c.result])+' · Revisar';
   pre.textContent=json({propuesto:c.patch,actual:Object.fromEntries(Object.keys(c.patch).map(k=>[k,r.body[k]??null]))},null,2);
   btn.textContent='Mantener la versión de la sede';
   btn.onclick=async()=>{try{await api('review',{id:c.id});await update()}catch{notice('Sin confirmación de revisión.')}};
   d.append(title,document.createTextNode('Para aplicar una corrección, revisá ambos registros y volvé a cargarla desde la versión actual.'),pre,btn);el.append(d)
  }
 }
 function label(s){
  const cloud=s.side==='cloud';
  return (cloud?'Nube de ensayo':'Sede local')+' · '+(s.online?'Último enlace':'Sin enlace confirmado')+
   (s.last?' '+new Date(s.last).toLocaleTimeString('es-AR'):'')+' · '+s.pending+' pendientes'+(s.writable?'':' · Solo lectura')
 }
 function renderAdmin(r){
  $('state').textContent=label(r.state)+' · '+r.state.seq+' operaciones procesadas';
  $('pause').hidden=r.state.side!=='local';$('pause').textContent=r.paused?'Reconectar':'Simular corte de Internet';
  $('pause').onclick=async()=>{try{await api('pause',{value:!r.paused});update()}catch{notice('No se confirmó el cambio.')}};
  $('users').replaceChildren();
  for(const name of r.users.filter(n=>n!==actor)){
   const b=document.createElement('button');b.textContent='Suspender '+name;b.style.margin='4px';
   b.onclick=async()=>{if(confirm('¿Suspender a '+name+' en este servidor de prueba?'))try{await api('disable',{name});update()}catch{notice('No se confirmó la suspensión.')}};
   $('users').append(b)
  }
 }
 function lost(){connected=false;if(actor)$('state').textContent='Sin conexión con este servidor.';$('info').textContent='Conexión interrumpida · Los datos pueden estar desactualizados';controls()}
 async function update(force=false){
  const current=++serial,chart=$('chart').value;
  try{
   const r=await api('read',{chart,known:latest?.chart===chart?latest.rev:-1});
   if(current!==serial)return;
   if(actor&&actor!==r.user){close();return}
   if(!actor){
    actor=r.user;$('who').textContent=r.state.name+' · '+actor;$('exit').hidden=false;$('login').hidden=true;
    $('admin').hidden=r.role!=='admin';$('workspace').hidden=$('container').hidden=r.role==='admin';
    stream=new EventSource('/events');stream.onmessage=()=>update();stream.addEventListener('stop',close);stream.onerror=()=>{lost();update()}
   }
   connected=true;
   if(r.role==='admin'){renderAdmin(r);return}
   r.body??=latest?.body;
   const wasPending=latest?.pending.length;
   latest=r;
   $('info').textContent=label(r.state)+' · Rev. '+r.rev;
   if(!base||force||base.chart!==chart){notice('');mount(r)}
   else if(!busy&&!pending&&r.rev!==base.rev){
    if(editing||draft){notice('Hay una versión más reciente. Se conserva tu borrador para revisión.')}
    else{mount(r);notice('Se incorporaron cambios de la sede.',true)}
   }
   if(!busy&&r.pending.length)notice('Propuesta pendiente. Todavía no se aplicó en la sede.');
   else if(!busy&&wasPending&&!pending&&!draft&&r.conflicts.length)notice('La sede no aplicó la propuesta. Revisá la diferencia.');
   if(!busy&&!draft&&r.state.side==='local'&&!r.state.pending&&r.state.online&&$('notice').textContent.startsWith('Guardado local'))notice('Guardado en sede y confirmado en nube.',true);
   review(r);controls()
  }catch{if(current===serial){lost();if(!actor){close();if(!navigator.onLine)notice('Sin acceso a este servidor.')}}}
 }
 $('login').onsubmit=async e=>{e.preventDefault();try{await api('login',Object.fromEntries(new FormData(e.target)));e.target.reset();await update()}catch{notice('No se pudo ingresar. Revisá los datos de ensayo.')}};
 $('save').onclick=async()=>{
  if(!draft||busy)return;
  pending??={id:crypto.randomUUID(),base:base.rev,chart:base.chart,patch:draft};
  const task=pending;busy=true;controls();
  try{
   const out=await api('save',task);
   if(task!==pending)return;
   pending=null;editing=false;draft=null;
   if(out.result==='ok'){
    base={...base,rev:out.rev,body:{...base.body,...task.patch}};
    if(latest.state.side==='local')notice('Guardado local · Falta confirmación de nube.');else notice('Confirmado por la sede.',true);frame.contentWindow.postMessage({type:'saved'},'*')
   }else if(out.result==='pending')notice('Propuesta pendiente. Todavía no se aplicó en la sede.');
   else{notice('No se aplicó. Revisá las diferencias.');base=null}
  }catch(err){
   if(err.status&&err.status<500){pending=null;notice(err.status===413?'El cambio excede el límite de 512 KiB del ensayo. No se guardó.':err.status===409?'La historia cambió. Revisá el borrador antes de abrir la versión actual.':'No se guardó. Revisá los permisos y los campos autorizados para tu rol.')}
   else if(actor)notice('Sin confirmación. Reintentá el mismo envío.')
  }finally{busy=false;controls();if(actor)update()}
 };
 const discard=()=>!(editing||draft||pending)||confirm('¿Dejar este borrador y abrir la versión del servidor?');
 $('refresh').onclick=()=>{if(discard())update(true)};
 $('chart').onchange=()=>{if(!discard()){$('chart').value=base.chart;return}tab=null;ready=false;$('container').replaceChildren();controls();update(true)};
 $('exit').onclick=async()=>{if(discard())try{await api('exit',{});close()}catch{notice('No se pudo confirmar la salida.')}};
 window.addEventListener('beforeunload',e=>{if(draft||pending){e.preventDefault();e.returnValue=true}});
 setInterval(()=>{if(!latest)return;
  const s=latest.state,age=Date.now()-s.last;
  if(s.online&&age>=65000||s.writable&&age>=(s.side==='cloud'?65000:28800000))update()},15000);
 update()
})();
