"""Hospitalito v352. Build from the verified v351 document."""
from hashlib import sha1
from pathlib import Path
raw=Path('Hospitalito_v351.html').read_bytes()
assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='a3389b1a3bd8ddfd092d6fc18267ccea26bac231'
html=raw.decode()
def part(file):
    return Path('v352',file).read_text()
def change(a,b):
    global html
    assert html.count(a)==1,a
    html=html.replace(a,b)
def section(a,b,s):
    change(html[html.index(a):html.index(b,html.index(a))],s)
for text in ['Hospitalito v351 ·','const CURRENT_VERSION = 351;', "window.HC_DEMO_VERSION='v351'","Historia Clínica Digital · v351'"]:
    change(text,text.replace('351','352'))
# Keep the account menu and settings navigation. Remove only the two shortcuts.
section('<button type="button" data-settings>', '</div>', '')
change('<button type="button" data-settings>Configuración</button>','')
for query in ['$', 'q']:
    change((" " if query=="$" else "")+query+"('[data-settings]',root).onclick=()=>window.hcSettingsOpen('personalization',root);",'')
start='// Independent calls use an invitation'
change('</style>\n<script>\n'+start,part('layout.css')+'</style>\n<script>\n'+start)
section(' async function check(){\n  if(current){if(!current.active())close(current);return}',"\n})();",part('share.js')+part('incoming.js'))
change('current=null;clearTimeout(c.timer);','current=null;silence(c);c.share?.getTracks().forEach(t=>t.stop());clearTimeout(c.timer);')
change('if(notify&&c.invited)c.request','if(notify&&c.group)c.decline();\n  else if(notify&&c.invited)c.request')
change('<button data-mini>Minimizar','<button data-share hidden>Compartir Hospitalito</button><button data-mini>Minimizar')
change("  q('[data-pick]').onclick=e=>{e.currentTarget.hidden=true;q('[data-end]').textContent='Colgar';c.info('Conectando…');connect(c)};","")
change(" async function connect(c){\n  const {box,request,id,ring}=c;"," async function connect(c,ring=false){\n  const {box,request,id}=c;")
change('clearTimeout(c.timeout);const start=Date.now();clearInterval(c.clock);','clearTimeout(c.timeout);shareControl(c);const start=Date.now();clearInterval(c.clock);')
change("if(!ctx||current||Q('#hc232CallWindow.show'))","if(!ctx||current||!available())")
change("if(!a)return null;\n  const seed=a===window.seed342Account","if(!a||window.hc289ClientSession||a.role==='cliente')return null;\n  const seed=a===window.seed342Account")
change("c.active=()=>current===c&&ctx.live()&&!Q('#setupLock344');","c.active=()=>current===c&&ctx.live()&&!window.hc289ClientSession&&!Q('#setupLock344');")
change("if(!c.active()){request('hangup',{id}).catch(()=>{});return close(c)}","if(!c.active()){if(!res.busy)request('hangup',{id}).catch(()=>{});return close(c,false)}")
change("if(state.ended){close(c,false);toast('Llamada finalizada.');return}","if(state.ended){close(c,false);toast(pc.remoteDescription?'Llamada finalizada.':'Llamada rechazada o sin respuesta.');return}")
# Meetings remain institutional. Only invitees ring.
section('async function refreshActiveCalls(render=false)', 'function renderCallLobby()',part('room.js'))
change("function renderCallLobby(){const grid=$('#hc232InviteGrid');if(grid){const me=actorKey();grid.innerHTML=collabDirectory.filter(x=>x.key!==me)", """function renderCallLobby(){const grid=$('#hc232InviteGrid');if(grid){const me=actorKey(),chosen=new Set([...grid.querySelectorAll('input:checked')].map(x=>x.value));grid.innerHTML=collabDirectory.filter(x=>x.key!==me&&x.key?.startsWith('user:')&&x.role!=='cliente')""")
change(";}const list=$('#hc232ActiveCalls');",";grid.querySelectorAll('input').forEach(x=>x.checked=chosen.has(x.value))}const list=$('#hc232ActiveCalls');")
change("await refreshCollabDirectory(false);await refreshActiveCalls(true);let note=", "await refreshCollabDirectory(false);renderCallLobby();await refreshActiveCalls(true);let note=")
change("async function createCall(){const invitees=", """async function createCall(){
 const live=roomIdentity352(),button=$('#hc232CreateCall');
 if(!live||!live()||button.disabled||window.phoneBusy352?.()||callCtx.call)return;
 if(activeCalls.length)return toast('Ya hay una sala activa. Para entrar, usá Unirme.');
 button.disabled=true;const invitees=""")
change("callReq('createCall',{title,invitees});$('#hc232CallLobby')?.classList.remove('show');await enterCall(j.call.id);}catch(e){alert(e.message||e)}}", """callReq('createCall',{title,invitees});if(!live())return;
 $('#hc232CallLobby')?.classList.remove('show');
 if(j.reused){await callReq('leaveCall',{callId:j.call.id});return toast('Otra sala ya está en curso. Revisá las llamadas activas.')}
 await enterCall(j.call.id);}catch(e){alert(e.message||e)}finally{button.disabled=false}}""")
change("async function getLocalMedia(){if(callCtx.localStream)", "async function getLocalMedia(ctx){if(callCtx.localStream)")
change("callCtx.localStream=stream;callCtx.cam=", "if(ctx!==callCtx||!ctx.live()){stream.getTracks().forEach(t=>t.stop());return}callCtx.localStream=stream;callCtx.cam=")
section('async function enterCall(callId){','async function updateMedia(){',part('enter.js'))
change('function stopCallMedia(stopTracks=true){clearInterval',"""function stopCallMedia(stopTracks=true){window.joining352=false;$('#hc232CallWindow').setAttribute('aria-hidden','true');clearInterval""")
change("if(!callCtx.call||callCtx.pulseBusy)return;", "if(!callCtx.call||callCtx.pulseBusy)return;\n  const ctx=callCtx;if(!ctx.live())return stopCallMedia(true);")
change("callCtx.call=j.call;callCtx.lastSignal=Number(j.lastId||callCtx.lastSignal);", """if(ctx!==callCtx)return;
    if(!ctx.live()||j.call?.id!==ctx.call.id||j.call?.institution_id!==inst())return stopCallMedia(true);
    ctx.errors=0;callCtx.call=j.call;callCtx.lastSignal=Number(j.lastId||callCtx.lastSignal);""")
change("else console.warn('call pulse',e);\n  }finally{callCtx.pulseBusy=false;}", """else if(ctx===callCtx&&(ctx.errors=(ctx.errors||0)+1)>=4){stopCallMedia(true);toast('Se perdió la conexión con la sala.')}
  }finally{ctx.pulseBusy=false;}""")
change("if(/finaliz|no encontrada|retir[oó]/i.test(msg)){stopCallMedia(true);","if(ctx!==callCtx)return;\n    if(/finaliz|no encontrada|retir[oó]|sesión vencida|sin acceso/i.test(msg)){stopCallMedia(true);")
change("if(!session||session.role==='superadmin'||document.hidden)return;refreshActiveCalls(false);","if(!session||session.role==='superadmin')return;refreshActiveCalls(false);if(document.hidden)return;")
change("const tracks=[...(callCtx.localStream?.getTracks?.()||[])];","const tracks=callCtx.sharing?[...callCtx.localStream.getAudioTracks(),...callCtx.screenStream.getVideoTracks()]:[...(callCtx.localStream?.getTracks?.()||[])];")
change("let st=null;try{st=await navigator.mediaDevices.getDisplayMedia", "const ctx=callCtx;let st=null;try{st=await navigator.mediaDevices.getDisplayMedia")
change("callCtx.screenStream=st;callCtx.sharing=true;", "if(ctx!==callCtx||!ctx.live()){st.getTracks().forEach(t=>t.stop());return}callCtx.screenStream=st;callCtx.sharing=true;")
change("if(share)share.textContent=callCtx.sharing?", "if(share)share.hidden=!navigator.mediaDevices?.getDisplayMedia;if(share)share.textContent=callCtx.sharing?")
change("icon('plus','Agregar contacto')", "(site?icon('people','Videollamada grupal'):'')+icon('plus','Agregar contacto')")
change("  form.onsubmit=e=>{e.preventDefault();sync(true)};", """  const groupButton=q('.tools345 [data-do=people]');
  if(groupButton)groupButton.onclick=()=>{if(isLive())window.meeting345()};
  form.onsubmit=e=>{e.preventDefault();sync(true)};""")
change("Puede entrar cualquier integrante de la institución. Para una llamada privada, abrí el chat de la persona.","Solo sonará el timbre de los miembros que elijas. La sala es abierta a la institución. Para una llamada privada, usá la cámara del chat individual.")
change("joined?'En la llamada':'Invitado'", "joined?'En la llamada':p.left_at?(p.joined_at?'Salió':'Rechazó la llamada'):'Invitado'")
change("let collabDirectory=[],seedConv", "let directoryOwner352='',collabDirectory=[],seedConv")
change("collabBusy=true;try{const j=await collabReq('directory'),next=", """collabBusy=true;const scope=JSON.stringify([inst(),actorKey()]);try{const j=await collabReq('directory');
 if(!session||scope!==JSON.stringify([inst(),actorKey()]))return;
 directoryOwner352=scope;const next=""")
change("collabDirectory=next;if(changed||force)", "collabDirectory=next;if($('#hc232CallLobby.show')&&changed)renderCallLobby();if(changed||force)")
change("if(document.getElementById('phone345'))return;$('#hc232CallLobby').classList.add('show');", """if(document.getElementById('phone345')||!roomIdentity352())return;
 if(directoryOwner352!==JSON.stringify([inst(),actorKey()])){collabDirectory=[];activeCalls=[]}
 $('#hc232InviteGrid').replaceChildren();$('#hc232ActiveCalls').replaceChildren();
 $('#hc232CallLobby').classList.add('show');""")
change("const id=callCtx.call.id;try{await callReq(endAll?'endCall':'leaveCall',{callId:id});}catch(e){console.warn('leave',e)}stopCallMedia(true);await refreshActiveCalls(false)", """const id=callCtx.call.id;
 const release=callReq(endAll?'endCall':'leaveCall',{callId:id});stopCallMedia(true);
 try{await release;activeCalls=[]}catch{toast('Saliste de la llamada. No se pudo confirmar el cierre de la sala.')}
 nextCalls335=0;await refreshActiveCalls(false)""")
for path in ('index.html','Hospitalito_v352.html'):
    Path(path).write_text(html)
Path('version.json').write_text('{"version":352}\n')
worker=Path('service-worker.js')
worker.write_text(worker.read_text().replace('v351','v352'))
