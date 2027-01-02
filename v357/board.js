function board357(r,api,refresh,notice){
 const $=id=>document.getElementById(id);
 const select=$('case'),local=r.state.side==='local';
 const key=JSON.stringify([r.roster,r.users,local,r.state.writable]);
 if(select.dataset.key===key)return;
 select.dataset.key=key;
 const current=select.value;
 const row=e=>'Ensayo '+e.number+' · '+e.bed+(e.ended?' · Alta':'');
 select.replaceChildren(new Option('Nueva internación de prueba',''),...r.roster.map(e=>new Option(row(e),e.chart)));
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
   if(cmd.patch.op==='admit'){select.value=data.id;select.onchange()}
  }catch(e){
   notice(e.status===409?'La cama o la internación cambió. Revisá el estado actual.':'Sin confirmación. Verificá el estado antes de repetir.');
   select.dataset.key='';await refresh()
  }
 }
 for(const user of r.users.filter(n=>n!==r.user))make($('userList'),'Suspender '+user,()=>{
  if(confirm('¿Suspender a '+user+' en la sede y en la réplica al sincronizar?'))send({id:crypto.randomUUID(),chart:'staff',base:0,patch:{op:'disable',user}})
 });
 select.onchange=()=>{
  const e=r.roster.find(x=>x.chart===select.value),bed=$('bed'),checks=$('team'),actions=$('actions');
  const occupied=r.roster.filter(x=>!x.ended).map(x=>x.bed);
  bed.replaceChildren(...r.beds.filter(b=>b===e?.bed||!occupied.includes(b)).map(b=>new Option(b,b)));
  if(e)bed.value=e.bed;
  bed.disabled=!local||!!e?.ended;
  checks.replaceChildren();actions.replaceChildren();
  for(const user of r.users.filter(n=>n!==r.user)){
   const label=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=user;
   c.checked=e?.team.includes(user)||false;c.disabled=!local||!!e?.ended;label.append(c,document.createTextNode(user));checks.append(label)
  }
  if(!local||e?.ended)return;
  const commit=op=>{
   const id=crypto.randomUUID(),patch={op};
   if(['assign','admit'].includes(op)){
    patch.team=[...checks.querySelectorAll(':checked')].map(x=>x.value);
    if(!patch.team.length)return notice('Seleccioná al menos un integrante del equipo.')
   }
   if(['admit','transfer'].includes(op)){
    if(!bed.value||bed.value===e?.bed)return notice('Elegí una cama libre.');
    patch.bed=bed.value
   }
   if(op==='discharge'&&!confirm('¿Cerrar la internación de '+row(e)+'? Quedará en lectura.'))return;
   send({id,chart:e?.chart||id,base:e?.rev||0,patch})
  };
  if(!e)make(actions,'Internar',()=>commit('admit'));
  else{
   make(actions,'Guardar equipo',()=>commit('assign'));
   make(actions,'Trasladar',()=>commit('transfer'));
   make(actions,'Dar de alta',()=>commit('discharge')).className='red'
  }
 };
 select.onchange()
}
