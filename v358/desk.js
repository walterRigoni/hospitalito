(()=>{
 const actions={login:'Ingreso',exit:'Salida',ok:'Confirmación',disable:'Suspensión',download:'Descarga',read:'Consulta',admit:'Internación',readmit:'Reingreso',conflict:'Conflicto',denied:'Rechazo',reviewed:'Revisión',proposed:'Propuesta',rejected:'Ingreso fallido',pause:'Corte simulado',resume:'Reconexión',discharge:'Alta',transfer:'Traslado',assign:'Cambio de equipo',expired:'Vencimiento'};
 const $=s=>document.getElementById(s),json=JSON.stringify;
 let manual=false,pulse=0,stream,frame,base,latest,actor='',draft,editing=false,pending,busy=false,serial=0,tab,connected=false,ready=false;
 function notice(s,good=false){$('notice').className=good?'good':'';$('notice').textContent=s}
 function close(){
  manual=false;pulse=0;++serial;stream?.close();stream=null;frame=base=latest=draft=pending=tab=null;actor='';editing=busy=ready=connected=false;
  for(const k of ['container','review','userList','log','downloads','team','actions','case','chart','who','info','state'])$(k).replaceChildren();
  for(const k of ['workspace','admin','container','exit'])$(k).hidden=true;
  $('identity').textContent=$('code').value='';clearHistory();
  $('case').dataset.key='';$('files').hidden=true;$('login').hidden=false;notice('')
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
  $('save').disabled=busy||!connected||!ready||!draft||!!latest?.pending?.length||latest?.episode?.ended||!latest?.state.writable||latest?.role==='observador';
  $('save').textContent=pending?'Reintentar envío':cloud?'Proponer cambio':'Guardar en sede';
  $('chart').disabled=$('refresh').disabled=busy||!!pending;
  if(frame)frame.inert=busy||!!pending||!!latest?.pending?.length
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
  if(!frame||!base||e.source!==frame.contentWindow||e.origin!=='null')return;
  const x=e.data;
  if(x?.type==='boot')frame.contentWindow.postMessage({type:'start',chart:base.chart,body:base.body,episode:base.episode,user:actor,role:base.role,name:base.state.name,tab},'*');
  if(x?.type==='error')notice('No se pudo abrir el formulario.');
  if(x?.type==='ready'){ready=true;controls()}
  if(base.episode.ended||base.role==='observador')return;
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
  board358(r,api,update,notice);
  $('log').replaceChildren(...r.audit.map(a=>{
   const el=document.createElement('p');
   el.textContent=new Date(a.at).toLocaleString('es-AR')+' · '+a.actor+' · '+(actions[a.action]||a.action)+' · '+String(a.ref).slice(0,16);
   return el
  }))
 }
 function clearHistory(){
  const box=$('history');box.hidden=true;box.open=false;
  box.querySelector('summary').textContent='';box.querySelector('div').replaceChildren()
 }
 function historyFor(r){
  const box=$('history'),list=box.querySelector('div');
  const entries=r.roster.filter(e=>e.hc===r.episode.hc).sort((a,b)=>b.number-a.number);
  if(entries.length<2){clearHistory();return}
  box.hidden=false;box.querySelector('summary').textContent='HC QA-'+r.episode.hc+' · Internaciones con acceso ('+entries.length+')';
  list.replaceChildren(...entries.map(e=>{
   const b=document.createElement('button');b.textContent=episodeLabel(e)+' · '+episodePeriod(e);
   if(e.chart===r.chart){b.setAttribute('aria-current','true');b.disabled=true}
   b.onclick=()=>{
    if($('chart').disabled||latest?.chart!==r.chart)return;
    $('chart').value=e.chart;$('chart').onchange()
   };return b
  }))
 }
 function files(r){
  $('files').hidden=false;
  $('upload').hidden=r.state.side!=='local'||!!r.episode.ended||!['medico','imagenologo','bioquimico','microbiologo'].includes(r.role);
  $('downloads').replaceChildren(...r.files.map(f=>{
   const b=document.createElement('button');
   b.textContent=f.kind.toUpperCase()+' · '+f.author+' · '+new Date(f.at).toLocaleString('es-AR');
   b.onclick=async()=>{
    try{
     const file=await api('attachment',{chart:r.chart,id:f.id});
     if(latest?.chart!==r.chart)return;
     const a=document.createElement('a');a.download='Ensayo-'+f.id+'.'+file.kind;
     a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(file.data),x=>x.charCodeAt(0))],{type:'application/octet-stream'}));a.click();
     setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    }catch{notice('No se pudo descargar el archivo.')}
   };return b
  }))
 }
 $('upload').onchange=async()=>{
  const f=$('upload').files[0],r=latest;$('upload').value='';
  if(!r||!f)return;
  const kind={'application/pdf':'pdf','image/jpeg':'jpeg','image/png':'png'}[f.type];
  if(!kind||f.size>262144)return notice('Solo PDF, PNG o JPEG de ensayo de hasta 256 KiB.');
  if(draft||editing||busy||pending||base?.rev!==r.rev)return notice('Revisá el borrador antes de adjuntar.');
  busy=true;controls();
  try{
   const bytes=new Uint8Array(await f.arrayBuffer());let binary='';
   for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
   const out=await api('save',{chart:r.chart,base:r.rev,id:crypto.randomUUID(),patch:{file358:{kind,data:btoa(binary)}}});
   notice(out.result==='ok'?'Archivo guardado en la sede.':'Archivo sin aplicar. Revisá los cambios.')
  }catch{notice('Archivo sin confirmar. Verificá la lista antes de repetir.')}
  finally{busy=false;controls();update()}
 };
 function lost(){clearHistory();connected=false;if(frame)frame.hidden=true;$('files').hidden=true;$('review').hidden=true;if(actor)$('state').textContent='Sin conexión con este servidor.';$('info').textContent='Conexión interrumpida · Los datos pueden estar desactualizados';controls()}
 async function update(force=false){
  const current=++serial;let chart=$('chart').value;
  try{
   const r=await api('read',{chart,manual,known:latest?.chart===chart?latest.rev:-1});
   if(current!==serial)return;
   if(actor&&actor!==r.user){close();return}
   if(!actor){
    actor=r.user;$('who').textContent=r.state.name+' · '+actor;$('exit').hidden=false;$('login').hidden=true;
    $('admin').hidden=r.role!=='admin';$('workspace').hidden=$('container').hidden=r.role==='admin';
    pulse=Date.now();stream=new EventSource('/events');
    stream.addEventListener('pulse',e=>{
     pulse=Date.now();
     if(!connected){update();return}
     if(latest){
      const [last,online,writable]=JSON.parse(e.data);
      Object.assign(latest.state,{last,online,writable});
      $('info').textContent=label(latest.state)+' · Rev. '+latest.rev;controls()
     }
    });stream.onmessage=()=>{pulse=Date.now();update()};stream.addEventListener('stop',close);stream.onerror=()=>{lost();update()}
   }
   connected=true;if(frame)frame.hidden=false;$('review').hidden=false;
   if(r.role==='admin'){renderAdmin(r);return}
   chart=r.chart||'';
   $('chart').replaceChildren(...r.roster.map(x=>new Option(episodeLabel(x),x.chart)));
   $('chart').value=chart;
   if(r.missing){
    clearHistory();manual=true;
    $('chart').prepend(new Option('Elegí la internación',''));$('chart').value='';
    frame=base=latest=pending=draft=null;editing=ready=false;tab=null;
    for(const k of ['container','review','downloads'])$(k).replaceChildren();
    $('files').hidden=true;$('info').textContent=label(r.state);
    notice(r.roster.length?'La internación ya no está disponible. Elegí una internación autorizada.':'Sin internaciones disponibles para este usuario.');controls();return
   }
   manual=false;files(r);historyFor(r);
   r.body??=latest?.body;
   const wasPending=latest?.pending?.length;
   latest=r;
   $('info').textContent=label(r.state)+' · Rev. '+r.rev;
   if(!base||force||base.chart!==chart||r.episode.ended&&!base.episode.ended){if(r.episode.ended)pending=null;notice(r.episode.ended?'Internación cerrada. Solo consulta. Los cambios sin confirmar no se aplicaron.':'');mount(r)}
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
  if(!connected||!base||!draft||busy||latest?.episode?.ended)return;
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
 $('chart').onchange=()=>{if(!$('chart').value||!discard()){$('chart').value=base?.chart||'';return}
  clearHistory();frame=base=latest=draft=tab=null;editing=ready=false;$('files').hidden=true;
  for(const k of ['container','downloads','review'])$(k).replaceChildren();
  controls();update(true)};
 $('exit').onclick=async()=>{if(discard())try{await api('exit',{});close()}catch{notice('No se pudo confirmar la salida.')}};
 window.addEventListener('beforeunload',e=>{if(draft||pending){e.preventDefault();e.returnValue=true}});
 setInterval(()=>{
  if(actor&&Date.now()-pulse>24000){lost();pulse=Date.now();update()}
 },5000);
 update()
})();
