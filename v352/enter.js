async function enterCall(callId){
 const live=roomIdentity352();
 if(!live||!live()||!callId||window.phoneBusy352?.()||window.joining352||callCtx.call)return;
 const ctx=callCtx;ctx.live=live;window.joining352=true;
 try{
  await loadRtcConfig();if(!live()||ctx!==callCtx)return;
  await getLocalMedia(ctx);if(!live()||ctx!==callCtx)return;
  const j=await callReq('joinCall',{callId});
  if(!live()||ctx!==callCtx)return;
  if(j.call?.id!==callId||j.call.institution_id!==inst())throw Error('Sala no disponible.');
  ctx.call=j.call;ctx.lastSignal=Number(j.signalCursor||0);
  const box=$('#hc232CallWindow');box.classList.add('show');box.classList.remove('minimized');box.setAttribute('aria-hidden','false');
  videoTile(actorKey(),ctx.localStream,true);renderCallState();
  await callPulse();if(ctx===callCtx&&live())ctx.signalTimer=setInterval(callPulse,850)
 }catch(e){
  if(live()&&ctx===callCtx)callReq('leaveCall',{callId}).catch(()=>{});
  if(ctx===callCtx)stopCallMedia(true);
  if(live())alert('No se pudo entrar a la llamada. '+e.message)
 }finally{
  if(ctx===callCtx){
   window.joining352=false;
   if(!live()||!ctx.call)stopCallMedia(true)
  }
 }
}
