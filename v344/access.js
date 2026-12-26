function activate344(username,cuil){
 if(document.getElementById('activate344'))return;
 const d=document.createElement('dialog');d.id='activate344';d.className='panel344';
 d.innerHTML='<form autocomplete="off"><div class="tools343"><h3>Primer ingreso</h3><button type="button" class="btn" aria-label="Cerrar">×</button></div><p>Si tu institución creó la cuenta de <b>'+escHTML(username)+'</b>, completá la activación con el código privado que te entregó. Si ya la activaste, volvé e ingresá tu contraseña personal.</p><label>Código de activación<input name="code" required maxlength="24" autocomplete="one-time-code"></label><label>Contraseña personal<input name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="160"></label><small>Usá al menos 10 caracteres, 5 distintos, sin tu DNI.</small><label>Repetir contraseña<input name="again" type="password" autocomplete="new-password" required></label><button type="submit" class="btn primary">Activar e ingresar</button><div role="status"></div></form>';
 document.getElementById('loginPass').value='';hcLoginMessage('');
 document.body.append(d);const f=d.querySelector('form'),msg=f.lastElementChild;
 d.onclose=()=>{f.reset();d.remove()};d.querySelector('button').onclick=()=>d.close();
 let pending=false;d.oncancel=e=>{if(pending)e.preventDefault()};
 f.onsubmit=async e=>{
  e.preventDefault();if(pending)return;
  const args=Object.fromEntries(new FormData(f));
  if(args.password!==args.again){msg.textContent='Las contraseñas no coinciden.';return}
  delete args.again;pending=true;f.inert=true;msg.textContent='Activando…';
  try{
   await setupCall341('activate',{...args,username,cuil});
   if(!d.open)return;
   d.close();hcLoginMessage('Cuenta activada. Ingresando…','info');
   await login(username,args.password)
  }catch(err){msg.textContent=err.message}finally{f.inert=false;pending=false}
 };
 d.showModal()
}
function office344(){
 const d=document.createElement('dialog');d.className='office344';d.id='office344';
 d.innerHTML='<section class="panel344" role="dialog" aria-modal="true" aria-label="Registro administrativo"><form autocomplete="off"><div class="tools343"><h2>Administración</h2><button type="button" class="btn" aria-label="Cerrar">×</button></div><p>Registrate con tu correo personal. Para ingresar a una institución, pedí a ADMIN que te incorpore con el rol correspondiente.</p><label>Nombre completo<input required name="name" maxlength="150" minlength="3"></label><label>Correo electrónico<input required name="email" type="email" autocomplete="email"></label><div class="inputs343"><label>DNI<input required name="dni" inputmode="numeric" maxlength="10"></label><label>CUIL<input required name="cuil" maxlength="13" inputmode="numeric"></label></div><label>Contraseña personal<input type="password" required minlength="10" maxlength="160" autocomplete="new-password" name="password" placeholder="Al menos 10 caracteres"></label><label>Repetir contraseña<input type="password" required autocomplete="new-password" name="again"></label><button class="btn primary">Crear cuenta</button><div role="status"></div></form></section>';
 document.body.append(d);d.onclose=()=>d.remove();d.showModal();const f=d.querySelector('form'),msg=f.lastElementChild;
 d.querySelector('button').onclick=()=>d.remove();f.elements.name.focus();
 f.onsubmit=async e=>{
  e.preventDefault();if(f.inert)return;
  const values=Object.fromEntries(new FormData(f));
  if(values.password!==values.again){msg.textContent='Las contraseñas no coinciden.';return}
  delete values.again;values.email=values.email.trim().toLowerCase();f.inert=true;
  try{
   const emailProof=await window.hc323VerifyEmail(values.email,'register');
   if(!d.isConnected)return;
   await window.hc230AuthRequest('registerOffice',{...values,emailProof});d.remove();
   document.getElementById('loginUser').value=values.email;document.getElementById('loginPass').value='';
   hcLoginMessage('Cuenta creada. Ingresá con tu correo cuando ADMIN confirme tu incorporación.','info')
  }catch(err){msg.textContent=err.message}finally{f.inert=false}
 }
}
function institution344(info,editable){
 const esc=v=>escHTML(String(v||'')),logo=String(info.logoData||'');
 return '<section class="institution344"><div class="mark344">'+(/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(logo)?'<img src="'+logo+'" alt="Logotipo de la institución">':'<span aria-hidden="true">✚</span>')+'</div><div class="fact344"><small>Nombre del membrete</small><h2>'+esc(info.line1||info.name)+'</h2><dl><dt>Sede y dirección</dt><dd>'+esc(info.line2||'Sin completar')+'</dd><dt>Contacto y pie de página</dt><dd>'+esc(info.line3||'Sin completar')+'</dd></dl>'+(editable?'<button type="button" data-modify344 class="btn">Editar institución</button>':'<small>Solo lectura</small>')+'</div></section>'
}
