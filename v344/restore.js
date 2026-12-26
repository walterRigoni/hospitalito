function lockSetup344({visit,ticket,device}){
 return new Promise(resolve=>{
   const dialog=document.createElement('dialog');dialog.id='setupLock344';dialog.className='panel344';
   dialog.innerHTML='<form><h2>ADMIN</h2><p>Sesión bloqueada por inactividad. Confirmá tu contraseña para continuar.</p><input type="password" required autocomplete="current-password" aria-label="Contraseña de ADMIN"><p role="status"></p><button class="btn primary">Continuar</button> <button type="button" class="btn">Salir</button></form>';
   document.body.append(dialog);dialog.oncancel=e=>e.preventDefault();dialog.showModal();
   const f=dialog.firstChild,field=f.querySelector('input');
   const exit=()=>{
     dialog.remove();resolve(false);
     if(window.seed342Account)window.seed342Account.leave();
     else{localStorage.removeItem(seedKey344);setupCall341('end',{visit}).catch(()=>{});location.reload()}
   };
   f.lastChild.onclick=exit;
   f.onsubmit=async e=>{
     e.preventDefault();const password=field.value;field.value='';f.inert=true;
     try{
       await setupCall341('resume',{visit,ticket,device,password,unlock:true});
       dialog.remove();resolve(true)
     }catch(err){
       if(err.status===401)return exit();
       f.querySelector('[role=status]').textContent=err.status===403?'Contraseña incorrecta.':err.message
     }finally{f.inert=false;field.focus()}
   }
 })
}
(()=>{
 const seed=loadJSON(seedKey344,null),client=loadJSON('hc289.client',null),initial=loadJSON(LS.session,null);
 const user=client?.user||initial||loadJSON(LS.globalAuthUser,null);
 const token=client?.token||hcGlobalAuthToken();
 const kind=client?'portal':!initial?'chooser':initial.role==='superadmin'?'platform':'institution';
 let active=false;
 function clearLocal(){
   for(const k of [LS.session,LS.globalAuthToken,LS.globalAuthUser,LS.globalAuthInstitutions,LS.globalAuthCurrentInstitution,LS.seedAdminToken,'hc289.client',seedKey344])localStorage.removeItem(k);
 }
 function changed(){
   if(window.seed342Account)return false;
   const current=window.hc289ClientSession?.token||session?.globalToken||hcGlobalPendingAuth?.token;
   return !!current&&current!==(loadJSON('hc289.client',null)?.token||hcGlobalAuthToken())
 }
 window.addEventListener('storage',e=>{
   if([null,LS.globalAuthToken,'hc289.client'].includes(e.key)&&changed())location.reload()
 });
 window.addEventListener('pageshow',e=>{
   if(e.persisted&&(changed()||window.seed342Account&&!localStorage.getItem(seedKey344)))location.reload()
 });
 if(!window.restore344Pending)return;
 const box=document.createElement('dialog');box.id='recover344';box.oncancel=e=>e.preventDefault();
 box.innerHTML='<strong>Hospitalito</strong><p role="status"></p><div hidden><button type="button" class="btn primary">Reintentar</button> <button class="btn" type="button">Salir</button></div>';
 document.body.append(box);box.showModal();
 const actions=box.lastChild,msg=box.querySelector('p');
 function done(){
   box.remove();window.restore344Pending=false;
   document.documentElement.classList.remove('checking344');
 }
 actions.lastChild.onclick=()=>{
   if(seed)setupCall341('end',{visit:seed.visit}).catch(()=>{});
   else window.HC337?.leave(token);
   clearLocal();location.reload()
 };
 async function resume(){
   if(active||!box.isConnected)return;
   active=true;actions.hidden=true;msg.textContent='Retomando tu sesión…';
   try{
     if(seed?.ticket&&!token){
       if(!phone341()&&Date.now()-seed.at>=900000){
         if(!await lockSetup344({...seed,device:localStorage.getItem('hc.setup341.device')}))return;
         seed.unlocked=true
       }
       await admin341('',seed)
     }else if(token&&user?.username){
       await setupCall341('continueAccount',{token,username:user.username,kind,role:user.role,site:initial?.institutionId||''});
       if(token!==(loadJSON('hc289.client',null)?.token||hcGlobalAuthToken()))return location.reload();
       if(client)window.hc289EnterClient(client).catch(()=>window.hc289Toast?.("No pudimos actualizar el portal."));
       else if(kind==='chooser'){
         hcGlobalPendingAuth={token,user,institutions:hcGlobalStoredInstitutions()};
         hcInstitutionChooserOpen(hcGlobalPendingAuth.institutions,{required:true})
       }else if(kind==='platform')window.hc231EnterPlatform({token,user:{...user,isGlobalAdmin:true},institutions:hcGlobalStoredInstitutions()});
       else window.hc280Access?.checkIdle()
     }
     done()
   }catch(e){
     if(e.status===401){
       if(token&&(loadJSON('hc289.client',null)?.token||hcGlobalAuthToken())!==token)return location.reload();
       clearLocal();location.reload();return
     }
     msg.textContent='No pudimos confirmar la sesión. Revisá la conexión y reintentá.';actions.hidden=false
   }finally{active=false}
 }
 actions.firstChild.onclick=resume;
 window.addEventListener('online',resume);
 resume()
})();
