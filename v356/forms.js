(()=>{
 const send=x=>parent.postMessage(x,'*');
 let active=false,loading=false,dirty=false;
 function mount({user,role,chart,body,name,tab}){
  loading=true;
  session={username:user,role,institutionId:'ensayo',name:'Prueba '+user};
  const actor={id:user,...session,active:true};
  getCurrentUser=()=>actor;
  saveJSON(LS.session,session);saveJSON(LS.users,[actor]);saveJSON(LS.inst,{line1:name,line2:'Ensayo sin valor asistencial',line3:'Solo datos ficticios'});
  const now=isoNowLocalFull(),i=chart.slice(-1),bed='UTI-'+i;
  saveJSON(LS.patients,[{id:chart,firstNames:'Ensayo '+i,lastName:'Ficticio',hc:'QA-'+i,dni:'0000000'+i}]);
  saveJSON(LS.beds,[{id:bed,area:'UTI',bed:i,label:'UTI '+i}]);
  saveJSON(LS.registry,[{id:'internacion-'+i,patientId:chart,active:true,bedId:bed,admDateTime:now.slice(0,10)+'T00:00:00'}]);
  saveJSON(LS.clinical,{[chart]:body});
  hcBackendConfigured=()=>false;hcBackendScheduleUrgentPush=()=>{};hcBackendMarkLocalSavedSoon=()=>{};
  const inst=localStorage.getItem(LS.backendRegistryId)||'ensayo',day=now.slice(0,10);
  localStorage.setItem('hc306.shift.'+inst+'.'+user,JSON.stringify({id:'workshift:'+inst+':'+user+':'+day,kind:'work_shift',user,institutionDataId:inst,dateLocal:day,startDateTime:new Date(Date.now()-3600000).toISOString(),endDateTime:new Date(Date.now()+3600000).toISOString(),services:['UTI']}));
  selectedPatientId=chart;medTab=tab||({enfermero:'informes_enfermeria',bioquimico:'laboratorio',microbiologo:'micro',imagenologo:'imagenes',nutricionista:'nutricion',hemoterapia:'hemoterapia',kinesiologo:'kinesiologia'}[role]||'ingreso');
  showAppByRole(role);renderMed();
  const originalToast=toast;
  toast=(text,...args)=>originalToast(/guardad|registrad/i.test(text)?'Borrador listo. Confirmá en la barra superior del ensayo.':text,...args);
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
