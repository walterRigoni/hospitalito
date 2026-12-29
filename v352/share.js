 function shareControl(c){
  const button=c.box.querySelector('[data-share]');
  if(!c.video||!navigator.mediaDevices?.getDisplayMedia)return;
  button.hidden=false;
  const cam=c.box.querySelector('[data-cam]');
  const sender=c.pc.getSenders().find(x=>x.track?.kind==='video');
  if(!sender){button.hidden=true;return}
  async function restore(){
   const stream=c.share;if(!stream)return;
   c.share=null;stream.getTracks().forEach(t=>t.stop());
   button.textContent='Compartir Hospitalito';cam.hidden=false;c.local.srcObject=c.stream;
   c.local.style.transform='';
   if(c.active())try{await sender.replaceTrack(c.stream.getVideoTracks()[0])}catch{close(c)}
  }
  button.onclick=async()=>{
   if(!c.active())return;
   if(c.share)return restore();
   button.disabled=true;
   try{
    const stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:false,preferCurrentTab:true,selfBrowserSurface:'include'});
    if(!c.active()){stream.getTracks().forEach(t=>t.stop());return}
    c.share=stream;const track=stream.getVideoTracks()[0];
    await sender.replaceTrack(track);
    if(!c.active()||track.readyState==='ended')return restore();
    track.onended=restore;cam.hidden=true;c.local.srcObject=stream;c.local.style.transform='none';
    button.textContent='Dejar de compartir'
   }catch(e){await restore();if(e.name!=='NotAllowedError')toast('No se pudo compartir la pantalla.')}
   finally{button.disabled=false}
  }
 }
