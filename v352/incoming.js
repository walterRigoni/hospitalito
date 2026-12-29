 // Ringtone is independent of optional button sounds. Unlock only on user action.
 let audio;
 function unlock(){
  try{
   const AC=window.AudioContext||window.webkitAudioContext;
   if(!AC)return;
   if(!audio||audio.state==='closed')audio=new AC();
   if(audio.state!=='running')audio.resume().catch(()=>{});
  }catch{}
 }
 const available=()=>!window.hc280Locked&&!Q('#setupLock344,#recover344,#hc232CallWindow.show')&&!window.joining352;
 for(const event of ['pointerup','keydown','click'])document.addEventListener(event,e=>{
  if(e.isTrusted&&audio?.state!=='running')unlock()
 },true);
 function silence(c){
  clearInterval(c.repeat);clearTimeout(c.stopAt);
  c.tone?.disconnect();c.tone=null;
  if(c.buzz)try{navigator.vibrate?.(0)}catch{}
  c.buzz=false;
  if(c.title&&document.title===c.alertTitle)document.title=c.title;
  c.title=null;
 }
 function incoming(c,accept){
  const box=c.box,pick=box.querySelector('[data-pick]'),end=box.querySelector('[data-end]');
  box.classList.add('ring352');box.setAttribute('role','alertdialog');box.setAttribute('aria-modal','true');
  box.setAttribute('aria-label',c.group?'Invitación a sala institucional':'Llamada entrante');
  const name=box.querySelector('strong'),kind=box.querySelector('[role=status]');
  const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
  const badge=node('span',String(c.peer.name||'H').trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase());
  badge.className='badge352';badge.setAttribute('aria-hidden','true');
  const site=node('small',window.seed342Account?c.site:session?.institutionName||c.site);
  name.before(badge,kind);name.after(site);
  if(c.group){
   kind.textContent='Videollamada grupal';
   site.after(node('p','Sala abierta a los miembros de esta institución'));
  }
  box.querySelector('[data-mini]').hidden=true;
  const mute=node('button','Silenciar timbre');mute.type='button';mute.className='mute352';
  box.querySelector('.caller345').append(mute);
  mute.onclick=()=>{if(audio?.state!=='running'){unlock();return}silence(c);mute.hidden=true};
  const stop=()=>{
   silence(c);c.ring=false;box.classList.remove('ring352');
   box.setAttribute('role','dialog');box.removeAttribute('aria-modal');
   mute.remove();site.remove();badge.remove();name.after(kind);
   box.querySelector('[data-mini]').hidden=false;
  };
  pick.textContent='Aceptar';pick.onclick=()=>{
   if(!c.active()||!available())return close(c,false);
   stop();pick.hidden=true;end.textContent='Colgar';c.info('Conectando…');accept()
  };
  end.onclick=()=>close(c);
  c.title=document.title;c.alertTitle='☎ Llamada entrante · Hospitalito';document.title=c.alertTitle;
  function sound(){
   if(!c.active()||!available())return close(c,false);
   try{if(navigator.vibrate)c.buzz=navigator.vibrate([320,120,320])}catch{}
   if(audio?.state!=='running'){mute.textContent='Activar timbre';return}
   mute.textContent='Silenciar timbre';
   try{
    if(!c.tone){c.tone=audio.createGain();c.tone.connect(audio.destination)}
    for(const delay of [0,.46])for(const hz of [440,480]){
     const wave=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
     wave.frequency.value=hz;wave.connect(gain);gain.connect(c.tone);
     gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.095,t+.025);
     gain.gain.setValueAtTime(.095,t+.29);gain.gain.linearRampToValueAtTime(0,t+.34);
     wave.onended=()=>{wave.disconnect();gain.disconnect()};wave.start(t);wave.stop(t+.35)
    }
   }catch{}
  }
  sound();c.repeat=setInterval(sound,2300);
  c.stopAt=setTimeout(()=>close(c,false),45000);
  box.tabIndex=-1;box.focus({preventScroll:true});
  box.onkeydown=e=>{
   if(!c.ring||e.key!=='Tab')return;
   const controls=[mute,pick,end].filter(x=>!x.hidden);
   const i=controls.indexOf(document.activeElement);
   e.preventDefault();controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus()
  }
 }
 const seen=new Map();
 window.roomRing352=(invite,join,decline)=>{
  const ctx=context();
  if(current?.group&&(!invite||current.id!==invite.id||!current.active()))close(current,false);
  if(!invite||!ctx||!available()||current||ctx.site!==invite.institution_id)return;
  const key=JSON.stringify([ctx.site,ctx.actor,invite.id,invite.at]);
  for(const [k,until] of seen)if(until<Date.now())seen.delete(k);
  if(seen.has(key))return;
  seen.set(key,Date.now()+90000);
  const c=view(ctx,{name:invite.name},true,invite.id,true);
  c.group=true;c.decline=decline;
  incoming(c,()=>{close(c,false);if(ctx.live())join()})
 };
 window.phoneBusy352=()=>!!current;
 async function check(){
  if(current&&!current.active())close(current,false);
  if(current&&(!current.ring||current.group))return;
  if(checking||Date.now()<next||!available()||!navigator.onLine)return;
  const ctx=context();if(!ctx)return;
  const pending=current;
  checking=true;next=Date.now()+(pending?1600:document.hidden?9500:4000);
  try{
   const a=await ctx.request('ring');
   if(!ctx.live()||!available()||pending!==current)return;
   if(pending){
    if(pending.ring&&a.id!==pending.id)close(pending,false);
   }else if(a.id){
    const c=view(ctx,{name:a.name},a.video,a.id,true);
    incoming(c,()=>connect(c,true));next=0;
   }
  }catch{next=Date.now()+(current?2500:10000)}
  finally{checking=false}
 }
 window.phone345End=()=>{close(current);window.stopRoom352?.()};
 window.addEventListener('pagehide',window.phone345End);
 function wake(){if(!document.hidden){next=0;check()}}
 document.addEventListener('visibilitychange',wake);
 window.addEventListener('online',wake);
 window.phone345Check=check
