(()=>{
 const send=x=>parent.postMessage(x,'*');
 let active=false,loading=false,dirty=false;
 function mount({user,role,chart,body,name,tab,episode}){
  loading=true;
  session={username:user,role,institutionId:'ensayo',name:'Prueba '+user};
  const actor={id:user,...session,active:true};
  getCurrentUser=()=>actor;
  saveJSON(LS.session,session);saveJSON(LS.users,[actor]);saveJSON(LS.inst,{line1:name,line2:'Ensayo sin valor asistencial',line3:'Solo datos ficticios'});
  const now=isoNowLocalFull(),i=episode.hc,bed=episode.bed;
  saveJSON(LS.patients,[{id:chart,firstNames:'Ensayo '+i,lastName:'Ficticio',hc:'QA-'+i,dni:String(i).padStart(8,'0')}]);
  saveJSON(LS.beds,[{id:bed,area:bed.split('-')[0],bed:bed.split('-')[1],label:bed.replace('-',' ')}]);
  saveJSON(LS.registry,[{id:'internacion-'+episode.number,patientId:chart,active:true,bedId:bed,admDateTime:new Date(episode.admitted-new Date(episode.admitted).getTimezoneOffset()*60000).toISOString().slice(0,19)}]);
  saveJSON(LS.clinical,{[chart]:body});
  hcBackendConfigured=()=>false;hcBackendScheduleUrgentPush=()=>{};hcBackendMarkLocalSavedSoon=()=>{};
  const inst=localStorage.getItem(LS.backendRegistryId)||'ensayo',day=now.slice(0,10);
  localStorage.setItem('hc306.shift.'+inst+'.'+user,JSON.stringify({id:'workshift:'+inst+':'+user+':'+day,kind:'work_shift',user,institutionDataId:inst,dateLocal:day,startDateTime:new Date(Date.now()-3600000).toISOString(),endDateTime:new Date(Date.now()+3600000).toISOString(),services:[bed.split('-')[0]]}));
  selectedPatientId=chart;medTab=tab||({enfermero:'informes_enfermeria',bioquimico:'laboratorio',microbiologo:'micro',imagenologo:'imagenes',nutricionista:'nutricion',hemoterapia:'hemoterapia',kinesiologo:'kinesiologia'}[role]||'ingreso');
  showAppByRole(role);renderMed();
  const originalToast=toast;
  toast=(text,...args)=>originalToast(/guardad|registrad/i.test(text)?'Borrador listo. Confirmá en la barra superior del ensayo.':text,...args);
  if(episode.ended||role==='observador'){
   const freeze=()=>{
    for(const n of document.querySelectorAll('input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[contenteditable=true]')){
     if(n.isContentEditable)n.contentEditable='false';else n.disabled=true
    }
   };
   freeze();new MutationObserver(freeze).observe(document.body,{childList:true,subtree:true});
   document.addEventListener('click',e=>{
    if(e.target.closest('button')&&!e.target.closest('#medTabs,[data-medtab],[data-tab]')){
     e.stopImmediatePropagation();e.preventDefault();originalToast('Solo consulta')
    }
   },true)
  }
  active=true;dirty=false;loading=false;
  send({type:'ready',chart,tab:medTab})
 }
 const post=()=>{if(active&&!loading)send({type:'data',body:getClinical()[selectedPatientId],chart:selectedPatientId,tab:medTab})};
 const write=hcSafeSetJSON;
 hcSafeSetJSON=function(key,...args){
  const r=write.call(this,key,...args);
  if(key===LS.clinical&&active&&!loading&&r)queueMicrotask(post);
  return r
 };
 document.addEventListener('input',()=>{if(active&&!dirty){dirty=true;send({type:'editing'})}},true);
 window.addEventListener('message',e=>{
  if(e.source!==parent)return;
  if(e.data?.type==='start'&&!active)try{mount(e.data)}catch(err){console.error(err);send({type:'error'})}
  if(e.data?.type==='take')post();
  if(e.data?.type==='saved')dirty=false
 });
 const style=document.createElement('style');
 style.textContent='#hc270PatientSearch,#btnLogout,.hc306SyncStatus,#hc336Status,#hc336Sync,.hc336Sync,#hc354Server,input[type=file],#hc270OtherInstitutions{display:none!important}';
 document.head.append(style);
 window.addEventListener('load',()=>send({type:'boot'}))
})();
