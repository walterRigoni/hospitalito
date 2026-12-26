 // The shared account never becomes a clinical user. Reuse the navigation and preferences
 // of the regular shell while keeping visits and institutional secrets out of that session.
 const d=document.createElement('main');d.id='seed342';d.dataset.verbatim='';
 const q=s=>d.querySelector(s),esc=v=>escHTML(String(v??''));
 const storeKey='hc.setup341.device';
 let device=localStorage.getItem(storeKey),inst=null,tab='conf',busy=false;
 const call=(op,params)=>setupCall341(op,{visit,device,...params});
 const tabs=Array.from(document.querySelectorAll('#appAdmin [data-admin-tab]'),b=>[b.dataset.adminTab,b.textContent.trim()]);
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
   panel.innerHTML='<div class="directory343"></div>';
   directory343(panel.firstChild,inst.id,(op,args)=>call('people-'+op,args),true);return
  }
  if(!inst){
   panel.innerHTML=device?'<p>El vínculo debe verificarse con el servidor.</p><button class="btn" data-read>Verificar</button> ':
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
   '<button type="submit" class="btn primary">Guardar institución</button></form>';
 }
 function go(next){
  if(busy||!d.isConnected)return;
  tab=next;render();
 }
 async function run(op,params={}){
  if(busy||!d.isConnected)return;
  busy=true;d.setAttribute('aria-busy','true');tell('Verificando…');panel.inert=true;
  try{
   const res=await call(op,params);
   if(!d.isConnected)return;
   if(op==='unlink'){localStorage.removeItem(storeKey);device=null;inst=null}
   else{
    if(!res.institution)throw Error('Respuesta incompleta.');
    if(res.device){localStorage.setItem(storeKey,res.device);device=res.device}
    inst=res.institution;
   }
   tab='conf';render();
   tell(({bind:'Institución vinculada. Ya podés gestionar usuarios.',save:'Membrete guardado.',change:'Clave actualizada.',unlink:'Equipo desvinculado.'})[op]||'');
  }catch(e){
   if(e.status===410){device=null;localStorage.removeItem(storeKey);inst=null;tab='conf';render()}
   if(e.status===401){leave(true);return}
   tell(e.message,true);
  }finally{busy=false;d.removeAttribute('aria-busy');panel.inert=false}
 }
 d.onclick=e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  if(b.hasAttribute('data-read'))return run('read');
  if(b.hasAttribute('data-unlink')){if(confirm('¿Desvincular este equipo? La institución conservará sus datos.'))run('unlink');return}
  if(b.dataset.tab)return go(b.dataset.tab);
 };
 d.onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const f=e.target,op=f.dataset.op,form=Object.fromEntries(new FormData(f));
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
 let expiry,last=0;
 function touch(){
   if(!phone341()){clearTimeout(expiry);expiry=setTimeout(()=>leave(true),900000)}
   if(Date.now()-last<120000)return;
   last=Date.now();call('activity',{}).catch(e=>{if(e.status===401)leave(true);else last=0})
 }
 function otherDevice(e){if((e.key===storeKey||e.key===null)&&localStorage.getItem(storeKey)!==device)leave(true)}
 function leave(expired=false){
  if(!d.isConnected)return;
  clearTimeout(expiry);window.removeEventListener('storage',otherDevice);
  window.hcSettingsClose?.();document.getElementById('hc289AccountMenu').hidden=true;
  const registration=document.querySelector('#hc289Dialog');
  if(registration){registration.hc311Dismiss?.();registration.remove()}
  d.remove();window.seed342Account=null;document.body.classList.remove('seed342Open');
  account.style.display=oldDisplay;document.getElementById('hc321MainAccount').hidden=true;
  inst=null;setupCall341('end',{visit}).catch(()=>{});visit='';
  window.hc289ApplyVisual();window.applyAccount342();document.getElementById('loginUser').focus();
  hcLoginMessage(expired?'La autorización de ADMIN venció o cambió el vínculo. Ingresá de nuevo.':'')
 }
 window.seed342Account={leave,go,linked:()=>!!inst,touch,unlink:()=>run('unlink')};last=Date.now();touch();
 window.addEventListener('storage',otherDevice);
 loginWrap.after(d);document.body.classList.add('seed342Open');account.style.display='';
 window.hc289ApplyVisual();window.applyAccount342();window.decorateAccount342();
 render();if(device)run('read');
}
