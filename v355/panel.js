 let pilotSite354='';
 function serverPanel354(){
  const area=document.createElement('details');
  area.className='server354';
  area.innerHTML='<summary><span class="icon354"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><path d="M5 6.5h3m-3 11h3"/></svg></span><strong>Servidor local</strong><small>Atención en la nube</small><span class="arrow354" aria-hidden="true">›</span></summary><div class="body354"><div class="step354"></div><p role="status"></p></div>';
  panel.append(area);
  const host=area.querySelector('.step354'),msg=area.querySelector('[role=status]'),here=site(),before=device;
  const live=()=>area.isConnected&&area.open&&current()&&site()===here&&device===before;
  let pending=false,timer=0;
  function modes355(state={}){
   const group=document.createElement('div');
   group.className='mode355';
   const available=state.capable&&state.recent&&state.linked&&state.mode!=='draining';
   const hybrid=state.mode==='hybrid'||state.mode==='draining';
   group.innerHTML='<h3>Modalidad de la institución</h3><div role="group" aria-label="Modalidad de ensayo"><button type="button" aria-pressed="'+!hybrid+'">Nube</button><button type="button" aria-pressed="'+hybrid+'">Híbrida</button></div><p></p><small></small>';
   const [cloud,mixed]=group.querySelectorAll('button');
   cloud.disabled=!available||!hybrid;mixed.disabled=!available||hybrid;
   const message=group.querySelector('p'),sub=group.querySelector('small');
   message.textContent=state.mode==='draining'?'Volviendo a Nube. Esperá a que la sede cierre la cola de envíos.':
    state.mode&&state.applied===false&&state.capable?'Cambio solicitado. Falta la confirmación del servidor local.':
    !state.capable?'La modalidad híbrida necesita el conector de ensayo v355 habilitado por Sistemas.':
    !state.recent?'Sin señal reciente. Consultá el estado para cambiar de modalidad.':
    hybrid?'Híbrida en ensayo. Las anotaciones ficticias se guardan en la sede y se envían al recuperar la conexión.':'La atención sigue en la nube. El ensayo local está en pausa.';
   sub.textContent=state.capable?'Ensayo aislado · Registros ficticios confirmados en nube: '+state.confirmed:'La atención clínica requiere Internet.';
   function choose(mode){
    group.querySelector('[role=group]').hidden=true;
    message.textContent=mode==='hybrid'?'¿Habilitar el ensayo local con pacientes ficticios? La atención real sigue en la nube.':'¿Pausar el ensayo local? Se completarán los envíos pendientes antes de volver a Nube.';
    const buttons=document.createElement('div');buttons.className='buttons355';
    buttons.innerHTML='<button type="button" class="btn">Cancelar</button><button type="button" class="btn primary">Confirmar cambio</button>';
    buttons.firstChild.onclick=()=>show(state);
    buttons.lastChild.onclick=()=>request('mode',{mode,revision:state.revision,generation:state.generation});
    group.append(buttons)
   }
   cloud.onclick=()=>choose('cloud');mixed.onclick=()=>choose('hybrid');
   host.prepend(group);
  }
  function show(state){
   host.replaceChildren();
   if(!state.linked){
    host.innerHTML='<h3>Vincular con esta institución</h3><p>Ingresá el código que muestra el servidor del sanatorio. Dura 10 minutos y se usa una sola vez.</p><div class="pair354"><label>Código del servidor<input placeholder="XXXX-XXXX-XXXX" autocapitalize="characters" spellcheck="false" autocomplete="off" maxlength="18"></label><button type="button" class="btn primary" disabled>Vincular servidor</button></div><p>El código conecta el servidor de ensayo. No modifica las historias reales.</p>';
    const field=host.querySelector('input'),btn=host.querySelector('button');
    field.oninput=()=>{const raw=field.value.toUpperCase().replace(/[ -]/g,'');btn.disabled=!/^[A-HJ-NP-Z2-9]{12}$/.test(raw)};
    field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();btn.click()}};
    btn.onclick=()=>{const code=field.value;field.value='';btn.disabled=true;request('pair',{code})}
   }else{
    const seen=state.seen?new Date(state.seen).toLocaleString('es-AR'):'Sin confirmación del equipo';
    host.innerHTML='<h3></h3><p class="seen354"></p><p>La atención clínica sigue en la nube. El ensayo local solo admite pacientes ficticios.</p><div class="buttons354"><button type="button" class="btn">Consultar estado</button><button type="button" class="btn">Desvincular servidor</button></div>';
    host.querySelector('h3').textContent=state.recent?'Prueba de conexión confirmada':state.seen?'Sin señal reciente':'Vinculado · Esperando la primera señal';
    host.querySelector('.seen354').textContent=state.seen?'Última prueba confirmada · '+seen:seen;
    const [check,remove]=host.querySelectorAll('button');
    check.onclick=()=>request('status');
    remove.disabled=!!state.mode&&state.mode!=='cloud';
    remove.onclick=()=>{
     clearTimeout(timer);host.querySelector('.mode355')?.remove();
     host.querySelector('h3').textContent='¿Desvincular el servidor de esta institución?';
     host.querySelector('.seen354').textContent='El equipo dejará de enviar pruebas. Conservás el acceso de ADMIN.';
     check.textContent='Cancelar';check.onclick=()=>show(state);
     remove.textContent='Confirmar desvinculación';remove.onclick=()=>request('remove',{generation:state.generation})
    }
   }
   modes355(state)
  }
  async function request(task,extra={}){
   if(!live()||pending)return;
   clearTimeout(timer);pending=true;host.inert=true;msg.textContent='Consultando…';
   try{
    const {state}=await call('bridge354',{site:here,task,...extra});
    if(!live())return;
    if(typeof state?.linked!=='boolean')throw Error();
    show(state);msg.textContent=task==='remove'?'Servidor desvinculado.':'';
    if((task==='pair'&&!state.seen)||task==='mode')timer=setTimeout(()=>request('status'),15000)
   }catch(e){
    if(!live())return;
    if(e.status===401){leave(true);return}
    msg.textContent=e.status===409?'Actualizá el estado antes de volver a cambiar la modalidad.':e.status===429?'Demasiados intentos. Esperá cinco minutos.':task==='pair'&&e.status===403?'No se pudo vincular. Revisá el código y su vencimiento.':'Sin confirmación. Consultá el estado antes de repetir la operación.';
    if(task!=='pair'||e.status!==403){
     const retry=document.createElement('button');retry.type='button';retry.className='btn';retry.textContent='Consultar estado';retry.onclick=()=>request('status');host.replaceChildren(retry)
    }
   }finally{pending=false;host.inert=false}
  }
  function open(){
   clearTimeout(timer);msg.textContent='';host.replaceChildren();
   if(!live())return;
   if(here!==pilotSite354){
    host.innerHTML='<h3>Preparación del servidor</h3><p>Sistemas debe instalar el conector y habilitar el piloto en esta sede. Después podrás vincular el servidor con un código desde aquí.</p><p>La atención sigue en la nube y requiere Internet.</p>';
    modes355();return
   }
   request('status')
  }
  area.ontoggle=open;
  area.ready354=()=>{if(live())open()}
 }
