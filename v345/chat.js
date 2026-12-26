(()=>{
 const E=x=>escHTML(String(x??'')),flat=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const icons={
  people:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 4a3.5 3.5 0 0 1 0 7 M18 14q4 1 4 6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  video:'M4 6h10q2 0 2 2v8q0 2-2 2H4q-2 0-2-2V8q0-2 2-2 M16 10l6-4v12l-6-4',
  call:'M6 3H4Q2 3 3 8Q6 19 17 21q4 1 4-2v-3l-5-2-2 2a14 14 0 0 1-6-6l2-2-2-5Z',
  smile:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0 M8 14q4 5 8 0 M9 9h.1M15 9h.1',
  send:'M3 3l18 9-18 9 3-9z M6 12h15',back:'M20 12H4m7-7-7 7 7 7',reply:'M10 5l-7 6 7 6v-4q7-1 11 5-1-10-11-10z',
  copy:'M9 9h12v12H9z M5 15H3V3h12v2',close:'M6 6l12 12M6 18 18 6',plus:'M5 12h14 M12 5v14',
  image:'M3 3h18v18H3z M4 18l7-7 5 5 2-2 3 3 M15 7h1v1h-1z',refresh:'M21 5v6h-6 M20 10A8 8 0 1 0 19 17',
  chat:'M5 17a9 8 0 1 1 4 2L3 21z M8 10h8M8 14h5'
 };
 const svg=k=>`<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
 const icon=(k,label,attr='')=>`<button type="button" class="ic345" data-do="${k}" aria-label="${E(label)}" title="${E(label)}" ${attr}>${svg(k)}</button>`;
 const avatar=m=>{
  const name=m?.name||m?.username||'',text=name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  return `<span class="av345" data-tone="${name.length%5}">${!m?svg('people'):/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(m.photo)?'<img src="'+m.photo+'" alt="">':E(text)}</span>`
 };
 let requested;
 window.openChat345=(peer='')=>{requested=peer;try{window.hcSettingsOpen('members')}finally{requested=undefined}};
 window.chat345=(box,opts)=>{
  const seed=opts.seed,site=seed?seed.site():session?.institutionId,who=seed?'admin':opts.viewer||session?.username,token=seed?'':token343();
  const scoped=()=>seed?seed===window.seed342Account&&seed.linked()&&site===seed.site():(session?.username||loadJSON(LS.globalAuthUser,{})?.username)===who&&token===token343()&&session?.institutionId===site;
  const title=opts.siteName||session?.institutionName||'Institución';
  const auth=(op,p={})=>window.hc230AuthRequest(op,{token,institutionId:site,...p});
  const role=m=>m?.username==='admin'?'Administración':m?.role?opts.role(m.role)||m.role:'Contacto';
  const entry=opts.chat?'':opts.peer??requested;
  const root=document.createElement('div');root.className='talk345 comm344';root.dataset.verbatim='';
  root.innerHTML=`<aside class="people345">
   <div class="tools345"><b>Conversaciones</b>${seed?'':icon('plus','Agregar contacto')}</div>
   <label class="find345">${svg('search')}<input type="search" placeholder="Buscar por nombre o rol" aria-label="Buscar miembro"></label>
   <div class="add345" hidden><input type="text" placeholder="Usuario" aria-label="Usuario"><button>Agregar</button></div>
   <button type="button" class="person345 general345">${avatar(null)}<span><b>Chat general</b><small>${E(title)}</small></span></button>
   <div class="tools345"><small>MIEMBROS <span></span></small>${seed?'':'<button id="hc289Professionals" type="button">Profesionales</button>'}</div>
   <div class="list345"><p>Cargando miembros…</p></div></aside>
   <section class="thread345"><div class="bar345"></div><div hidden class="search345"><input type="search" placeholder="Buscar en esta conversación" aria-label="Buscar en esta conversación">${icon('close','Cerrar búsqueda')}</div>
   <div class="messages344" role="log" aria-live="polite"></div>
   <div class="composer345"><div class="status345" role="status"></div><div hidden class="emoji345"></div><div class="reply345" hidden></div>
   <form>${icon('smile','Emojis')}${icon('image','Adjuntar imagen')}<input hidden type="file" accept="image/jpeg,image/png,image/webp"><textarea rows="1" maxlength="8000" data-hc320-plain placeholder="Escribí un mensaje" aria-label="Mensaje"></textarea><button class="ic345 send345" type="submit" aria-label="Enviar mensaje" title="Enviar mensaje">${svg('send')}</button></form></div></section>`;
  box.replaceChildren(root);
  const q=s=>root.querySelector(s),isLive=()=>root.isConnected&&root.closest('#hcSettingsModal.show')&&scoped()&&!window.hc280Locked;
  const head=q('.bar345'),log=q('[role=log]'),list=q('.list345'),status=q('.status345'),form=q('form'),input=q('textarea'),picker=q('.emoji345'),file=q('[type=file]'),find=q('.search345'),preview=q('.reply345'),send=q('[type=submit]');
  let members=[],peer,selected=null,rows=[],revision=0,timer,fetching=false,serial=0,reply='',pending,busy=false,previous='',first=true;
  const drafts=new Map(),narrow=()=>root.clientWidth<680;
  function paintList(){
   const f=flat(q('.find345 input').value).trim();
   q('.tools345 small span').textContent=members.length;
   list.innerHTML=members.map((m,i)=>!flat([m.name,m.username,role(m)].join(' ')).includes(f)?'':`<button type="button" data-peer="${i}" class="person345" aria-pressed="${selected===m.username}">${avatar(m)}<span><b>${E(m.name||m.username)}</b><small>${E(role(m))}</small></span>${svg('chat')}</button>`).join('')||'<p>Sin coincidencias</p>';
   q('.general345').setAttribute('aria-pressed',String(selected===''))
  }
  async function loadPeople(){
   const r=seed?await opts.workspace('members'):await auth('listContacts');
   if(!isLive())return;
   members=(seed?r.members:r.contacts||[]).filter(m=>m.username!==who&&m.username!=='admin');
   if(!seed&&site)members.unshift({username:'admin',name:'ADMIN',contactScope:'institución'});
   paintList();
  }
  q('.find345 input').oninput=paintList;
  if(!site)q('.general345').hidden=true;
  q('.general345').onclick=()=>choose(null);
  list.onclick=e=>{const b=e.target.closest('[data-peer]');if(b)choose(members[+b.dataset.peer])};
  if(!seed){
   const add=q('.add345');
   q('#hc289Professionals').onclick=()=>document.getElementById('btnProfessionals')?.click();
   q('[data-do=plus]').onclick=()=>{add.hidden=!add.hidden;if(!add.hidden)add.firstChild.focus()};
   add.lastChild.onclick=async()=>{if(!add.firstChild.value.trim())return;add.lastChild.disabled=true;
    try{await auth('addContact',{username:add.firstChild.value.trim()});await loadPeople();add.hidden=true}
    catch(e){window.hc289Toast?.(e.message)}finally{add.lastChild.disabled=false}}
  }
  function size(){input.style.height='auto';input.style.height=Math.min(110,input.scrollHeight)+'px'}
  function attach(){
   preview.hidden=!reply&&!file.files.length;preview.innerHTML=E(file.files[0]?.name||reply)+icon('close','Quitar selección');
   preview.querySelector('button').onclick=()=>{reply='';file.value='';attach()}
  }
  function stamp(t){return Number.isFinite(+t)?t.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}):''}
  function draw(force=false){
   const filter=flat(find.firstChild.value),down=first||force||log.scrollTop+log.clientHeight>=log.scrollHeight-45;
   let day='',out='';
   rows.forEach((m,i)=>{
    const body=String(m.body||m.text||''),mine=m.mine??((m.sender||m.sender_username||m.from)===who),name=m.sender_name||m.sender||peer?.name||'';
    if(!flat(body).includes(filter))return;
    const dt=new Date(m.created_at||m.ts),label=stamp(dt)?dt.toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'}):'';
    if(day!==label){day=label;out+='<div class="date345">'+E(day)+'</div>'}
    const url=m.attachment?.dataUrl;
    out+=`<div class="line345 ${mine?'mine345':''}"><article class="${mine?'own344':''}" data-row="${i}">${!peer&&!mine?'<b>'+E(name)+'</b>':''}${/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(url)?'<img alt="Imagen adjunta" src="'+url+'">':''}<div>${E(body)}</div><footer>${icon('reply','Responder')}${icon('copy','Copiar mensaje')}<time>${stamp(dt)}${mine?'<span title="Confirmado por el servidor"> ✓</span>':''}</time></footer></article></div>`
   });
   const next=out||`<div class="empty345">${svg('chat')}<b>${filter?'Sin resultados':peer?'Iniciá la conversación':'Chat general'}</b><span>${filter?'Probá con otro término.':peer?'Los mensajes de este chat son privados.':'Los mensajes llegan a los miembros de la institución.'}</span></div>`;
   if(next!==previous){previous=next;log.innerHTML=next;if(down)log.scrollTop=log.scrollHeight}
   first=false
  }
  log.onclick=async e=>{
   const b=e.target.closest('[data-do]');if(!b)return;
   const r=rows[+b.closest('[data-row]').dataset.row];const txt=String(r?.body||r?.text||'Imagen');
   if(b.dataset.do==='copy'){try{await navigator.clipboard.writeText(txt);window.hc289Toast?.('Mensaje copiado')}catch{status.textContent='Seleccioná el texto para copiarlo.'}}
   else{reply=txt.replace(/\s+/g,' ').slice(0,110);attach();input.focus()}
  };
  async function sync(post=false){
   const rev=revision,other=selected;
   if(!isLive()||other===null||busy||(!post&&fetching))return;
   let body=input.value.trim(),attachment=file.files[0];
   if(post&&!body&&!attachment)return;
   if(reply)body='› '+reply+'\n'+body;
   if(post&&body.length>8000){status.textContent='El mensaje supera los 8000 caracteres.';return}
   const order=++serial;fetching=true;
   const valid=()=>isLive()&&rev===revision&&order===serial;
   if(post){busy=true;form.inert=true;status.textContent='Enviando…'}
   try{
    let result;
    if(seed){
     if(post&&pending?.body!==body)pending={body,id:crypto.randomUUID()};
     result=await opts.workspace(post?'send':'messages',{peer:other,...(post?pending:{})})
    }else{
     if(post){
      if(!other)await window.collab345('sendGlobal',{body});
      else if(other==='admin')await window.collab345('sendDirect',{peerKey:'seed:'+site,body});
      else{
       if(attachment&&(attachment.size>120*1024||!/^image\/(png|jpeg|webp)$/.test(attachment.type)))throw Error('Elegí una imagen PNG, JPG o WebP de hasta 120 KB.');
       await window.hc231SendDirectMessage(other,body,attachment)
      }
      if(!valid())return;
      input.value='';reply='';file.value='';attach();size();status.textContent='Mensaje enviado. Actualizando…'
     }
     if(!other&&!site)result={messages:[]};else if(!other||other==='admin')result=await setupCall341('phone',{task:'feed',token,site,peer:other});
     else result=await auth('getMessages',{withUsername:other})
    }
    if(!valid())return;
    if(post){input.value='';reply='';file.value='';attach();size();pending=null}
    rows=result.messages||[];draw(post);status.textContent=''
   }catch(e){if(valid())status.textContent=e.message||'No se pudo actualizar el chat.'}
   finally{if(rev===revision&&order===serial){fetching=false;busy=false;form.inert=false}}
  }
  function choose(m,open=true){
   if(busy||!isLive())return;
   if(selected!==null)drafts.set(selected,input.value);
   clearTimeout(timer);const rev=++revision;
   form.hidden=false;peer=m;selected=m?.username||'';fetching=false;reply='';file.value='';picker.hidden=find.hidden=true;find.firstChild.value='';pending=null;previous='';first=true;
   root.classList.toggle('opened345',open);
   const calls=m&&(seed||m.contactScope==='institución')&&site;
   head.innerHTML=icon('back','Volver a miembros')+avatar(m)+`<button class="name345" type="button"><b>${E(m?.name||m?.username||'Chat general')}</b><small>${E(m?role(m):title)}</small></button>${calls?icon('video','Videollamada')+icon('call','Llamada de voz'):!m&&site?icon('video',seed?'Elegir a quién llamar':'Sala de la institución'):''}${icon('search','Buscar mensajes')}${icon('refresh','Actualizar mensajes')}`;
   head.querySelector('.name345').onclick=()=>{
    if(!m)return;
    if(opts.profile&&m.username!=='admin')return opts.profile(m);
    const sub=head.querySelector('small');sub.textContent=sub.textContent===role(m)?'@'+m.username+' · '+title:role(m)
   };
   head.onclick=e=>{
    const a=e.target.closest('[data-do]')?.dataset.do;
    if(a==='back'&&!busy){root.classList.remove('opened345');if(narrow()){++revision;fetching=false;busy=false;form.inert=false;clearTimeout(timer)}else choose(null,false)}
    if(a==='search'){find.hidden=!find.hidden;if(!find.hidden)find.firstChild.focus();else{find.firstChild.value='';draw()}}
    if(a==='refresh')sync();
    if(a==='video'||a==='call'){if(!isLive())return;if(m)window.phone345(m,a==='video');
     else if(seed){
      root.classList.remove('opened345');q('.find345 input').focus();
      window.hc289Toast?.('Elegí un miembro y tocá la cámara para llamarlo en privado.')
     }else window.meeting345()}
   };
   input.value=drafts.get(selected)||'';size();attach();paintList();log.replaceChildren();status.textContent='Actualizando…';
   q('[data-do=image]').hidden=!!seed||!m||selected==='admin';send.title=seed&&!m?'Publicar comunicado':'Enviar mensaje';send.setAttribute('aria-label',send.title);
   const tick=async()=>{if(!isLive()||revision!==rev)return;if(!document.hidden)await sync();if(isLive()&&revision===rev)timer=setTimeout(tick,status.textContent?13000:5000)};
   tick()
  }
  picker.innerHTML=Array.from('🙂😊👍👏🙌✅🙏❤️💪👌👋😄😅😉🤝👀📌🕐').filter(x=>x!=='️').map(x=>`<button type="button">${x}</button>`).join('');
  picker.onclick=e=>{if(!e.target.closest('button'))return;input.setRangeText(e.target.textContent,input.selectionStart,input.selectionEnd,'end');size();input.focus();picker.hidden=true};
  q('[data-do=smile]').onclick=()=>picker.hidden=!picker.hidden;
  q('[data-do=image]').onclick=()=>file.click();file.onchange=attach;
  input.oninput=size;input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!phone341()){e.preventDefault();sync(true)}};
  form.onsubmit=e=>{e.preventDefault();sync(true)};
  find.firstChild.oninput=()=>draw();find.lastChild.onclick=()=>{find.hidden=true;find.firstChild.value='';draw()};
  loadPeople().then(()=>{
   if(!isLive())return;
   const m=members.find(x=>x.username===entry);
   if(entry&&!m){list.insertAdjacentHTML('afterbegin','<p>Contacto no disponible.</p>');return}
   if(!site&&!members.length){head.textContent='Agregá un contacto para comenzar.';form.hidden=true;return}
   if(entry!==undefined||!narrow())choose(m||(!site?members[0]:null)||null,entry!==undefined)
  }).catch(e=>{if(isLive())list.textContent=e.message})
 };
})();
