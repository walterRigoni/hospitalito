(()=>{
 'use strict';
 const page=document.getElementById('hc231PlatformPage');
 if(!page)return;
 const kinds={institution:'Instituciones',professional:'Profesionales',patient:'Pacientes y tutores',merchant:'Comerciantes'};
 const labels={suspended:'Suspendido manualmente',overdue:'Suspendido por mora',due:'Saldo vencido',trial:'En prueba',free:'Activo sin cobro',active:'Activo'};
 const esc=x=>escHTML(String(x??''));
 const money=cents=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS'}).format(cents/100);
 const day=v=>new Date(v).toLocaleDateString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'});
 const dt=t=>new Date(t).toISOString().slice(0,10);
 const add=(t,n)=>new Date(Date.parse(t)+n*86400000).toISOString();
 const today=()=>dt(Date.now()-10800000);
 const host=document.createElement('section');host.id='customers335';page.prepend(host);
 const q=s=>host.querySelector(s);
 let data,owner,seq=0,kind='institution',search='',current=null;
 const who=()=>session?.role==='superadmin'&&page.classList.contains('show')?session.username:null;
 const valid=()=>who()&&owner===who()&&!window.hc280Locked;
 const kindOf=c=>c.payload.customer?.kind||(c.username?'professional':'institution');
 const partner=c=>c.payload.customer?.name||data.institutions.find(i=>i.id===c.institution_id)?.name||c.username||c.payload.title;
 function clients(){
   const list=data.contracts.filter(c=>kindOf(c)===kind);
   const people=kind==='institution'?data.institutions.map(i=>({id:i.id,name:i.display_name||i.name})):data.users.filter(u=>kind==='patient'?u.default_role==='cliente':kind==='professional'?/^(medico|enfermero|bioquimico|farmaceutico|imagenologo|nutricionista|kinesiologo|microbiologo|hemoterapia)$/.test(u.default_role):false).map(u=>({id:u.username,name:u.name||u.username,email:u.email}));
   return [...list.map(c=>({c,name:partner(c),id:c.username||c.institution_id||c.payload.customer?.reference})),...people.filter(p=>!list.some(c=>kind==='institution'?c.institution_id===p.id:!c.institution_id&&c.username===p.id))];
 }
 function drawList(){
   if(!valid())return;
   const items=clients().filter(x=>(x.name+' '+x.id+' '+(x.c?.payload.customer?.contact||'')).toLowerCase().includes(search.toLowerCase()));
   const list=q('[data-list]');
   list.innerHTML=items.map(({c,id,name},i)=>{
     const p=c?.payload,account=data.accounts.find(a=>a.id===c?.account_id);
     return '<div class="customer335"><div><strong>'+esc(name)+'</strong><small>'+esc(id)+(c?.institution_id&&c.username?' · Institucional':'')+'</small></div>'+
       '<div><b class="state335" data-state="'+esc(c?.state)+'">'+esc(c?labels[c.state]||'Revisar':'Sin contrato')+'</b><small>'+esc(p?.autoRestrict?'Automático':'Manual')+'</small></div>'+
       '<div>'+esc(p?.amountCents?money(p.amountCents)+' / mes':'Sin tarifa')+'<small>'+esc(p?'Fin de prueba '+day(p.trialEnd):'Prueba configurable')+'</small></div>'+
       '<div>'+esc(account?.payload.label||'Sin cuenta')+'<small>'+esc(p?.enabled&&data.settings.collectionEnabled?'Cobro habilitado':'Sin cobros')+'</small></div>'+
       '<button type="button" class="btn" data-open="'+i+'">'+(c?'Ver ficha':'Configurar')+'</button></div>';
   }).join('')||'<p>'+esc(search?'Sin coincidencias.':'Todavía no hay clientes en esta categoría.')+'</p>';
   list.querySelectorAll('button').forEach(b=>b.onclick=()=>edit(items[b.dataset.open]));
 }
 function main(){
   if(!valid())return;
   current=null;
   host.innerHTML='<header><div><h2>Clientes y servicios</h2><span>'+esc(data.settings.collectionEnabled?'Cobros habilitados por acuerdo':'Cobros desactivados')+' · Prueba inicial de '+esc(data.settings.defaultTrialDays)+' días</span></div>'+
   '<button type="button" class="btn" data-money>Cuentas y cobros</button><button type="button" class="btn" data-reload>Actualizar</button><button type="button" class="btn" data-admin>Administración técnica</button></header>'+
   '<nav>'+Object.entries(kinds).map(([k,title])=>'<button type="button" class="btn" data-kind="'+k+'" aria-pressed="'+(kind===k)+'">'+title+'</button>').join('')+'</nav>'+
   '<div class="search335"><input type="search" aria-label="Buscar clientes" placeholder="Buscar por nombre, identificador o contacto" value="'+esc(search)+'">'+
   '<button class="btn primary" data-new>'+(kind==='institution'?'Registrar institución':'Nuevo cliente')+'</button></div><div data-list></div>';
   q('[data-admin]').onclick=technical;q('[data-reload]').onclick=load;
   q('[data-money]').onclick=()=>{window.hc284OpenFinance();watchFinance()};
   q('[data-new]').onclick=()=>{if(kind==='institution'){technical();document.getElementById('hc231NewInstName')?.focus()}else edit({})};
   q('input').oninput=e=>{search=e.target.value;drawList()};
   host.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{kind=b.dataset.kind;search='';main()});drawList();
 }
 function watchFinance(){
   const watch=new MutationObserver(()=>{if(!document.getElementById('hc284Finance')){watch.disconnect();if(valid()&&!current)load()}});
   watch.observe(document.body,{childList:true});
 }
 function technical(){
   page.classList.add('tech335');
   host.innerHTML='<button type="button" class="btn" data-back>← Clientes y servicios</button>';
   q('button').onclick=load;page.scrollTop=0;
 }
 function edit(item){
   const {c,name,id,email}=item;
   if(!valid())return;
   if(c?.institution_id&&c.username){window.hc284OpenFinance();watchFinance();return}
   current=item;
   const p=c?.payload||{},x=p.customer||{},trial=p.trialDays??data.settings.defaultTrialDays,start=dt(p.trialStart||today());
   const inst=kind==='institution',blocked=['overdue','suspended'].includes(c?.state);
   const field=(label,key,val='',attrs='')=>'<label>'+label+'<input name="'+key+'" value="'+esc(val)+'" '+attrs+'></label>';
   const text=(label,key,val='',max=6000)=>'<label class="all335">'+label+'<textarea data-verbatim data-hc320-plain name="'+key+'" rows="3" maxlength="'+max+'">'+esc(val)+'</textarea></label>';
   host.innerHTML='<header><button type="button" class="btn" data-back aria-label="Volver a clientes">←</button><div><h2>'+esc(name||'Nuevo cliente')+'</h2>'+kinds[kind]+' · '+esc(labels[c?.state]||'Alta')+'</div></header>'+
   '<form data-verbatim><fieldset><legend>Datos del cliente</legend>'+
   field('Nombre o razón social','name',name,'required maxlength="180"')+
   (inst?field('Institución','site',id,'readonly'):field('Usuario vinculado','user',c?.username||(c?'':id),c?.username||id&&!c?'readonly':'list="users335" maxlength="180"')+'<datalist id="users335">'+data.users.map(u=>'<option value="'+esc(u.username)+'">'+esc(u.name)+'</option>').join('')+'</datalist>')+
   field('Identificador comercial / CUIT','reference',x.reference,'maxlength="100"')+field('Contacto o responsable','contact',x.contact||email,'maxlength="300"')+field('Domicilio','address',x.address,'maxlength="250"')+
   (kind==='merchant'?text('Servicios y productos ofrecidos','offer',x.offer,1500):'')+'</fieldset>'+
   '<fieldset><legend>Contrato y tarifa</legend>'+field('Nombre del acuerdo','title',p.title||'Servicio Hospitalito','required maxlength="200"')+
   field('Tarifa mensual (ARS)','amount',(p.amountCents||0)/100,'type="number" min="0" step="0.01" required')+
   field('Inicio de prueba','start',start,'type="date" required')+field('Días sin cargo','trial',trial,'type="number" min="0" max="3650" required')+
   '<label>Cuenta receptora<select name="account"><option value="">Sin vincular</option>'+data.accounts.map(a=>'<option value="'+esc(a.id)+'" '+(a.id===c?.account_id?'selected':'')+'>'+esc(a.payload.label+' · '+(a.payload.alias||a.payload.beneficiary||a.payload.provider)+(a.payload.active?'':' · inactiva'))+'</option>').join('')+'</select></label>'+
   text('Condiciones o referencia del contrato','notes',p.notes)+'<label class="all335"><input type="checkbox" name="enabled" '+(p.enabled?'checked':'')+'> Habilitar liquidaciones al finalizar la prueba</label><output class="all335"></output></fieldset>'+
   '<fieldset class="all335"><legend>Estado del servicio</legend><label>Servicio<select name="state"><option value="active">Activo</option><option value="read_only" '+(p.serviceState==='read_only'?'selected':'')+'>Suspender manualmente</option></select></label>'+
   '<label>Falta de pago<select name="mode"><option value="manual">Control manual</option><option value="auto" '+(p.autoRestrict?'selected':'')+'>Suspender y reactivar automáticamente</option></select></label>'+
   field('Días de gracia','grace',p.graceDays??7,'type="number" min="0" max="365" required')+
   '<p class="all335">'+(inst?'En suspensión, la historia queda en modo consulta.':kind==='merchant'?'La ficha registra la habilitación comercial y la oferta.':'La suspensión afecta a nuevas reservas del usuario vinculado. Se conservan los turnos y el acceso a los informes.')+
   ' La suspensión automática se levanta cuando se cancela el saldo vencido. La suspensión manual se mantiene hasta que la cambies.</p></fieldset>'+
   '<footer class="all335"><span role="status"></span>'+(c?'<button type="button" class="btn" data-switch>'+(blocked?'Reactivar':'Suspender')+'</button>':'')+'<button type="submit" class="btn primary">Guardar ficha</button></footer></form>';
   page.scrollTop=0;
   const form=q('form'),f=form.elements,status=q('[role=status]');
   let dirty=false,saving=false;
   q('[data-back]').onclick=()=>{if(!saving&&(!dirty||confirm('¿Descartar los cambios de esta ficha?')))main()};
   const refresh=()=>{
     const end=f.start.value&&Number(f.trial.value)<=3650&&Number(f.trial.value)>=0?day(add(f.start.value+'T03:00:00Z',Number(f.trial.value))):'—';
     q('output').textContent='Fin de prueba '+end+(!data.settings.collectionEnabled?' · Cobro general desactivado':f.enabled.checked?' · Luego se generarán liquidaciones mensuales':' · Cobro individual desactivado');
   };
   form.oninput=()=>{dirty=true;refresh()};refresh();
   if(c)q('[data-switch]').onclick=()=>{
     f.state.value=blocked?'active':'read_only';if(c.state==='overdue')f.mode.value='manual';dirty=true;
     status.textContent=(c.state==='overdue'?'Se pasará a control manual. ':'')+'Confirmá con Guardar ficha.';
   };
   form.onsubmit=async e=>{
     e.preventDefault();if(saving||!valid())return;
     const amount=Number(f.amount.value),user=f.user?.value.trim()||'',startDate=f.start.value===start&&p.trialStart?p.trialStart:f.start.value+'T03:00:00Z';
     const payload={trialDays:Number(f.trial.value),trialStart:startDate,amountCents:Math.round(amount*100),title:f.title.value,notes:f.notes.value,enabled:f.enabled.checked,autoRestrict:f.mode.value==='auto',graceDays:Number(f.grace.value),serviceState:f.state.value};
     if(!inst&&!user&&!f.reference.value.trim()){status.textContent='Completá el identificador o vinculá un usuario.';return}
     if(payload.enabled&&(!amount||!f.account.value||!f.notes.value.trim())){status.textContent='Faltan la tarifa, la cuenta o las condiciones del acuerdo.';return}
     const summary=[f.name.value,payload.serviceState==='active'?'Servicio habilitado':'Suspensión manual',payload.autoRestrict?'Control automático por mora':'Control manual',payload.enabled?money(payload.amountCents)+' / mes desde '+day(add(startDate,payload.trialDays*1)):'Sin cobro'].join(' · ');
     if(!confirm(summary+(payload.enabled&&Date.parse(add(startDate,payload.trialDays))<Date.now()?'\nSe incluirán períodos vencidos desde el fin de la prueba.':'')+'\n¿Guardar estos cambios?'))return;
     const body={id:c?.id,revision:c?.revision,institutionId:inst?id:null,username:user,accountId:f.account.value,customer:{kind,name:f.name.value,reference:f.reference.value,contact:f.contact.value,address:f.address.value,offer:f.offer?.value||''},payload};
     saving=true;form.inert=true;status.textContent='Guardando…';
     try{
       await window.hc284FinanceRequest('saveClient',body);
       if(valid()&&current===item){HC335.sound('saved');await load()}
     }catch(err){status.textContent=err.message+' Revisá la lista antes de reintentar.'}
     finally{saving=false;form.inert=false}
   };
 }
 async function load(){
   const ticket=++seq;owner=who();current=null;if(!valid())return;
   page.classList.remove('tech335');
   host.innerHTML='<p role="status">Actualizando clientes…</p><button type="button" class="btn">Administración técnica</button>';
   q('button').onclick=()=>{seq++;technical()};
   try{
     const result=await window.hc284FinanceRequest('overview');
     if(ticket!==seq||!valid())return;
     if(!result.global||!result.settings)throw Error('No se pudo verificar el permiso de administración.');
     data=result;main();
   }catch(err){
     if(ticket!==seq||!valid())return;
     q('p').textContent='No se pudo cargar la lista. '+err.message;
     const b=document.createElement('button');b.className='btn';b.textContent='Reintentar';host.append(b);b.onclick=load;
   }
 }
 function sync(){
   const id=who();page.setAttribute('aria-hidden',String(!id));
   if(!id){owner=data=current=null;search='';seq++;host.replaceChildren()}
   else if(id!==owner)load();
 }
 new MutationObserver(sync).observe(page,{attributes:true,attributeFilter:['class']});sync();
})();
