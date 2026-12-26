 let identity={},revision=0,logo='',edit=false,loading=null;
 const site=()=>inst?.id||'';
 function current(){return !!inst&&d.isConnected&&localStorage.getItem(storeKey)===device}
 async function workspace(op,args={}){
  if(!current())throw Error('Vinculá este equipo a tu institución.');
  const before=device,place=site();
  let response;
  try{response=await call('workspace-'+op,{site:place,...args})}catch(e){
   if(e.status===401&&before===device)leave(true);
   throw e
  }
  if(!current()||before!==device||place!==site())throw Error('Cambió el vínculo de este equipo.');
  return response
 }
 function paintProfile(data){
  identity=data.details||{};revision=data.revision||0;logo=data.logo||'';
  window.decorateAccount342();
  const mark=panel.querySelector('.mark344');
  if(mark&&logo){const temp=document.createElement('div');temp.innerHTML=institution344({...inst,logoData:logo},true);mark.replaceWith(temp.querySelector('.mark344'))}
 }
 function hydrate(){
  if(!loading)loading=workspace('profile').then(paintProfile).finally(()=>loading=null);
  return loading
 }
 async function profile(box){
  box.innerHTML='<div class="hcSettingsPage" data-hc314-profile-page><h2>Perfil</h2><div class="hcSettingsGrid"><div class="hcSettingsCard">Cargando perfil…</div></div></div>';
  const card=box.querySelector('.hcSettingsCard');
  if(inst){
   try{await hydrate()}catch(e){card.textContent=e.message;return}
  }
  if(!card.isConnected)return;
  const fields=window.HC314.accountFields({name:'ADMIN',username:'admin',phone:identity.phone||'',email:identity.email||'',photo:identity.photo||'',specialty:identity.title||''},'Administrador institucional',inst?.name||'Sin vincular')
   .filter(f=>!['professionalTitle','licenseNumber'].includes(f.key)).map(f=>({...f,editable:!!inst&&['specialty','email','phone','photo'].includes(f.key),label:f.key==='specialty'?'Área o función':f.label}));
  card.innerHTML=window.HC314.profileRows(fields);
  if(!inst){card.insertAdjacentHTML('beforeend','<p>Para editar este perfil, vinculá la institución.</p><button class="btn primary">Vincular institución</button>');card.querySelector('button').onclick=()=>{window.hcSettingsClose();go('conf')};return}
  window.HC314.bindProfile(card,fields,async(field,value)=>{
   if(field.key==='photo'){
    const img=new Image();img.src=value;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=canvas.height=440;
    const side=Math.min(img.width,img.height);
    canvas.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,440,440);value=canvas.toDataURL('image/jpeg',.88)
   }
   if(!card.isConnected)throw Error('Volvé a abrir el perfil.');
   paintProfile(await workspace('field',{revision,field:field.key==='specialty'?'title':field.key,value}));
   return value
  })
 }
 function contacts(box,chat=false){
  box.innerHTML='<div class="hcSettingsPage comm344"><div class="tools343"><h2>Miembros</h2><button class="btn" data-global>Chat general</button></div><div role="status">Cargando miembros…</div><section></section></div>';
  const content=box.firstChild,status=content.querySelector('[role=status]'),body=content.querySelector('section'),heading=content.querySelector('h2'),top=content.querySelector('button');
  const active=()=>content.isConnected&&current()&&box.closest('.show');
  let members=[],serial=0;
  function list(){
   ++serial;heading.textContent='Miembros';top.textContent='Chat general';top.onclick=()=>thread();
   status.textContent=inst.name;
   body.innerHTML='<input type="search" aria-label="Buscar miembro" placeholder="Buscar por nombre o rol"><div class="team344"></div>';
   const input=body.firstChild;
   input.oninput=()=>{
    body.lastChild.innerHTML=members.map((m,i)=>[m.name,m.username,roles343[m.role]].join(' ').toLowerCase().includes(input.value.toLowerCase().trim())?'<article><div><b>'+esc(m.name)+'</b><small>'+esc(roles343[m.role]||m.role)+'</small></div><button class="btn" data-peer="'+i+'">Mensaje</button></article>':'').join('')||'<p>Sin miembros para mostrar.</p>'
   };
   input.oninput();body.lastChild.onclick=e=>{const b=e.target.closest('[data-peer]');if(b)thread(members[Number(b.dataset.peer)])}
  }
  function thread(member){
   const id=++serial,peer=member?.username||'';
   heading.textContent=member?.name||'Chat general';top.textContent='Miembros';top.onclick=list;
   body.innerHTML='<p>'+(peer?'Conversación privada con esta persona.':'Los comunicados llegan al personal de '+esc(inst.name)+'.')+'</p><div class="messages344" role="log"></div><form><label>Mensaje<textarea rows="3" maxlength="8000" required></textarea></label><div class="tools343"><button class="btn primary" type="submit">'+(peer?'Enviar mensaje':'Publicar comunicado')+'</button><button type="button" class="btn">Actualizar</button></div></form>';
   const msgs=body.querySelector('[role=log]'),f=body.querySelector('form'),input=f.querySelector('textarea'),refresh=f.querySelector('[type=button]');
   let pending=null,busy=false;
   async function load(send=false,quiet=false){
    if(!active()||serial!==id)return;
    if(busy){if(send)status.textContent='Actualizando la conversación. Volvé a enviar en unos segundos.';return}
    const text=input.value.trim();if(send&&!text)return;
    if(send&&(!pending||pending.body!==text))pending={id:crypto.randomUUID(),body:text};
    busy=true;f.inert=send;top.disabled=send;f.querySelector('[type=submit]').disabled=true;
    if(!quiet)status.textContent=send?'Enviando…':'Actualizando…';
    try{
     const result=await workspace(send?'send':'messages',{peer,...(send?pending:{})});
     if(!active()||id!==serial)return;
     const bottom=msgs.scrollHeight-msgs.clientHeight-msgs.scrollTop<32,oldTop=msgs.scrollTop;
     const markup=result.messages.map(m=>'<article class="'+(m.mine?'own344':'')+'"><small>'+esc(m.sender_name)+' · '+esc(new Date(m.created_at).toLocaleString('es-AR'))+'</small><div>'+esc(m.body)+'</div></article>').join('')||'<p>Todavía no hay mensajes.</p>';
     if(msgs.innerHTML!==markup){msgs.innerHTML=markup;msgs.scrollTop=send||bottom?msgs.scrollHeight:oldTop}
     if(send){input.value='';pending=null}
     status.textContent=send?'Enviado.':inst.name
    }catch(e){if(active()&&serial===id)status.textContent=e.message}
    finally{busy=false;f.inert=false;f.querySelector('[type=submit]').disabled=false;if(serial===id)top.disabled=false}
   }
   f.onsubmit=e=>{e.preventDefault();load(true)};refresh.onclick=()=>load();
   const tick=()=>{if(!active()||serial!==id)return;if(!document.hidden)load(false,true);setTimeout(tick,15000)};
   load();setTimeout(tick,15000)
  }
  top.disabled=true;
  workspace('members').then(r=>{if(!active())return;members=r.members;top.disabled=false;if(chat)thread();else list()}).catch(e=>{status.textContent=e.message})
 }
