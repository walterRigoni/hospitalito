// ADMIN has its own expiring setup capability. It never installs a user or a seed token.
async function setupCall341(action,args={}){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),16000);
 try{
  const res=await fetch('https://frbuhczonftjtvmviehw.supabase.co/functions/v1/hospitalito-setup',{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_izvgUn3YKK4i_GD1OB5C6A_UJQl93ol'},cache:'no-store',credentials:'omit',signal:ctl.signal,body:JSON.stringify({...args,action})});
  const data=await res.json();
  if(!res.ok||data.ok!==true)throw Object.assign(Error(data.error||'No se pudo confirmar la operación.'),{status:res.status});
  return data;
 }catch(e){if(e.status)throw e;throw Error('Sin confirmación del servidor. Revisá la conexión antes de repetir la operación.')}
 finally{clearTimeout(timer)}
}
function phone341(){
 return navigator.userAgentData?.mobile===true||/iPhone|iPod|Android.+Mobile|Windows Phone/i.test(navigator.userAgent);
}
let entering341=false;
async function admin341(password){
 if(session||entering341||document.getElementById('setup341'))return;
 if(!password){hcLoginMessage('Completá la contraseña de ADMIN.');return}
 entering341=true;const login=document.getElementById('btnLogin');
 login.disabled=true;hcLoginMessage('Ingresando…','info');
 let visit;
 try{({visit}=await setupCall341('enter',{password}));if(!visit)throw Error('No se pudo iniciar ADMIN.');}
 catch(e){hcLoginMessage(e.status===403?'Usuario o contraseña incorrectos.':e.message);return}
 finally{entering341=false;login.disabled=false;password='';document.getElementById('loginPass').value=''}
 if(session)return;
 hcLoginMessage('');
 const d=document.createElement('dialog');d.id='setup341';d.setAttribute('aria-label','ADMIN');d.dataset.verbatim='';
 const q=s=>d.querySelector(s),esc=v=>escHTML(String(v??''));
 const storeKey='hc.setup341.device',prefKey='hc.setup341.prefs';
 let device=localStorage.getItem(storeKey),inst=null,tab='conf',busy=false;
 const call=(op,params)=>setupCall341(op,{visit,device,...params});
 const tabs=Array.from(document.querySelectorAll('#appAdmin [data-admin-tab]'),b=>[b.dataset.adminTab,b.textContent.trim()]);
 const defaults=window.hc289Visual?.()||{mode:'dark',color:'blue'};
 const prefs={...defaults,...loadJSON(prefKey,{})};
 const prefPatch=loadJSON(prefKey,{});
 d.innerHTML='<header><strong>Hospitalito</strong><div><button type="button" data-tab="prefs" aria-label="Cuenta y configuración de ADMIN">ADMIN <span aria-hidden="true">⚙</span></button><button type="button" data-out>Salir</button></div></header>'+
 '<main><nav aria-label="Administración">'+tabs.map(([key,name])=>'<button type="button" data-tab="'+esc(key)+'">'+esc(name)+'</button>').join('')+'</nav>'+
 '<div class="title341"><button type="button" data-back aria-label="Volver">←</button><h1></h1><span id="badge341"></span></div><section></section><p role="status"></p></main>';
 document.body.append(d);
 const panel=q('section'),msg=q('[role=status]');
 const options=(collection,value)=>Object.entries(collection).map(([k,v])=>'<option value="'+esc(k)+'" '+(value===k?'selected':'')+'>'+esc(v)+'</option>').join('');
 function paint(){
  const p=window.hc289Palette(prefs);d.dataset.mode=prefs.mode;
  for(const k of ['bg','surface','surface2','text','muted','accent','soft'])d.style.setProperty('--a-'+k,p[k]);
  d.style.fontFamily=window.hc333Families?.[prefs.font]||'system-ui,sans-serif';
 }
 function render(){
  if(!d.open)return;
  d.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
  q('h1').textContent=tab==='prefs'?'Configuración de la cuenta':tabs.find(x=>x[0]===tab)?.[1]||'Institución';
  q('#badge341').textContent=inst?'Vinculada':device?'Por verificar':'Sin vincular';
  msg.textContent='';
  if(tab==='prefs'){
   panel.innerHTML='<h2>Personalización</h2><div class="grid341">'+
    '<label>Tema<select data-pref="mode">'+options({light:'Claro',dark:'Oscuro'},prefs.mode)+'</select></label>'+
    '<label>Color<select data-pref="color">'+options({default:'Predeterminado',blue:'Azul',red:'Rojo',green:'Verde',violet:'Violeta',gray:'Gris',orange:'Naranja',pink:'Rosado'},prefs.color)+'</select></label>'+
    '<label>Fuente<select data-pref="font">'+options({default:'Del sistema',...window.hc333FontLabels},prefs.font)+'</select></label>'+
    '<label>Formato de hora<select data-pref="timeFormat">'+options({"24h":"24 horas","12h":"12 horas"},prefs.timeFormat||"24h")+'</select></label>'+
    '<label>Formato de fecha<select data-pref="dateFormat">'+options({dmy:'Día/mes/año',iso:'Año-mes-día'},prefs.dateFormat||'dmy')+'</select></label></div>'+
    '<label class="sound335"><input type="checkbox" data-sound335 '+(localStorage.getItem('hc335.sound')==='off'?'':'checked')+'> Efectos de sonido</label><p>Las preferencias de ADMIN se conservan en este navegador.</p>'+
    (inst?'<button data-tab="change">Cambiar clave de vinculación</button>':'<button data-tab="conf">Vincular institución</button>');
  }else if(tab==='conf'&&!inst){
   panel.innerHTML=device?'<h2>Vinculación guardada</h2><p>Para ver el membrete es necesario verificar la vinculación.</p><button data-read>Verificar</button> <button data-unlink>Desvincular equipo</button>':
   '<h2>Vincular este equipo</h2><p>Usá los datos que Hospitalito entregó a la institución. El vínculo se conservará en este navegador.</p>'+
   '<form data-op="bind" autocomplete="off"><label>Institución o identificador<input name="site" maxlength="160" required autocomplete="off"></label><label>Contraseña institucional<input type="password" name="password" autocomplete="new-password" required maxlength="256"></label><button class="primary" type="submit">Vincular institución</button></form>';
  }else if(tab==='conf'||tab==='change'&&inst){
   if(tab==='change'){
    q('h1').textContent='Clave de vinculación';
    panel.innerHTML='<form data-op="change"><p>Se desvincularán los demás equipos. Este equipo conservará el vínculo.</p>'+
      '<label>Clave institucional actual<input required name="password" type="password" autocomplete="off"></label>'+
      '<label>Nueva clave institucional<input required name="next" minlength="10" maxlength="160" type="password" autocomplete="new-password"></label>'+
      '<label>Repetir nueva clave<input required name="again" type="password" autocomplete="new-password"></label><button class="primary">Cambiar clave</button></form>';
   }else{
    panel.innerHTML='<h2>'+esc(inst.name)+'</h2><form data-op="save">'+
     ['Nombre del membrete','Sede y dirección','Teléfono, correo y pie de página'].map((title,i)=>'<label>'+title+'<input name="line'+(i+1)+'" value="'+esc(inst['line'+(i+1)])+'" maxlength="400" '+(i?'':'required')+'></label>').join('')+
     '<label>'+(inst.logo?'Reemplazar logotipo':'Logotipo')+'<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"></label>'+
     '<label>Confirmá la clave institucional para guardar<input required type="password" name="password" autocomplete="off"></label>'+
     '<button type="submit" class="primary">Guardar institución</button></form><div class="buttons341"><button data-tab="change">Cambiar clave</button><button data-unlink>Desvincular este equipo</button></div>';
   }
  }else panel.innerHTML='<h2>Acceso restringido</h2><p>'+(inst?'Para trabajar en este apartado, ingresá con tu cuenta personal autorizada.':'Primero vinculá la institución desde este equipo. Los datos de personas se consultan con una cuenta personal autorizada.')+'</p><button class="primary" data-tab="conf">Ir a Institución</button>';
 }
 const expiry=setTimeout(()=>leave(true),900000);
 function leave(force=false){
   if(!force&&busy)return;
   clearTimeout(expiry);
   d.close();d.remove();setupCall341('end',{visit}).catch(()=>{});visit='';inst=null;
   document.querySelector('#loginUser').focus()
 }
 async function run(op,params={}){
   if(busy)return;busy=true;msg.textContent='Verificando…';panel.inert=true;
   try{
    const res=await call(op,params);
    if(!d.open)return;
    if(op==='unlink'){localStorage.removeItem(storeKey);device=null;inst=null;}
    else{
      if(!res.institution)throw Error('Respuesta incompleta.');
      if(res.device){localStorage.setItem(storeKey,res.device);device=res.device}
      inst=res.institution;
    }
    tab='conf';render();
    msg.textContent=({bind:'Institución vinculada.',save:'Membrete guardado.',change:'Clave actualizada.',unlink:'Equipo desvinculado.'})[op]||'';
   }catch(e){
    if(e.status===410){device=null;localStorage.removeItem(storeKey);inst=null;tab='conf';render()}
    if(e.status===401){inst=null;panel.innerHTML='<button data-out>Volver al inicio de sesión</button>'}
    msg.textContent=e.message;
   }finally{busy=false;panel.inert=false}
 }
 d.addEventListener('change',e=>{
   const key=e.target.dataset.pref;if(!key)return;
   prefs[key]=prefPatch[key]=e.target.value;localStorage.setItem(prefKey,JSON.stringify(prefPatch));paint();
   msg.textContent='Preferencia guardada.';
 });
 d.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||busy)return;
   if(b.hasAttribute('data-out'))return leave();
   if(b.hasAttribute('data-back')){if(tab==='conf')return leave();tab=tab==='change'?'prefs':'conf';render();return}
   if(b.hasAttribute('data-read'))return run('read');
   if(b.hasAttribute('data-unlink')){if(confirm('¿Desvincular este equipo? La institución conservará sus datos.'))run('unlink');return}
   if(b.dataset.tab){tab=b.dataset.tab;render()}
 });
 d.addEventListener('submit',async e=>{
   e.preventDefault();if(busy)return;
   const f=e.target,op=f.dataset.op,form=Object.fromEntries(new FormData(f));
   f.querySelectorAll('input[type=password]').forEach(x=>x.value='');
   if(op==='change'&&form.next!==form.again){msg.textContent='Las claves no coinciden.';return}
   if(op==='bind'){form.name=form.site;delete form.site}
   if(op==='save'){
    form.revision=inst.revision;
    try{if(form.logo?.size)form.logoData=await window.hc283LogoFile(form.logo)}catch(err){msg.textContent=err.message;return}
    delete form.logo;if(!f.isConnected)return;
   }
   run(op,form);
 });
 d.oncancel=e=>{e.preventDefault();leave()};
 d.showModal();paint();render();
 if(device)run('read')
}
function reveal341(site){
 if(session?.role!=='superadmin'||window.hc280Locked||!site)return;
 const owner=session.username,token=localStorage.getItem(LS.globalAuthToken)||session.globalToken;
 const d=document.createElement('dialog');d.className='h337';d.id='initial341';d.dataset.verbatim='';
 d.innerHTML='<button class="exit" aria-label="Cerrar">×</button><h2>Clave inicial histórica</h2><p>Corresponde al alta. La institución puede haberla cambiado.</p><form><label>Confirmá tu contraseña de Hospitalito<input type="password" autocomplete="off" required></label><button type="submit">Mostrar clave inicial</button></form><p role="status"></p>';
 const close=()=>{clearTimeout(timer);d.close();d.remove()};
 const timer=setTimeout(close,60000);d.querySelector('.exit').onclick=close;d.oncancel=close;
 d.querySelector('form').onsubmit=async e=>{
   e.preventDefault();const f=e.target,p=f.querySelector('input'),password=p.value;p.value='';
   const msg=d.querySelector('[role=status]');msg.textContent='Verificando…';
   try{
    const j=await setupCall341('reveal',{token,site,password});
    if(!d.open||session?.username!==owner||window.hc280Locked||session?.role!=='superadmin')return close();
    f.remove();msg.textContent=j.initial||'Clave inicial no recuperable de versiones anteriores.';
    if(j.initial){const copy=document.createElement('button');copy.textContent='Copiar clave inicial';copy.onclick=async()=>{try{await navigator.clipboard.writeText(j.initial);copy.textContent='Copiada'}catch{copy.textContent='Seleccioná la clave para copiar'}};d.append(copy)}
   }catch(err){msg.textContent=err.message}
 };
 document.body.append(d);d.showModal()
}
function cameras341(){
 if(!session||window.hc280Locked||document.querySelector('#cameras341'))return;
 const d=document.createElement('dialog');d.className='h337';d.id='cameras341';
 d.innerHTML='<button class="exit" aria-label="Cerrar">×</button><h2>Cámaras</h2><p>Integración pendiente. No hay cámaras conectadas ni se está grabando.</p><label>Vistas en pantalla<select><option>1</option><option>2</option><option>4</option><option>6</option></select></label><section></section><button type="button">← Volver a Monitoreo</button>';
 const n=d.querySelector('select'),preview=d.querySelector('section');
 const show=()=>{preview.replaceChildren();for(let i=1;i<=Number(n.value);i++){
  const slot=document.createElement('div');slot.dataset.channel=String(i);slot.textContent='Cámara '+i+' · Sin señal';preview.append(slot)
 }};
 n.onchange=show;show();d.querySelectorAll('button').forEach(b=>b.onclick=()=>d.close());d.onclose=()=>d.remove();
 document.body.append(d);d.showModal()
}
