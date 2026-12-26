// Independent calls use an invitation to one identity, never an open meeting.
(()=>{
 const Q=s=>document.querySelector(s), esc=x=>escHTML(String(x||''));
 const owner=()=>window.seed342Account?.linked()?window.seed342Account:session&&!window.hc280Locked&&!session.localSeed&&session.role!=='superadmin'&&session.institutionId&&token343()?session:null;
 function context(){
  const a=owner();if(!a)return null;
  const seed=a===window.seed342Account,site=seed?a.site():a.institutionId,actor=seed?'admin':a.username,token=seed?'':token343();
  const live=()=>seed?owner()===a&&site===a.site():owner()?.username===actor&&token===token343()&&site===session?.institutionId;
  const request=(task,args={})=>seed?a.phone(task,args):setupCall341('phone',{token,site,task,...args});
  return {live,request,site,actor}
 }
 let current,checking=false,next=0;
 const toast=t=>window.hc289Toast?.(t);
 function close(c,notify=true){
  if(!c||c!==current)return;
  current=null;clearTimeout(c.timer);clearTimeout(c.timeout);clearInterval(c.clock);
  c.pc?.close();c.stream?.getTracks().forEach(t=>t.stop());
  c.box.remove();
  if(notify&&c.invited)c.request('hangup',{id:c.id}).catch(()=>{});
  next=Date.now()+2500
 }
 function view(ctx,peer,video,id,ring){
  const box=document.createElement('section');box.id='phone345';box.setAttribute('aria-label','Llamada privada');box.setAttribute('role','dialog');
  box.innerHTML=`<div class="screen345"><video playsinline autoplay></video><div class="caller345"><strong>${esc(peer.name)}</strong><span role="status">${ring?(video?'Videollamada entrante':'Llamada entrante'):'Preparando llamada…'}</span></div><video playsinline muted autoplay></video></div><div class="keys345"><button data-pick>Atender</button><button data-mic>Silenciar</button><button data-cam>Cámara</button><button data-mini>Minimizar</button><button data-end>${ring?'Rechazar':'Colgar'}</button></div>`;
  document.body.append(box);
  const q=s=>box.querySelector(s),[remote,local]=box.querySelectorAll('video');
  const c=current={...ctx,id,box,video,peer,local,remote,ring,invited:ring,info:t=>q('[role=status]').textContent=t};
  c.active=()=>current===c&&ctx.live()&&!Q('#setupLock344');
  q('[data-pick]').hidden=!ring;q('[data-cam]').hidden=q('[data-mic]').hidden=true;
  q('[data-end]').onclick=()=>close(c);
  q('[data-mini]').onclick=e=>e.currentTarget.textContent=box.classList.toggle('mini345')?'Ampliar':'Minimizar';
  q('[data-pick]').onclick=e=>{e.currentTarget.hidden=true;q('[data-end]').textContent='Colgar';c.info('Conectando…');connect(c)};
  for(const [key,kind,on,off] of [['mic','audio','Silenciar','Activar micrófono'],['cam','video','Apagar cámara','Activar cámara']]){
   const b=q('[data-'+key+']');b.onclick=()=>{const t=c.stream?.getTracks().find(t=>t.kind===kind);if(!t)return;t.enabled=!t.enabled;b.textContent=t.enabled?on:off;b.setAttribute('aria-pressed',String(!t.enabled))}
  }
  c.timeout=setTimeout(()=>{if(current===c){close(c);toast('La llamada finalizó sin conexión.')}},55000);
  return c
 }
 async function connect(c){
  const {box,request,id,ring}=c;
  try{
   const [config,inbound]=await Promise.all([request('config'),ring?request('offer',{id}):null]);
   if(!c.active())return close(c);
   if(ring&&!inbound?.sdp)throw Error('La llamada ya terminó.');
   if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw Error('Usá un navegador con cámara y micrófono en una conexión segura.');
   const stream=await navigator.mediaDevices.getUserMedia({video:c.video?{facingMode:'user'}:false,audio:{echoCancellation:true}});
   if(!c.active()){stream.getTracks().forEach(t=>t.stop());return close(c)}
   c.stream=stream;c.local.srcObject=stream;c.local.hidden=!c.video;
   box.querySelector('[data-mic]').hidden=false;box.querySelector('[data-cam]').hidden=!c.video;
   box.querySelector('[data-cam]').textContent='Apagar cámara';
   const pc=c.pc=new RTCPeerConnection(config.rtcConfig);
   stream.getTracks().forEach(t=>pc.addTrack(t,stream));
   pc.ontrack=ev=>{if(!c.active()||c.remote.srcObject===ev.streams[0])return;c.remote.srcObject=ev.streams[0];c.remote.play().catch(e=>{if(e.name!=='NotAllowedError')return;c.info('Tocá para escuchar');c.box.querySelector('.screen345').onclick=()=>c.remote.play()})};
   pc.onconnectionstatechange=()=>{
    if(!c.active())return;
    if(pc.connectionState==='failed'){close(c);toast('No se pudo conectar la llamada. Revisá la red.')}
    if(pc.connectionState==='disconnected')c.info('Reconectando…');
    if(pc.connectionState==='connected'){
     clearTimeout(c.timeout);const start=Date.now();clearInterval(c.clock);
     const tick=()=>{if(pc.connectionState==='connected')c.info('En llamada · '+new Date(Date.now()-start).toISOString().slice(11,19))};
     tick();c.clock=setInterval(tick,1000)
    }
   };
   if(ring)await pc.setRemoteDescription({type:'offer',sdp:inbound.sdp});
   await pc.setLocalDescription(ring?await pc.createAnswer():await pc.createOffer());
   if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
    const t=setTimeout(resolve,8000);pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);resolve()}}
   });
   if(!c.active())return close(c);
   const sdp=pc.localDescription.sdp;
   if(!sdp.includes('a=candidate:'))throw Error('No hay una ruta de conexión para la llamada. Revisá la red.');
   c.invited=true;
   const res=await request(ring?'answer':'dial',{id,sdp,peer:c.peer.username,video:c.video});
   if(!c.active()){request('hangup',{id}).catch(()=>{});return close(c)}
   if(res.busy){close(c,false);toast('Ya hay una llamada en curso.');return}
   if(res.ended||(!ring&&!res.id)||(ring&&!res.accepted))throw Error('La llamada ya no está disponible.');
   c.info(ring?'Conectando…':'Llamando…');
   let errors=0;
   async function pulse(){
    if(!c.active())return close(c);
    try{
     const state=await request('pulse',{id,waiting:!pc.remoteDescription});
     if(!c.active())return close(c);
     if(state.ended){close(c,false);toast('Llamada finalizada.');return}
     if(state.sdp&&!pc.remoteDescription){await pc.setRemoteDescription({type:'answer',sdp:state.sdp});c.info('Conectando…')}
     errors=0
    }catch(e){if(++errors>=3||e.status===403){close(c);toast('Se interrumpió la llamada.');return}}
    if(c.active())c.timer=setTimeout(pulse,pc.remoteDescription?3000:1300)
   }
   pulse()
  }catch(e){if(current===c){close(c);toast(e.name==='NotAllowedError'?'Revisá los permisos de cámara y micrófono.':e.message)}}
 }
 window.phone345=(peer,video)=>{
  const ctx=context();if(!ctx||current||Q('#hc232CallWindow.show'))return toast('No se puede iniciar otra llamada en este momento.');
  connect(view(ctx,peer,video,crypto.randomUUID(),false))
 };
 async function check(){
  if(current){if(!current.active())close(current);return}
  if(document.hidden||checking||Date.now()<next||Q('#setupLock344,#hc232CallWindow.show,#recover344')||!navigator.onLine)return;
  const ctx=context();if(!ctx)return;
  checking=true;next=Date.now()+(Q('.talk345')?7000:12000);
  try{
   const a=await ctx.request('ring');
   if(a.id&&ctx.live()&&!current&&!document.hidden&&!Q('#setupLock344'))view(ctx,{name:a.name},a.video,a.id,true)
  }catch{next=Date.now()+30000}finally{checking=false}
 }
 window.phone345End=()=>close(current);
 window.addEventListener('pagehide',window.phone345End);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 window.phone345Check=check
})();
