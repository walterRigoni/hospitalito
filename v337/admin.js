async function hc337Owner(username,password){
  if(!username||username.trim().toLowerCase()==='admin'||!password)throw Error("Usá tu usuario personal de administrador o la cuenta Hospitalito.");
  const a=await window.hc230AuthRequest('authenticateUser',{username:username.trim(),password});
  if(!a.user?.username||!a.token||!(a.user.isGlobalAdmin||a.institutions?.some(i=>i.role==='admin'))){
    if(a.token)window.HC337.call('logout',{token:a.token},true).catch(()=>{});
    throw Error('Esta cuenta no tiene permisos de administración.');
  }
  return a
}
function hc337Admin(){
 if(session||document.getElementById('access337'))return;
 const d=document.createElement('dialog');d.id='access337';d.className='h337';d.setAttribute('aria-label','Administrar este equipo');
 const linked=!!localStorage.getItem('hc.deviceBinding.v279');
 d.innerHTML='<button type="button" class="exit" aria-label="Cerrar">×</button><h2>Administrar este equipo</h2><p>Ingresá con tu cuenta personal de administrador o con la cuenta Hospitalito.</p>'+
 '<form autocomplete="off"><label>Usuario o correo<input name="username" required autocapitalize="none" spellcheck="false" maxlength="180"></label><label>Contraseña personal<input name="personal" autocomplete="off" type="password" required></label>'+
 (linked?'<label><input type="checkbox" name="other"> Vincular otra institución</label>':'')+
 '<div data-fields><label>Institución o identificador<input name="site" maxlength="160"></label><label>Contraseña institucional<input type="password" autocomplete="off" name="inst"></label></div><div role="status"></div><button type="submit">Entrar</button></form>';
 const f=d.querySelector('form'),fields=f.elements,btn=f.querySelector('button'),msg=f.querySelector('[role=status]');
 const username=$('#loginUser').value.trim();
 if(username.toLowerCase()!=='admin')fields.username.value=username;
 $('#loginPass').value='';hcLoginMessage('');
 function toggle(){
   const saved=linked&&!fields.other.checked;
   d.querySelector('[data-fields]').hidden=saved;
   fields.site.required=fields.inst.required=!saved;
   btn.textContent=saved?'Entrar':'Vincular y entrar'
 }
 if(linked)fields.other.onchange=toggle;toggle();
 d.querySelector('.exit').onclick=()=>d.close();
 d.onclose=()=>{f.reset();d.remove()};
 f.onsubmit=async e=>{
  e.preventDefault();if(btn.disabled)return;
  const saved=linked&&!fields.other.checked;
  const args=saved?{deviceToken:localStorage.getItem('hc.deviceBinding.v279')}:{name:fields.site.value.trim(),password:fields.inst.value};
  let a;
  try{
   btn.disabled=true;msg.textContent='Verificando la cuenta…';
   a=await hc337Owner(fields.username.value,fields.personal.value);
   if(!d.open||session)return;
   msg.textContent='Verificando la institución…';
   const r=await hc279DeviceRequest(saved?'restoreDevice':'resolveBackend',{...args,personalToken:a.token});
   if(!d.open||session)return;
   if(!r.seedAdminToken||!r.institution?.id||!r.backend||r.actor!==a.user.username)throw Error('No se pudo confirmar la vinculación.');
   if(!hcBackendApplyResolvedBackend(r.backend,{status:false}))throw Error('No se pudo preparar la institución.');
   if(!saved&&r.deviceToken)localStorage.setItem('hc.deviceBinding.v279',r.deviceToken);
   localStorage.setItem(LS.seedAdminToken,r.seedAdminToken);localStorage.setItem(LS.seedAdminInstitutionId,r.institution.id);
   localStorage.setItem('hc.seedAdmin.expires.v279',r.expiresAt);
   saveJSON(LS.globalAuthInstitutions,[{id:r.institution.id,name:r.institution.name,role:'admin',dataInstitutionId:r.institution.dataInstitutionId}]);
   d.close();await hcEnterLocalSeedAdmin(a.user.username)
  }catch(err){
   msg.textContent=!navigator.onLine?'Sin conexión. Revisá la red y volvé a intentar.':err.name==='AbortError'?'Se agotó el tiempo de espera. Volvé a intentar.':err.message;
  }finally{
   fields.personal.value='';fields.inst.value='';btn.disabled=false;
   if(a?.token)window.HC337.call('logout',{token:a.token},true).catch(()=>{});
  }
 };
 document.body.append(d);d.showModal();(fields.username.value?fields.personal:fields.username).focus()
}
document.getElementById('device336')?.addEventListener('click',hc337Admin);
document.addEventListener('click',async e=>{
 const key=e.target.closest?.('[data-key337]');
 if(!key||session?.role!=='superadmin')return;
 const input=document.getElementById('hc231NewInstPass'),message=document.getElementById('msgKey337');
 if(!input||!message)return;
 if(key.dataset.key337==='make'){
  if(input.value&&!confirm('¿Reemplazar la clave que todavía no guardaste?'))return;
  const bytes=crypto.getRandomValues(new Uint8Array(24));
  input.value=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_');
  message.textContent='Copiá y entregá la clave de forma segura antes de crear la institución. No se puede recuperar después.'
 }else{
  if(!input.value){message.textContent='Primero escribí o generá una clave.';return}
  try{await navigator.clipboard.writeText(input.value);message.textContent='Copiada. Conservá la clave en un lugar seguro y limpiá el portapapeles después de usarla.'}
  catch{message.textContent='No se pudo copiar desde este navegador. Usá una clave de tu gestor de contraseñas.'}
 }
});
