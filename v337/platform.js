 let tests337=false;
 const bar337=document.querySelector('.hc304Mainbar');
 function align337(){
   if(!bar337||!page.classList.contains('show'))return;
   const h=Math.ceil(bar337.getBoundingClientRect().bottom);
   if(h>0)page.style.setProperty('--bar337',h+'px')
 }
 if(bar337)new ResizeObserver(align337).observe(bar337);
 function tools337(){
   if(!valid())return;
   const d=document.createElement('dialog');d.className='h337 menu337';d.setAttribute('aria-label','Gestión');
   d.innerHTML='<button type="button" class="exit" aria-label="Cerrar">×</button><h2>Gestión</h2>';
   const opts=[
    ['Cuentas y cobros',()=>q('[data-money]').click()],
    ['Administración técnica',technical],
    ['Telemedicina y cobros',()=>document.getElementById('hc292AdminTop')?.click()],
    ['Portal de pacientes',()=>document.getElementById('hc289ManagePortal')?.click()],
    ['Mi actividad',()=>window.HC337.activity()]
   ];
   for(const [label,fn] of opts){
     const b=document.createElement('button');b.type='button';b.textContent=label;
     b.onclick=()=>{d.close();if(valid())fn()};d.append(b)
   }
   d.querySelector('.exit').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal()
 }
 const sample337=x=>kind==='institution'&&(/^(?:__test283_|hc284-)[a-f0-9-]+$/i.test(x.id)&&/^Prueba (?:privada v284|aislada v283)\b/i.test(x.name));
 function drawList(){
   if(!valid())return;
   const all=clients(),num=all.filter(sample337).length;
   const items=all.filter(x=>(!num||sample337(x)===tests337)&&(x.name+' '+x.id+' '+(x.c?.payload.customer?.contact||'')).toLowerCase().includes(search.trim().toLowerCase()));
   q('[data-total]').textContent=items.length+(tests337&&num?' de prueba':items.length===1?' resultado':' resultados');
   const toggle=q('[data-tests]');toggle.hidden=!num;
   toggle.textContent=tests337?'Volver a instituciones':'Ver pruebas ('+num+')';
   toggle.onclick=()=>{tests337=!tests337;search='';q('input').value='';drawList()};
   const list=q('[data-list]');
   list.innerHTML=items.map(({c,id,name},i)=>{
     const p=c?.payload,account=data.accounts.find(a=>a.id===c?.account_id);
     const title=String(name||id||'Sin nombre');
     const clean=sample337({id,name})?title.replace(/(?:hc284-|__test283_)[a-f0-9-]+$/i,'').trim():title;
     const ref=String(id||'');
     const shown=ref.length>28?ref.slice(0,9)+'…'+ref.slice(-6):ref;
     const info=(ref&&ref!==clean?'<small title="'+esc(ref)+'">'+esc(shown)+(c?.institution_id&&c.username?' · Institucional':'')+'</small>':'');
     return '<div class="customer335"><div><strong>'+esc(clean)+'</strong>'+info+'</div>'+
       '<div><b class="state335" data-state="'+esc(c?.state)+'">'+esc(c?labels[c.state]||'Revisar':'Sin contrato')+'</b>'+(c?'<small>'+esc(p?.autoRestrict?'Control automático':'Control manual')+'</small>':'')+'</div>'+
       '<div>'+esc(p?.amountCents?money(p.amountCents)+' / mes':'Sin tarifa')+'<small>'+esc(p?.trialEnd?'Fin de prueba '+day(p.trialEnd):'Prueba configurable')+'</small></div>'+
       '<div>'+esc(account?.payload.label||'Sin cuenta')+'<small>'+esc(p?.enabled&&data.settings.collectionEnabled?'Cobro habilitado':'Sin cobros')+'</small></div>'+
       '<button type="button" class="btn" data-open="'+i+'">'+(c?'Ver ficha':'Configurar')+'</button></div>';
   }).join('')||'<p>'+esc(search?'Sin coincidencias.':tests337?'No hay cuentas de prueba.':'Todavía no hay clientes en esta categoría.')+'</p>';
   list.querySelectorAll('button').forEach(b=>b.onclick=()=>edit(items[b.dataset.open]));
 }
 function main(){
   if(!valid())return;
   current=null;page.scrollTop=0;align337();
   host.innerHTML='<header class="head337"><h2>Clientes y servicios</h2><div class="act337">'+
   '<button type="button" class="btn wide337" data-money>Cuentas y cobros</button><button type="button" class="btn wide337" data-admin>Administración técnica</button>'+
   '<button type="button" class="btn short337" data-tools>Gestión ▾</button><button type="button" class="btn" data-reload title="Actualizar" aria-label="Actualizar"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11A8 8 0 1 0 18 18M20 5v6h-6"/></svg></button></div>'+
   '<small>'+esc(data.settings.collectionEnabled?'Cobros por acuerdo':'Cobros desactivados')+' · Prueba de '+esc(data.settings.defaultTrialDays)+' días</small></header>'+
   '<nav aria-label="Clientes">'+Object.entries(kinds).map(([k,title])=>'<button type="button" class="btn" data-kind="'+k+'" aria-pressed="'+(kind===k)+'">'+title+'</button>').join('')+'</nav>'+
   '<div class="search335"><input type="search" aria-label="Buscar clientes" placeholder="Buscar clientes" value="'+esc(search)+'">'+
   '<button class="btn primary" data-new aria-label="'+(kind==='institution'?'Registrar institución':'Nuevo cliente')+'"><span class="wide337">'+(kind==='institution'?'Registrar institución':'Nuevo cliente')+'</span><span class="short337">'+(kind==='institution'?'Registrar':'Nuevo')+'</span></button></div><div class="list337"><span role="status" data-total></span><button type="button" data-tests hidden></button></div><div data-list></div>';
   q('[data-tools]').onclick=tools337;
