function roomIdentity352(){
 if(!session||session.localSeed||window.seed342Account||window.hc280Locked||window.hc289ClientSession||
   ['superadmin','cliente'].includes(session.role)||!token()||!inst()||String(session.institutionId)!==inst())return null;
 const site=inst(),key=actorKey(),credential=token();
 return ()=>!!session&&!window.hc280Locked&&!window.hc289ClientSession&&!session.localSeed&&
   !window.seed342Account&&session.institutionId===site&&inst()===site&&actorKey()===key&&token()===credential
}
window.stopRoom352=()=>{if(callCtx.call&&callCtx.live?.())callReq('leaveCall',{callId:callCtx.call.id}).catch(()=>{});
 if(callCtx.call||window.joining352)stopCallMedia(true)};
async function refreshActiveCalls(render=false){
 const live=roomIdentity352();
 if(!live||!navigator.onLine||callCtx.call||window.joining352||calls335||(!render&&Date.now()<nextCalls335))return;
 calls335=true;
 try{
  const j=await callReq('activeCalls');if(!live())return;
  nextCalls335=Date.now()+(document.hidden?10500:3000);
  activeCalls=(j.calls||[]).filter(c=>c.institution_id===inst()&&c.status==='active');
  const badge=$('#hc232CallBadge');
  if(badge){badge.textContent=String(activeCalls.length);badge.style.display=activeCalls.length?'inline-flex':'none'}
  if(render||$('#hc232CallLobby.show'))renderCallLobby();
  const mine=actorKey();
  for(const room of activeCalls){
   const target=room.participants?.find(p=>p.participant_key===mine);
   const host=room.participants?.find(p=>p.participant_key===room.created_by_key&&p.joined_at&&!p.left_at&&!p.removed_at);
   if(!target||!host||host===target||target.joined_at||target.left_at||target.removed_at)continue;
   const at=target.invited_at||room.created_at,age=Date.now()-Date.parse(at);
   if(!Number.isFinite(age)||age>55000)continue;
   const invitation={id:room.id,institution_id:inst(),at,name:host.display_name||room.created_by_name||'Miembro'};
   window.roomRing352?.(invitation,()=>{
    if(!live())return;
    window.hcSettingsClose?.();$('#hc232CallLobby').classList.remove('show');enterCall(room.id)
   },()=>{if(live())callReq('leaveCall',{callId:room.id}).catch(()=>toast('No se pudo confirmar el rechazo.'))});
   return
  }
  window.roomRing352?.(null)
 }catch(e){nextCalls335=Date.now()+9000;if(render)toast('No se pudieron consultar las videollamadas.')}
 finally{calls335=false}
}
