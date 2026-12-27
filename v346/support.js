(()=>{
 const el=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
 const btn=(label,click)=>{const b=el('button','btn',label);b.type='button';b.onclick=click;return b};
 const call=(task,props={})=>setupCall341('support',{...props,task});
 const key=()=> 'hc346.quiet.'+JSON.stringify([session?.institutionId,session?.username]);
 window.quiet346=()=>localStorage.getItem(key())==='1';
 window.alerts346=root=>{
   const panel=el('section','hcSettingsCard tools346');
   panel.innerHTML='<strong>Sincronización</strong><label><input type="checkbox"> Ocultar el cartel amarillo de sincronización pendiente</label><small>El indicador de estado y los errores al actualizar una historia siguen visibles en este equipo.</small>';
   const toggle=panel.querySelector('input');
   toggle.checked=quiet346();
   toggle.onchange=()=>{
    localStorage.setItem(key(),toggle.checked?'1':'0');
    const banner=document.querySelector('#sync335[data-pending=true]');if(banner)banner.hidden=toggle.checked;
   };
   (root.querySelector('.hcSettingsPage')||root).prepend(panel);
   if(session?.role!=='enfermero')return;
   const {alarmKey,alarmPrefs,playAlarm}=window.nurse346;
   const prefs=alarmPrefs(),a=el('section','hcSettingsCard tools346');
   a.append(el('strong','','Alarmas de Enfermería'));
   for(const [name,text] of [['sound','Sonido'],['vibrate','Vibración']]){
     const l=el('label'),c=el('input');c.type='checkbox';c.checked=!!prefs[name];c.disabled=name==='vibrate'&&!navigator.vibrate;
     c.onchange=()=>{prefs[name]=c.checked;localStorage.setItem(alarmKey(),JSON.stringify(prefs));if(c.checked)playAlarm(true)};
     l.append(c,text+(c.disabled?' · no disponible en este equipo':''));a.append(l);
   }
   a.append(btn('Probar alarma',()=>playAlarm(true)),el('small','','Las alertas visuales siguen activas. El navegador puede suspender los avisos en segundo plano.'));
   panel.before(a);
 };
 window.report346=(root,trial)=>{
   const seed=window.seed342Account,token=trial||seed?'':token343();
   const f=el('form','hcSettingsCard tools346');
   f.innerHTML='<h2>Reportar un error</h2><p>El equipo de Hospitalito recibirá tu reporte junto con tu usuario. No incluyas nombres de pacientes, documentos, datos clínicos ni contraseñas.</p><label>Tipo de problema<select name="area"><option>Funcionamiento</option><option>Interfaz</option><option>Cálculo</option><option>Sincronización</option><option>Otro</option></select></label><label>¿Qué ocurrió?<textarea required name="description" rows="5" minlength="6" maxlength="1800" placeholder="Indicá la sección, los pasos y qué esperabas ver."></textarea></label><button class="btn primary" type="submit">Enviar reporte</button><span role="status"></span>';
   root.replaceChildren(f);
   let prev='',id;
   f.onsubmit=async e=>{
    e.preventDefault();if(f.inert)return;
    const status=f.querySelector('[role=status]'),body=f.elements.description.value.trim(),area=f.elements.area.value;
    if(!id||area+body!==prev){id=crypto.randomUUID();prev=area+body}
    f.inert=true;status.textContent='Enviando…';
    try{
      const args={task:'send',area,body,id};
      const r=seed?await seed.support(args):await call('send',{...args,token,trial});
      if(!r.result?.sent)throw Error('Sin confirmación.');
      status.textContent='Reporte recibido por Hospitalito · '+id.slice(0,8);f.reset();id=null;
    }catch(err){status.textContent=err.message}finally{f.inert=false}
   };
 };
 function sheet(title,end){
   const d=el('dialog','sheet346'),body=el('section'),head=el('header');
   const close=btn(end?'Salir':'×',()=>d.close());close.setAttribute('aria-label',end?'Salir':'Cerrar');
   head.append(el('h2','',title),close);d.append(head,body);document.body.append(d);
   d.onclose=()=>{d.remove();end?.()};d.showModal();return body;
 }
 window.inbox346=()=>{
   const root=sheet('Reportes de errores'),token=token343();
   let state='open',offset=0;
   async function load(id){
     if(!root.isConnected||token!==token343()||session?.role!=='superadmin'){root.closest('dialog')?.close();return}
     root.replaceChildren(el('p','','Consultando…'));
     try{
       if(id)await call('resolve',{id,token});
       const {result:{items}}=await call('list',{state,offset,token});
       if(!root.isConnected||token!==token343())return;
       root.replaceChildren(btn(state==='open'?'Ver resueltos':'Ver pendientes',()=>{state=state==='open'?'done':'open';offset=0;load()}),btn('Actualizar',()=>load()));
       if(!items.length)root.append(el('p','','Sin reportes en esta página.'));
       for(const item of items.slice(0,25)){
         const row=el('article','hcSettingsCard tools346');
         row.append(el('strong','',item.area+' · '+item.id.slice(0,8)),el('small','',item.actor+' · '+new Date(item.created).toLocaleString()),el('div','',item.description));
         if(!item.resolved)row.append(btn('Marcar resuelto',()=>load(item.id)));root.append(row);
       }
       if(offset)root.append(btn('Anterior',()=>{offset-=25;load()}));
       if(items.length>25)root.append(btn('Siguiente',()=>{offset+=25;load()}));
     }catch(e){root.replaceChildren(el('p','',e.message),btn('Volver a consultar',()=>load()))}
   }
   load();
 };
 window.trial346=(form,msg,client)=>{
   const token=token343(),holder=el('section','hc289Full full345 tools346');
   holder.innerHTML='<label><input type="checkbox"> Usuario de prueba</label><div hidden><p>Usá datos ficticios. Acceso independiente con prueba/usuario para ensayar turnos. Sin acceso a instituciones, historias ni correo de verificación.</p><label>Usuario<input autocomplete="off" pattern="[a-zA-Z0-9._\\-]{1,64}" placeholder="Ej. ensayo01" required disabled></label></div>';
   const box=holder.querySelector('div'),c=holder.querySelector('input'),alias=box.querySelector('input');
   const was=[...form.elements].filter(x=>x.name&&!['password','role'].includes(x.name));
   const opts=was.map(x=>[x,x.required]),dni=form.elements.dni,pw=form.elements.password,mail=client?form.elements.username:form.elements.email;
   const intro=form.previousElementSibling, submit=form.querySelector('[type=submit]');
   const attrs=[dni,pw].map(x=>[x,['minlength','pattern','maxlength','placeholder'].map(k=>[k,x.getAttribute(k)])]);
   const hint=client?mail.closest('label').querySelector('small'):null;
   form.prepend(holder);
   c.onchange=()=>{
     const on=c.checked;box.hidden=alias.disabled=!on;msg.textContent='';
     if(intro?.matches('p'))intro.hidden=on;
     if(hint)hint.hidden=on;
     for(const [x,required] of opts)x.required=required&&!on;
     for(const [x,list] of attrs)for(const [k,v] of list)if(!on&&v!==null)x.setAttribute(k,v);else x.removeAttribute(k);
     if(on){dni.pattern='[0-9]+';dni.placeholder='Automático si lo dejás vacío';pw.placeholder='Contraseña de prueba';alias.focus()}
     for(const x of [form.elements.confirmedData,form.elements.confirmed,form.elements.repeat].filter(Boolean))x.closest('label').hidden=on;
   };
   form.addEventListener('submit',async e=>{
     if(!c.checked)return;
     e.preventDefault();e.stopImmediatePropagation();
     if(form.inert||token!==token343()||session?.role!=='superadmin')return;
     const fields=Object.fromEntries(new FormData(form));delete fields.password;delete fields.repeat;delete fields.signatureFile;
     if(client){fields.role='cliente';fields.email=mail.value}
     form.inert=true;msg.textContent='Creando usuario de prueba…';
     try{
      const {result}=await call('create',{token,alias:alias.value,doc:dni.value,password:pw.value,fields});
      pw.value='';msg.textContent='Cuenta de prueba creada. Ingresá con '+result.username+' · DNI '+result.doc;
      submit.disabled=true;form.addEventListener('input',()=>submit.disabled=false,{once:true});
     }catch(err){msg.textContent=err.message}finally{form.inert=false}
   },true);
 };
 window.demo346=async(alias,password)=>{
   const {account,trial}=await call('login',{alias,password});
   document.getElementById('loginPass').value='';hcLoginMessage('');
   const root=sheet('Prueba · '+account.name,()=>call('end',{trial}).catch(()=>{})),isClient=account.role==='cliente';
   const main=el('div'),status=el('p');status.role='status';
   root.append(el('p','','Agenda de ensayo · '+(roles343[account.role]||account.role)+' · Solo datos ficticios'),btn('Actualizar agenda',()=>load()),btn('Configuración · Reportar un error',()=>report346(main,trial)),status,main);
   async function load(task='agenda',args={}){
     if(main.inert)return;
     main.inert=true;status.textContent='Consultando…';
     try{
       const {result}=await call(task,{trial,...args});
       if(result.conflict){status.textContent='Turno ocupado. Elegí otro horario.';return}
       status.textContent='';main.replaceChildren();
       if(isClient&&result.workers?.length){
         const f=el('form','tools346');
         f.innerHTML='<label>Profesional de prueba<select></select></label><label>Fecha y hora<input type="datetime-local" required></label><button class="btn primary">Solicitar turno</button>';
         const select=f.querySelector('select');for(const w of result.workers)select.add(new Option(w,w));
         f.onsubmit=e=>{e.preventDefault();load('book',{alias:select.value,slot:new Date(f.querySelector('input').value).toISOString()})};
         main.append(f);
       }else if(isClient)main.append(el('p','','Falta crear un profesional de prueba.'));
       if(!result.agenda.length)main.append(el('p','','Sin turnos registrados.'));
       for(const b of result.agenda){
         const row=el('div','hcSettingsCard tools346',new Date(b.slot).toLocaleString()+' · '+(isClient?b.worker:b.client)+' · '+(b.accepted?'Confirmado':'Solicitado'));
         if(!isClient&&!b.accepted)row.append(btn('Confirmar',()=>load('accept',{id:b.id})));
         main.append(row);
       }
     }catch(e){status.textContent=e.message}finally{main.inert=false}
   }
   await load();
 };
})();
