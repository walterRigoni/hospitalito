async function assisted344(saved){
 const scope=window.seed342Account,token=token343(),site=saved.site343||'';
 const active=()=>scope?scope===window.seed342Account&&scope.site()===site:!!token&&token343()===token&&(site?site===String(session?.institutionId||hcGlobalCurrentInstitutionId()):session?.role==='superadmin');
 if(!active())return;
 const el=dialog('Nuevo cliente','<p>Creá una cuenta de portal con el titular. Podrá adjuntar las fotos del DNI desde su perfil cuando lo desee.</p><form id="hc289Signup" class="hc289Form assisted344"><label>Nombre completo<input name="name" autocomplete="off" required maxlength="150"></label><label>DNI<input name="dni" required inputmode="numeric" minlength="6" maxlength="11"></label><label>Fecha de nacimiento<input name="dob" type="date" required></label><label>Correo electrónico<input type="email" name="username" required autocomplete="off"></label><label class="hc289Full">Contraseña elegida por el titular<input type="password" autocomplete="new-password" minlength="10" maxlength="200" name="password" required></label><label class="hc289Full hc289Check"><input type="checkbox" name="confirmedData" required>Confirmo los datos y la autorización del titular.</label><button type="submit" class="hc289Primary">Crear cliente</button><p class="hc289Full" role="status"></p></form>');
 const f=el.querySelector('form'),msg=f.querySelector('[role=status]');
 f.onsubmit=async e=>{
  e.preventDefault();if(!active()||f.inert)return;
  const values=Object.fromEntries(new FormData(f));values.username=values.username.trim().toLowerCase();values.confirmedData=true;
  f.inert=true;
  try{
   const emailProof=await window.hc323VerifyEmail(values.username,'register');
   if(!active()||!el.isConnected)return;
   msg.textContent='Creando cuenta…';
   const args={...values,emailProof,assisted:true,institutionId:site,token:scope?'':token};
   if(scope)await scope.client(args,api);else await api('register',args);
   f.reset();el.remove();if(active())await saved()
  }catch(err){msg.textContent=err.message}finally{f.inert=false}
 }
}
function optionalDni344(el,status){
 const owner=window.hc289ClientSession?.token;
 if(!owner||el.querySelector('[data-doc344]'))return;
 const area=document.createElement('section');area.dataset.doc344='';
 area.innerHTML='<button class="btn" type="button">Agregar fotos del DNI</button><form hidden><label>Frente<input type="file" accept="image/jpeg,image/png,image/webp" required name="front"></label><label>Dorso<input type="file" accept="image/jpeg,image/png,image/webp" required name="back"></label><label class="hc289Check"><input type="checkbox" required>Confirmo que ambas fotos son de mi DNI y autorizo su uso para verificar mi identidad.</label><button type="submit" class="btn primary">Guardar fotos</button><p role="status"></p></form>';
 status.after(area);const f=area.querySelector('form'),button=area.firstElementChild;
 button.onclick=()=>{f.hidden=!f.hidden;button.textContent=f.hidden?'Agregar fotos del DNI':'Cancelar';if(f.hidden)f.reset()};
 f.onsubmit=async e=>{
  e.preventDefault();if(f.inert||owner!==window.hc289ClientSession?.token)return;
  f.inert=button.disabled=true;f.lastElementChild.textContent='Preparando fotos…';
  try{
   const files=[];
   for(const side of ['front','back']){
    const file=f.elements[side].files[0];
    if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>15000000)throw Error('Elegí una imagen JPG, PNG o WebP de hasta 15 MB.');
    const canvas=await identityCanvas(file);files.push({data:canvas.toDataURL('image/jpeg',.9),name:'dni-'+side+'.jpg'});canvas.width=canvas.height=1
   }
   if(!area.isConnected||owner!==window.hc289ClientSession?.token)return;
   await api('addMyIdentityDocuments',{institutionId:'',confirmedData:true,document:files[0],documentBack:files[1]});
   area.remove();if(el.isConnected&&owner===window.hc289ClientSession?.token)await loadPersonalDocuments(el)
  }catch(err){f.lastElementChild.textContent=err.message}finally{f.inert=button.disabled=false}
 }
}
