function episodeLabel(e){
 return 'HC QA-'+e.hc+' · Int. '+e.number+' · '+e.bed+(e.ended?' · Alta':'')
}
function episodePeriod(e){
 const date=t=>new Date(t).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'});
 return date(e.admitted)+(e.ended?' a '+date(e.ended):' · En curso')
}
function board358(r,api,refresh,notice){
 const $=id=>document.getElementById(id);
 const select=$('case'),local=r.state.side==='local';
 const key=JSON.stringify([r.roster,r.users,local,r.state.writable]);
 if(select.dataset.key===key)return;
 select.dataset.key=key;
 const current=select.value;
 const row=episodeLabel;
 select.replaceChildren(new Option('Paciente nuevo · Crear historia',''),...r.roster.map(e=>new Option(row(e),e.chart)));
 if(r.roster.some(e=>e.chart===current))select.value=current;
 $('userList').replaceChildren();
 const make=(node,text,fn)=>{
  const btn=document.createElement('button');btn.textContent=text;btn.type='button';btn.onclick=fn;
  btn.disabled=!local||!r.state.writable;node.append(btn);return btn
 };
 async function send(cmd){
  const buttons=[...document.querySelectorAll('#board button,#userList button')];
  buttons.forEach(b=>b.disabled=true);
  try{
   const data=await api('manage',cmd);
   select.dataset.key='';
   notice('Cambio confirmado en la sede. Consultá el estado del enlace para verificar la réplica.',true);
   await refresh();
   if(['admit','readmit'].includes(cmd.patch.op)){select.value=data.id;select.onchange()}
  }catch(e){
   notice(e.status===409?'La cama o el último episodio cambió. Revisá el estado actual.':'Sin confirmación. Verificá el estado antes de repetir.');
   select.dataset.key='';await refresh()
  }
 }
 for(const user of r.users.filter(n=>n!==r.user))make($('userList'),'Suspender '+user,()=>{
  if(confirm('¿Suspender a '+user+' en la sede y en la réplica al sincronizar?'))send({id:crypto.randomUUID(),chart:'staff',base:0,patch:{op:'disable',user}})
 });
 select.onchange=()=>render(false);
 function render(returning){
  const e=r.roster.find(x=>x.chart===select.value),bed=$('bed'),checks=$('team'),actions=$('actions');
  const latest=e&&r.roster.find(x=>x.hc===e.hc&&x.number>e.number);
  const locked=!local||!!e?.ended&&!returning;
  $('identity').textContent=e?(returning?'Reingreso de HC QA-'+e.hc+' · Elegí cama y equipo. La nueva internación empieza sin indicaciones.':row(e)+' · '+episodePeriod(e)):'Para un reingreso, elegí la última internación cerrada del paciente.';
  $('verify').hidden=!returning;$('code').value='';
  const occupied=r.roster.filter(x=>!x.ended).map(x=>x.bed);
  bed.replaceChildren(...r.beds.filter(b=>(!returning&&b===e?.bed)||!occupied.includes(b)).map(b=>new Option(b,b)));
  if(e&&!returning)bed.value=e.bed;
  bed.disabled=locked;
  checks.replaceChildren();actions.replaceChildren();
  for(const user of r.users.filter(n=>n!==r.user)){
   const label=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=user;
   c.checked=!returning&&!!e?.team.includes(user);c.disabled=locked;label.append(c,document.createTextNode(user));checks.append(label)
  }
  if(!local)return;
  if(e?.ended&&!returning){
   if(latest)make(actions,'Ver última internación · '+latest.number,()=>{select.value=latest.chart;render(false)});
   else make(actions,'Reingresar paciente',()=>{render(true);$('code').focus()});
   return
  }
  const commit=op=>{
   const id=crypto.randomUUID(),patch={op};
   if(['assign','admit','readmit'].includes(op)){
    patch.team=[...checks.querySelectorAll(':checked')].map(x=>x.value);
    if(!patch.team.length)return notice('Seleccioná al menos un integrante del equipo.')
   }
   if(['admit','readmit','transfer'].includes(op)){
    if(!bed.value||!returning&&bed.value===e?.bed)return notice('Elegí una cama libre.');
    patch.bed=bed.value
   }
   if(op==='discharge'&&!confirm('¿Cerrar la internación de '+row(e)+'? Quedará en lectura.'))return;
   if(returning){
    if($('code').value.trim()!==String(e.hc))return notice('El número de historia no coincide. Revisá el paciente seleccionado.');
    patch.hc=e.hc;patch.previous=e.chart;
    if(!confirm('¿Reingresar a HC QA-'+e.hc+' en '+bed.value+' con el equipo elegido?'))return
   }
   send({id,chart:returning?id:e?.chart||id,base:returning?0:e?.rev||0,patch})
  };
  if(returning){
   make(actions,'Confirmar reingreso',()=>commit('readmit'));
   make(actions,'Cancelar',()=>render(false)).className='back'
  }else if(!e)make(actions,'Internar',()=>commit('admit'));
  else{
   make(actions,'Guardar equipo',()=>commit('assign'));
   make(actions,'Trasladar',()=>commit('transfer'));
   make(actions,'Dar de alta',()=>commit('discharge')).className='red'
  }
 };
 select.onchange()
}
