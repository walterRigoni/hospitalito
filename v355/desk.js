(()=>{
 const $=id=>document.getElementById(id);
 const phrases={'evolution-1':'Evaluación inicial registrada.','evolution-2':'Se completó la reevaluación.','nursing-1':'Control de rutina registrado.','nursing-2':'Se completó el pase de turno.'};
 const title=author=>author==='medica'?'Evolución médica':'Informe de Enfermería';
 let stream,serial=0,rows=[],user,pending,busy=false,base,ready=false;
 const selected=()=>$('chart').value;
 function close(){
  ++serial;stream?.close();stream=null;user=null;ready=false;rows=[];pending=null;
  $('history').replaceChildren();$('desk').hidden=$('exit').hidden=true;$('login').hidden=false;$('who').textContent='Red local';
 }
 async function api(url,b){
  const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b),signal:AbortSignal.timeout(4500)});
  if(r.status===401){close();throw Error('Ingresá con tu cuenta de ensayo.')}
  if(!r.ok)throw Object.assign(Error('No se pudo confirmar la operación.'),{status:r.status});
  return r.json()
 }
 function controls(){
  $('save').disabled=!ready||busy||!$('entry').value;
  $('chart').disabled=$('entry').disabled=busy||!!pending;
  $('save').textContent=pending?'Confirmar envío pendiente':'Guardar en la sede'
 }
 function offline(){
  ready=false;controls();$('status').className='warn';
  $('status').textContent='Sin acceso a la sede. La información visible puede estar desactualizada.'
 }
 async function update(){
  const current=++serial,chart=selected();
  try{
   const r=await api('/read',{chart,after:rows.at(-1)?.seq||0});
   if(current!==serial||chart!==selected())return;
   if(!user){
    user=r.user;$('who').textContent=r.site+' · '+user;$('login').hidden=true;$('desk').hidden=$('exit').hidden=false;
    $('kind').textContent=title(user);
    $('entry').replaceChildren(new Option('Elegí una anotación de prueba',''));
    for(const [id,text] of Object.entries(phrases))if(id.startsWith(user==='medica'?'evolution':'nursing'))$('entry').add(new Option(text,id));
    stream=new EventSource('/events');stream.onmessage=update;stream.onerror=()=>{offline();update()}
   }
   rows.push(...r.rows);
   const s=r.siteState;
   ready=s.writable;
   if(pending&&!busy&&rows.some(row=>row.id===pending.id)){
    pending=null;$('entry').value='';$('notice').textContent='El servidor local confirmó el guardado.'
   }else if(pending&&!busy&&!ready){
    pending=null;$('entry').value='';$('notice').textContent='Envío sin confirmar. Revisá los registros de la sede antes de volver a indicar.'
   }
   $('status').className=s.online&&!s.pending?'':'warn';
   $('status').textContent=(s.blocked?'Enlace bloqueado':s.mode==='cloud'?'Modo Nube · Ensayo local en pausa':s.mode==='draining'?'Volviendo a Nube · Solo lectura':ready?'Modo híbrido · Ensayo local':'Permiso local vencido')+
    ' · '+(s.online?'Último contacto':'Sin confirmación reciente')+(s.lastOK?' '+new Date(s.lastOK).toLocaleString('es-AR'):'')+' · Pendientes de la sede '+s.pending;
   const log=$('history');
   if(r.rows.length||!log.childElementCount||log.dataset.confirmed!==String(s.confirmed)){
   log.dataset.confirmed=s.confirmed;log.replaceChildren();
   if(!rows.length)log.textContent='Todavía no hay registros.';
   for(const row of rows.slice().reverse()){
    const card=document.createElement('article');
    for(const [tag,value] of [['b',title(row.author)],['p',phrases[row.entry]],['small',new Date(row.at).toLocaleString('es-AR')+' · '+(row.seq<=s.confirmed?'Confirmado en nube':'Guardado local · Pendiente de nube')]]){
     const el=document.createElement(tag);el.textContent=value;card.append(el)
    }
    log.append(card)
   }
   }
   controls()
  }catch{if(current===serial){offline();if(!user)close()}}
 }
 $('login').onsubmit=async e=>{
  e.preventDefault();$('notice').textContent='';
  try{await api('/login',Object.fromEntries(new FormData(e.target)));e.target.reset();await update()}
  catch{$('notice').textContent='No se pudo iniciar la sesión de ensayo.'}
 };
 $('exit').onclick=async()=>{try{await api('/exit',{});close();$('notice').textContent=''}catch{$('notice').textContent='No se pudo confirmar la salida.'}};
 $('entry').onchange=()=>{base=rows.at(-1)?.seq||0;controls()};
 $('chart').onchange=()=>{rows=[];ready=false;$('entry').value='';$('history').replaceChildren();controls();update()};
 $('refresh').onclick=update;
 $('compose').onsubmit=async e=>{
  e.preventDefault();if(!ready||busy)return;
  const task=pending??={id:crypto.randomUUID(),chart:selected(),entry:$('entry').value,base};
  busy=true;controls();
  try{
   const r=await api('/save',task);
   if(task!==pending||!r.saved)return;
   pending=null;$('entry').value='';$('notice').textContent=''
  }catch(e){
   if(e.status===409){pending=null;$('entry').value='';$('notice').textContent='No se guardó. Revisá los cambios de la sede y volvé a elegir el registro.'}
   else if(user)$('notice').textContent='Guardado sin confirmar. Actualizá y reintentá el envío pendiente.'
  }finally{busy=false;controls();if(user)update()}
 };
 update()
})();
