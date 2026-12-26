 // The shared account never becomes a clinical user. Reuse the navigation and preferences
 // of the regular shell while keeping visits and institutional secrets out of that session.
 const d=document.createElement('main');d.id='seed342';d.dataset.verbatim='';
 const q=s=>d.querySelector(s),esc=v=>escHTML(String(v??''));
 const storeKey='hc.setup341.device';
 let device=localStorage.getItem(storeKey),inst=null,tab='conf',busy=false,staffReady=false,mode='link',users=[];
 const call=(op,params)=>setupCall341(op,{visit,device,...params});
 const tabs=Array.from(document.querySelectorAll('#appAdmin [data-admin-tab]'),b=>[b.dataset.adminTab,b.textContent.trim()]);
 const roles={medico:'Médico',enfermero:'Enfermería',bioquimico:'Bioquímica',microbiologo:'Microbiología',imagenologo:'Imágenes',hemoterapia:'Hemoterapia',kinesiologo:'Kinesiología',nutricionista:'Nutrición',farmaceutico:'Farmacia',administrativo:'Administración',contabilidad:'Contabilidad',observador:'Observador',admin:'Administrador institucional'};
 const office=['administrativo','contabilidad','observador','admin'];
 const choices=keys=>'<option value="">Elegí el rol…</option>'+keys.map(k=>'<option value="'+k+'">'+roles[k]+'</option>').join('');
 d.innerHTML='<div class="card adminMainCard"><nav class="tabs adminModuleTabs" aria-label="Administración">'+tabs.map(([key,name])=>'<button type="button" class="tab" data-tab="'+esc(key)+'">'+esc(name)+'</button>').join('')+'</nav>'+
 '<div class="heading342"><h2></h2><span></span></div><p role="status" aria-live="polite"></p><section></section></div>';
 const panel=q('section'),msg=q('[role=status]');
 const loginWrap=document.getElementById('loginWrap'),account=document.getElementById('btnAccount');
 const oldDisplay=account.style.display;
 function tell(s,err=false){msg.textContent=s;msg.classList.toggle('error342',err)}
 function render(){
  if(!d.isConnected)return;
  d.querySelectorAll('nav button').forEach(b=>{
    b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
    b.disabled=!['conf','users'].includes(b.dataset.tab);
    if(b.disabled)b.title='Disponible con una cuenta personal habilitada';
  });
  q('h2').textContent=tab==='change'?'Clave de vinculación':tabs.find(x=>x[0]===tab)?.[1]||'Institución';
  q('.heading342 span').textContent=inst?inst.name:device?'Vínculo por verificar':'Sin vincular';
  tell('');
  if(tab==='users'){
   if(!inst){panel.innerHTML='<p>Vinculá este equipo para gestionar los usuarios de tu institución.</p><button class="btn primary" data-tab="conf">Ir a Institución</button>';return}
   if(!staffReady){
    panel.innerHTML='<form data-op="staff-enable"><p>El equipo está vinculado. Confirmá la clave institucional una vez para gestionar accesos en esta sesión.</p><label>Clave de la institución<input type="password" name="password" required autocomplete="off"></label><button class="btn primary">Habilitar gestión de usuarios</button></form>';return
   }
   const menu=[['link','Dar acceso'],['create','Crear usuario'],['professional','Nuevo profesional'],['client','Nuevo cliente']];
   const content={
    link:'<form data-op="staff-link"><label>Usuario, correo o CUIL<input required name="username" autocomplete="off" maxlength="160" autocapitalize="none" spellcheck="false"></label><label>Rol en esta institución<select required name="role">'+choices(Object.keys(roles))+'</select></label><button class="btn primary">Guardar acceso</button></form>',
    create:'<p>Para el personal de salud, elegí <b>Nuevo profesional</b>.</p><form data-op="staff-create"><label>Nombre completo<input name="name" required minlength="3" maxlength="150" autocomplete="off"></label><label>Usuario<input name="username" required pattern="[a-zA-Z][a-zA-Z0-9_.\\x2d]{2,79}" title="De 3 a 80 caracteres, empezando por una letra. Usá letras sin acentos, números, punto, guion o guion bajo." autocomplete="off" autocapitalize="none"></label><label>Rol<select name="role" required>'+choices(office)+'</select></label><label>Contraseña inicial<input type="password" name="initial" required minlength="10" maxlength="160" autocomplete="new-password" placeholder="Mínimo 10 caracteres"></label><button class="btn primary">Crear y dar acceso</button></form>',
    professional:'<p>Completá el registro con el profesional. Debe confirmar su correo, matrícula y firma. Al terminar, se le asignará el rol declarado en esta institución.</p><button type="button" class="btn primary" data-pro>Registrar profesional</button>',
    client:'<p>Creá la cuenta con el paciente o tutor. Tendrá acceso al portal, sin permisos de personal ni vinculación automática a esta institución.</p><button type="button" class="btn primary" data-client>Registrar cliente</button>'
   };
   panel.innerHTML='<div class="tabs modes342">'+menu.map(([id,title])=>'<button type="button" class="tab '+(mode===id?'active':'')+'" aria-pressed="'+(mode===id)+'" data-mode="'+id+'">'+title+'</button>').join('')+'</div>'+
    '<div class="entry342">'+content[mode]+'</div><div class="heading342"><h3>Accesos institucionales</h3><button class="btn small" data-refresh>Actualizar</button></div>'+
    '<input type="search" aria-label="Buscar en esta institución" placeholder="Buscar por nombre, usuario o rol"><div class="people342"></div>';
   q('[type=search]').oninput=list;list();return
  }
  if(!inst){
   panel.innerHTML=device?'<p>El vínculo debe verificarse con el servidor.</p><button class="btn" data-read>Verificar</button> <button class="btn" data-unlink>Desvincular equipo</button>':
   '<p>Vinculá este equipo para configurar la institución y gestionar sus usuarios.</p>'+
   '<form data-op="bind" autocomplete="off"><label>Institución o identificador<input name="site" maxlength="160" required autocomplete="off"></label><label>Contraseña institucional<input type="password" name="password" autocomplete="new-password" required maxlength="256"></label><button class="btn primary" type="submit">Vincular institución</button></form>';return
  }
  if(tab==='change'){
   panel.innerHTML='<form data-op="change"><p>Este equipo conservará el vínculo. Los demás se desvincularán.</p><label>Clave institucional actual<input required name="password" type="password" autocomplete="off"></label><label>Nueva clave institucional<input required name="next" minlength="10" maxlength="160" type="password" autocomplete="new-password"></label><label>Repetir nueva clave<input required name="again" type="password" autocomplete="new-password"></label><button class="btn primary">Cambiar clave</button><button class="btn" type="button" data-tab="conf">Cancelar</button></form>';return
  }
  panel.innerHTML='<form data-op="save">'+
   ['Nombre del membrete','Sede y dirección','Teléfono, correo y pie de página'].map((title,i)=>'<label>'+title+'<input name="line'+(i+1)+'" value="'+esc(inst['line'+(i+1)])+'" maxlength="400" '+(i?'':'required')+'></label>').join('')+
   '<label>'+(inst.logo?'Reemplazar logotipo':'Logotipo')+'<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"></label>'+
   '<label>Clave institucional para guardar<input required type="password" name="password" autocomplete="off"></label>'+
   '<button type="submit" class="btn primary">Guardar institución</button></form><div class="actions342"><button class="btn" data-tab="users">Gestionar usuarios</button><button class="btn" data-tab="change">Cambiar clave</button><button class="btn danger" data-unlink>Desvincular este equipo</button></div>';
 }
 function list(){
  const needle=q('[type=search]').value.trim().toLowerCase(),box=q('.people342');
  box.innerHTML=users.map((u,i)=>{
   const role=roles[u.role]||u.role;
   if(![u.username,u.name,role].join(' ').toLowerCase().includes(needle))return '';
   return '<article><div><b>'+esc(u.name)+'</b><small>'+esc(u.username)+'</small></div><span>'+esc(role)+'</span><div><button class="btn small" data-edit="'+i+'">Cambiar rol</button> <button class="btn small danger" data-remove="'+i+'">Quitar acceso</button></div></article>'
  }).join('')||(needle?'Sin coincidencias.':'No hay accesos de personal para mostrar.')
 }
 function go(next){
  if(busy||!d.isConnected)return;
  if(next==='users'&&tab!=='users')mode='link';
  tab=next;users=[];render();
  if(tab==='users'&&inst&&staffReady)run('staff-list')
 }
 async function run(op,params={}){
  if(busy||!d.isConnected)return;
  busy=true;d.setAttribute('aria-busy','true');tell('Verificando…');panel.inert=true;
  try{
   const res=await call(op,params);
   if(!d.isConnected)return;
   if(op.startsWith('staff-')){
    if(!inst||res.site!==inst.id||!Array.isArray(res.users))throw Error('No se confirmó la institución.');
    users=res.users;staffReady=true;
    if(op!=='staff-list')mode='link';
    render();tell(({'staff-create':'Usuario creado con acceso a la institución.','staff-link':'Acceso otorgado.','staff-remove':'Se quitó el acceso a esta institución.','staff-enable':'Gestión habilitada.'})[op]||'');
    return true;
   }
   if(op==='unlink'){localStorage.removeItem(storeKey);device=null;inst=null;users=[];staffReady=false}
   else{
    if(!res.institution)throw Error('Respuesta incompleta.');
    if(res.device){localStorage.setItem(storeKey,res.device);device=res.device;staffReady=res.staffReady===true}
    inst=res.institution;
   }
   tab='conf';render();
   tell(({bind:'Institución vinculada. Ya podés gestionar usuarios.',save:'Membrete guardado.',change:'Clave actualizada.',unlink:'Equipo desvinculado.'})[op]||'');
  }catch(e){
   if(e.status===410){device=null;localStorage.removeItem(storeKey);inst=null;users=[];staffReady=false;tab='conf';render()}
   if(e.status===401){leave(true);return}
   if(op==='staff-list'||op==='staff-enable'){staffReady=false;users=[];render()}
   tell(e.message,true);
  }finally{busy=false;d.removeAttribute('aria-busy');panel.inert=false}
 }
 d.onclick=e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  if(b.hasAttribute('data-read'))return run('read');
  if(b.hasAttribute('data-unlink')){if(confirm('¿Desvincular este equipo? La institución conservará sus datos.'))run('unlink');return}
  if(b.dataset.tab)return go(b.dataset.tab);
  if(!inst||!staffReady||tab!=='users')return;
  if(b.dataset.mode){mode=b.dataset.mode;render();return}
  if(b.hasAttribute('data-refresh'))return run('staff-list');
  if(b.hasAttribute('data-client'))return window.client342(async()=>{if(!d.isConnected)return;render();tell('Cuenta de portal creada. No se otorgó acceso institucional.')});
  if(b.hasAttribute('data-pro'))return window.pro342(async(username,role)=>{
   if(!d.isConnected)return;
   const ok=await run('staff-link',{username,role});
   if(!ok&&d.isConnected)tell('Cuenta creada. No se confirmó el acceso institucional. Revisá la lista y usá Dar acceso si hace falta.',true);
  });
  if(b.dataset.edit!=null){
   const u=users[b.dataset.edit];mode='link';render();
   const f=q('form');f.elements.username.value=u.username;f.elements.role.value=u.role;f.elements.role.focus();return
  }
  if(b.dataset.remove!=null){const u=users[b.dataset.remove];if(confirm('¿Quitar a '+u.name+' ('+u.username+') el acceso a '+inst.name+'? Su cuenta se conserva.'))run('staff-remove',{username:u.username})}
 };
 d.onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const f=e.target,op=f.dataset.op,form=Object.fromEntries(new FormData(f));
  if(op==='staff-link'&&!confirm('¿Dar a '+form.username+' el rol '+roles[form.role]+' en '+inst.name+'? Si ya tenía un rol en esta institución, se reemplazará.'))return;
  f.querySelectorAll('input[type=password]').forEach(x=>x.value='');
  if(op==='change'&&form.next!==form.again){tell('Las claves no coinciden.',true);return}
  if(op==='bind'){form.name=form.site;delete form.site}
  if(op==='save'){
   form.revision=inst.revision;
   try{if(form.logo?.size)form.logoData=await window.hc283LogoFile(form.logo)}catch(err){tell(err.message,true);return}
   delete form.logo;if(!f.isConnected)return;
  }
  run(op,form)
 };
 const expiry=setTimeout(()=>leave(true),900000);
 function otherDevice(e){if((e.key===storeKey||e.key===null)&&localStorage.getItem(storeKey)!==device)leave(true)}
 function leave(expired=false){
  if(!d.isConnected)return;
  clearTimeout(expiry);window.removeEventListener('storage',otherDevice);
  window.hcSettingsClose?.();document.getElementById('hc289AccountMenu').hidden=true;
  const registration=document.querySelector('#hc289Dialog');
  if(registration){registration.hc311Dismiss?.();registration.remove()}
  d.remove();window.seed342Account=null;document.body.classList.remove('seed342Open');
  account.style.display=oldDisplay;document.getElementById('hc321MainAccount').hidden=true;
  users=[];inst=null;setupCall341('end',{visit}).catch(()=>{});visit='';
  window.hc289ApplyVisual();window.applyAccount342();document.getElementById('loginUser').focus();
  hcLoginMessage(expired?'La autorización de ADMIN venció o cambió el vínculo. Ingresá de nuevo.':'')
 }
 window.seed342Account={leave,go,linked:()=>!!inst};
 window.addEventListener('storage',otherDevice);
 loginWrap.after(d);document.body.classList.add('seed342Open');account.style.display='';
 window.hc289ApplyVisual();window.applyAccount342();window.decorateAccount342();
 render();if(device)run('read');
}
