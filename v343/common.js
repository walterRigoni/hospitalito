 const roles343={cliente:'Cliente',medico:'Médico',enfermero:'Enfermería',bioquimico:'Bioquímica',microbiologo:'Microbiología',imagenologo:'Imágenes',hemoterapia:'Hemoterapia',kinesiologo:'Kinesiología',nutricionista:'Nutrición',farmaceutico:'Farmacia',administrativo:'Administración',contabilidad:'Contabilidad',observador:'Observador',admin:'Administrador institucional'};
function directory343(root,site,request,edit=false){
 const q=s=>root.querySelector(s),esc=v=>escHTML(String(v??'')),role=r=>roles343[r]||r;
 const options=(filter=false,selected='')=>'<option value="">'+(filter?'Filtrar · Todos los roles':'Elegí el rol…')+'</option>'+Object.keys(roles343).filter(k=>filter||k!=='cliente').map(k=>'<option value="'+k+'" '+(k===selected?'selected':'')+'>'+roles343[k]+'</option>').join('');
 let users=[],seq=0,timer,busy=false;
 root.innerHTML='<div class="tools343">'+(edit?'<button type="button" class="btn primary" data-pro>Nuevo profesional</button>':'')+'<button type="button" class="btn '+(edit?'':'primary')+'" data-client>Nuevo cliente</button></div><div data-entry></div><div data-note role="status"></div>'+
 '<div class="filters343"><input type="search" placeholder="Buscar en la lista" aria-label="Buscar en la lista"><select aria-label="Filtrar por rol" data-filter>'+options(true)+'</select><select aria-label="Ordenar lista" data-order><option value="name">Nombre A–Z</option><option value="desc">Nombre Z–A</option><option value="alias">Usuario</option><option value="role">Rol</option></select><button class="btn" type="button" data-refresh title="Actualizar lista" aria-label="Actualizar lista">↻</button></div><div class="people342"></div>';
 const note=q('[data-note]'),entry=q('[data-entry]');
 function list(){
  const term=q('[type=search]').value.toLowerCase().trim(),filter=q('[data-filter]').value,order=q('[data-order]').value;
  const key=u=>String((order==='role'?role(u.role)+' ':order==='alias'?(u.alias||u.username):'')+u.name);
  q('.people342').innerHTML=users.map((u,i)=>({u,i})).filter(({u})=>(!filter||filter===u.role)&&[u.alias||u.username,u.name,role(u.role)].join(' ').toLowerCase().includes(term))
   .sort((a,b)=>key(a.u).localeCompare(key(b.u),'es')*(order==='desc'?-1:1)).map(({u,i})=>
    '<article><div><b>'+esc(u.name)+'</b><small>'+esc(u.alias||u.username)+(u.pending?' · Activación pendiente':'')+'</small></div><span>'+esc(role(u.role))+'</span>'+
    (edit&&u.role!=='cliente'?'<div><button type="button" class="btn small" data-edit="'+i+'">Cambiar rol</button> <button type="button" class="btn small danger" data-remove="'+i+'">Quitar acceso</button>'+(u.pending?' <button type="button" class="btn small" data-reissue="'+i+'">Nuevo código</button>':'')+'</div>':'')+'</article>').join('')||(users.length?'Sin coincidencias.':'Todavía no hay usuarios en esta institución.');
 }
 async function update(op='list',args={}){
  if(busy||!root.isConnected)return;
  busy=true;root.setAttribute('aria-busy','true');root.inert=true;
  note.textContent=op==='list'?'Actualizando lista…':'Esperando confirmación…';
  try{
   const result=await request(op,args);
   if(!root.isConnected)return;
   if(result.site!==site||!Array.isArray(result.users))throw Error('No se confirmó la institución.');
   users=result.users;
   if(op!=='list'){++seq;entry.replaceChildren();q('[type=search]').value=q('[data-filter]').value=''}
   list();note.textContent=({create:'Usuario creado e incorporado.',link:'Usuario incorporado.',remove:'Acceso retirado.',role:'Rol actualizado.',reissue:'Código renovado.'})[op]||'';
   if(result.code){
    note.insertAdjacentHTML('beforeend','<div class="match343">Entregá este código en privado a '+esc(args.username)+'. En el login debe elegir «Activar cuenta nueva», ingresar su CUIL y este código de un solo uso antes de 24 h y crear su contraseña.<strong>'+esc(result.code)+'</strong><button type="button" class="btn">Ocultar código</button></div>');
    note.querySelector('button').onclick=()=>note.replaceChildren()
   }
  }catch(e){
   if(op==='list'){users=[];q('.people342').replaceChildren()}
   note.textContent=e.message
  }finally{busy=false;root.inert=false;root.removeAttribute('aria-busy')}
 }
 function professional(){
  ++seq;note.replaceChildren();
  entry.innerHTML='<form class="entry342" autocomplete="off"><label>Nuevo profesional<input name="query" placeholder="Buscar por usuario, DNI o CUIL..." spellcheck="false" autocapitalize="none" maxlength="160" required></label><div data-fields></div><div class="tools343"><button class="btn primary" type="submit" disabled>Añadir a la Institución</button><button type="button" data-close class="btn">Cancelar</button></div></form>';
  const form=q('form'),input=form.elements.query,fields=q('[data-fields]'),button=q('[type=submit]');
  let ready=null;
  input.oninput=()=>{
   clearTimeout(timer);const ticket=++seq,query=input.value.trim();
   fields.replaceChildren();ready=null;button.disabled=true;button.textContent='Añadir a la Institución';
   if(query.length<3)return;
   fields.textContent='Buscando…';
   timer=setTimeout(async()=>{
    if(ticket!==seq||!form.isConnected)return;
    try{
     const {match:u,kind}=await request('search',{query});
     if(ticket!==seq||!form.isConnected)return;
     if(!['dni','username','cuil'].includes(kind)||u===undefined)throw Error('Búsqueda sin confirmar.');
     const roleField='<label>Rol en esta institución<select name="role" required>'+options(false,u?.role)+'</select></label>';
     if(u){
      const info=[['Usuario',u.alias||u.username],['DNI',u.dni],['CUIL',u.cuil],['Título',u.title],['Matrícula',u.license],['Especialidad',u.specialty]].filter(x=>x[1]).map(([label,v])=>'<span>'+label+' · '+esc(v)+'</span>').join('');
      fields.innerHTML='<div class="match343"><b>'+esc(u.name)+'</b>'+info+'</div>'+(u.joined?'':roleField);
      if(u.joined){button.textContent='Usuario ya incorporado';return}
     }else{
      fields.innerHTML='<p>Sin coincidencias. Completá los datos para crear la cuenta.</p><div class="inputs343">'+Object.entries({username:'Usuario',dni:'DNI',cuil:'CUIL'}).filter(([k])=>k!==kind).map(([k,label])=>'<label>'+label+'<input name="'+k+'" required autocapitalize="none" '+(k==='username'?'maxlength="80"':'inputmode="numeric" maxlength="13"')+'></label>').join('')+roleField+'<label>Nombre completo<input name="name" minlength="3" maxlength="150" required></label></div><small>La activación requiere CUIL y código de un solo uso.</small>';
      button.textContent='Crear usuario y añadir'
     }
     ready={query,u,kind};button.disabled=false
    }catch(e){if(ticket===seq)fields.textContent=e.message}
   },360)
  };
  form.onsubmit=e=>{
   e.preventDefault();e.stopPropagation();
   if(!ready||button.disabled||input.value.trim()!==ready.query)return;
   const {query,u,kind}=ready,values=Object.fromEntries(new FormData(form));
   if(u)values.username=u.username;else values[kind]=query;
   if(confirm('¿Incorporar a '+(u?.name||values.name)+' como '+role(values.role)+' en esta institución?'))update(u?'link':'create',values)
  };
  input.focus()
 }
 q('[type=search]').oninput=list;q('[data-filter]').onchange=q('[data-order]').onchange=list;
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  if(b.hasAttribute('data-refresh'))return update();
  if(b.hasAttribute('data-close')){seq++;entry.replaceChildren();return}
  if(b.hasAttribute('data-client')){
   const saved=async()=>{if(root.isConnected){await update();if(!note.textContent)note.textContent='Cuenta de cliente creada.'}};
   saved.site343=site;return window.client342(saved)
  }
  if(!edit)return;
  if(b.hasAttribute('data-pro'))return professional();
  const u=users[b.dataset.edit??b.dataset.remove??b.dataset.reissue];if(!u||u.role==='cliente')return;
  const username=u.username;
  if(b.dataset.edit!=null){
   ++seq;entry.innerHTML='<form class="entry342"><label>'+esc(u.name)+' · Rol en esta institución<select name="role" required>'+options(false,u.role)+'</select></label><div class="tools343"><button class="btn primary">Guardar rol</button><button type="button" class="btn" data-close>Cancelar</button></div></form>';
   q('form').onsubmit=e=>{e.preventDefault();e.stopPropagation();update('role',{username,role:e.target.elements.role.value})};return
  }
  if(b.dataset.remove!=null&&confirm('¿Quitar a '+u.name+' el acceso a esta institución?'))update('remove',{username});
  if(b.dataset.reissue!=null&&confirm('¿Invalidar el código anterior de '+u.name+' y emitir otro?'))update('reissue',{username})
 };
 update()
}
function token343(){
 return window.hc289ClientSession?.token||(session?.localSeed?localStorage.getItem(LS.seedAdminToken):hcGlobalAuthToken())
}
function personal343(t){
 const root=document.getElementById('personal343'),isPersonal=['admin','administrativo'].includes(session?.role)||session?.localSeed;
 root.hidden=true;
 if(!isPersonal||!['users','conf'].includes(t)){root.replaceChildren();return !!isPersonal}
 root.hidden=false;
 const site=(session.localSeed?localStorage.getItem(LS.seedAdminInstitutionId):session.institutionId)||hcGlobalCurrentInstitutionId(),token=token343();
 if(t==='conf'){
  const inst=getInst();
  root.innerHTML='<h2>Institución</h2><p>Solo lectura</p>'+['Nombre','Sede y dirección','Contacto y pie de página'].map((label,i)=>'<div class="match343"><small>'+label+'</small><b>'+escHTML(String(inst['line'+(i+1)]||'Sin completar'))+'</b></div>').join('');
 }else if(root.firstChild?.same343?.(site,token)!==true){
  root.innerHTML='<h2>Usuarios</h2><div class="directory343"></div>';
  root.firstChild.same343=(s,k)=>site===s&&token===k;
  directory343(root.lastChild,site,()=>setupCall341('personal',{site,token}))
 }
 return true
}
function reset343(){
 document.getElementById('hc289ManagePortal')?.remove();
 document.getElementById('personal343')?.replaceChildren()
}
let last343=0,renewing343=false;
function activity343(e){
 if(!e.isTrusted||document.hidden||window.hc280Locked||document.getElementById('hc289ClientLock'))return;
 if(window.seed342Account){window.seed342Account.touch();return}
 if(renewing343||Date.now()-last343<180000||(!session&&!window.hc289ClientSession&&!document.getElementById('hc297Workspace')))return;
 const token=token343();
 if(!token)return;
 last343=Date.now();renewing343=true;
 setupCall341('activity',{token}).catch(()=>{last343=Date.now()-150000}).finally(()=>{renewing343=false})
}
for(const evt of ['keydown','pointerdown'])window.addEventListener(evt,activity343,{capture:true,passive:true});
function ownerLogin343(){
 return localStorage.getItem('hc343.owner.'+session.deviceOwner)||session.deviceOwner
}
async function credential343(action,params){
 const local=session?.localSeed&&!window.hc289ClientSession,owner=local&&session.deviceOwner;
 const login=local?await hc337Owner(ownerLogin343(),params.currentPassword):null;
 try{
  if(local&&(!owner||owner!==login.user.username))throw Error('No se pudo confirmar la cuenta personal.');
  return await window.hc230AuthRequest(action,{token:login?.token||token343(),...params})
 }finally{if(login?.token)window.HC337.call('logout',{token:login.token},true).catch(()=>{})}
}
function alias343(){
 const u=window.hc289ClientSession?.user||loadJSON(LS.globalAuthUser,{})||{};
 const current=session?.localSeed?ownerLogin343():u.loginAlias||u.username||session?.username||'';
 return '<section class="hcSettingsCard alias343"><h3>Cambiar usuario</h3><p>Usuario actual · <b>'+escHTML(String(current))+'</b></p><label>Nuevo usuario<input autocomplete="off" maxlength="80" autocapitalize="none" spellcheck="false"></label><small>De 3 a 80 caracteres. Empezá con una letra. Podés usar números, punto, guion y guion bajo.</small><label>Contraseña actual<input type="password" autocomplete="current-password"></label><button type="button" class="hcSettingsBtn primary" data-rename343>Actualizar usuario</button><div aria-live="polite"></div></section>'
}
document.addEventListener('click',async e=>{
 const button=e.target.closest?.('[data-rename343]');if(!button||button.disabled)return;
 const box=button.closest('.alias343'),[input,pass]=box.querySelectorAll('input'),msg=box.lastElementChild;
 const alias=input.value.trim().toLowerCase(),currentPassword=pass.value,token=token343();
 if(!alias||!currentPassword){msg.textContent='Completá ambos campos.';return}
 button.disabled=true;msg.textContent='Guardando…';
 try{
  const result=await credential343('changeLoginAlias',{alias,currentPassword});
  if(token!==token343())return;
  if(result.loginAlias!==alias)throw Error('No se confirmó el nuevo usuario.');
  const cs=window.hc289ClientSession;
  if(cs){cs.user.loginAlias=alias;localStorage.setItem('hc289.client',JSON.stringify(cs))}
  else if(session?.localSeed)localStorage.setItem('hc343.owner.'+session.deviceOwner,alias);
  else localStorage.setItem(LS.globalAuthUser,JSON.stringify({...loadJSON(LS.globalAuthUser,{}),loginAlias:alias}));
  box.querySelector('b').textContent=alias;input.value='';msg.textContent='Usuario actualizado. Usalo en tu próximo ingreso.'
 }catch(err){msg.textContent=err.message}
 finally{pass.value='';button.disabled=false}
});
function activate343(){
 const d=document.createElement('dialog');d.id='activate343';
 d.innerHTML='<form autocomplete="off"><div class="tools343"><h3>Activar cuenta nueva</h3><button type="button" class="btn" aria-label="Cerrar">×</button></div><p>Para profesionales creados por una institución. Pedí tu código privado a quien te dio de alta.</p><label>Usuario<input name="username" required autocapitalize="none"></label><label>CUIL inicial<input name="cuil" maxlength="13" required inputmode="numeric"></label><label>Código de activación<input name="code" required maxlength="24" autocomplete="one-time-code"></label><label>Contraseña nueva<input name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="160"></label><small>Usá al menos 10 caracteres, 5 distintos, sin tu DNI.</small><label>Repetir contraseña<input name="again" type="password" autocomplete="new-password" required></label><button type="submit" class="btn primary">Activar cuenta</button><div role="status"></div></form>';
 document.body.append(d);const f=d.querySelector('form'),msg=f.lastElementChild;
 d.onclose=()=>d.remove();d.querySelector('button').onclick=()=>d.close();
 f.elements.username.value=document.getElementById('loginUser').value;
 f.onsubmit=async e=>{
  e.preventDefault();const args=Object.fromEntries(new FormData(f));
  if(args.password!==args.again){msg.textContent='Las contraseñas no coinciden.';return}
  delete args.again;f.inert=true;msg.textContent='Activando…';
  try{
   await setupCall341('activate',args);
   if(!d.isConnected)return;
   document.getElementById('loginUser').value=args.username;document.getElementById('loginPass').value='';d.close();
   hcLoginMessage('Cuenta activada. Ingresá con tu nueva contraseña.','info')
  }catch(err){msg.textContent=err.message}finally{f.inert=false}
 };
 d.showModal()
}
document.getElementById('link343').onclick=activate343;
