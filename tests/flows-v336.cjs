const fs = require('node:fs');
const { chromium } = require('playwright');
const path = require('node:path');
const file = process.argv[2] || path.join(__dirname,'../index.html');
const html = fs.readFileSync(file,'utf8');
const url = 'https://hospitalito-audit.test/';
const widths = process.env.HOSPITALITO_QA_WIDTH ? [Number(process.env.HOSPITALITO_QA_WIDTH)] : [1280,390];
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});

try {
 for(const width of widths){
  const page=await browser.newPage({viewport:{width,height:900},timezoneId:width===390?'America/Argentina/Cordoba':'UTC',serviceWorkers:'block',isMobile:width<800,hasTouch:width<800});
  const errors=[];page.on("dialog",async d=>{console.log(d.message());await d.accept()});page.on("console",m=>{if(m.type()==="log")console.log(m.text())});page.on("pageerror",error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const req=route.request();if(req.url()===url)return route.fulfill({contentType:'text/html',body:html});
    if(req.url().startsWith(url+"fonts333/"))return route.fulfill({contentType:"font/woff2",path:path.join(__dirname,"..",new URL(req.url()).pathname)});
    let action;try{action=req.postDataJSON()?.action;}catch{}
    const result=action==='publicBranding'?{ok:true,settings:{programName:'Hospitalito'}}:action==='calendar'?{ok:true,days:[]}:action==='directory'?{ok:true,institutions:[],providers:[]}:{ok:true,documents:[],visits:[],appointments:[],reports:[],prescriptions:[],services:[],items:[]};
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
  });
  await page.goto(url);
  await page.waitForSelector('#loginPass',{timeout:8000});
  await page.evaluate(()=>{
    session={username:'qa',role:'medico',institutionId:'inst',name:'Profesional de prueba'};
    getCurrentUser=()=>({id:'qa',...session,active:true});
    saveJSON(LS.users,[getCurrentUser()]);saveJSON(LS.session,session);
    saveJSON(LS.patients,[{id:'p',dni:'00000001',lastName:'Paciente',firstNames:'Prueba',hc:'QA-1'}]);
    saveJSON(LS.beds,[{id:'UTI-1',area:'UTI',bed:'1',label:'UTI 1'}]);
    saveJSON(LS.registry,[{id:'a',patientId:'p',active:true,bedId:'UTI-1',admDateTime:isoNowLocalFull()}]);
    hcBackendConfigured=()=>false;hc270CheckScope=()=>{};hcBackendScheduleUrgentPush=()=>{};hcBackendMarkLocalSavedSoon=()=>{};
    const now=Date.now(),day=isoNowLocalFull().slice(0,10),inst=localStorage.getItem(LS.backendRegistryId)||'inst';
    localStorage.setItem('hc306.shift.'+inst+'.qa',JSON.stringify({id:'workshift:'+inst+':qa:'+day,kind:'work_shift',user:'qa',institutionDataId:inst,dateLocal:day,startDateTime:new Date(now-3600000).toISOString(),endDateTime:new Date(now+3600000).toISOString(),services:['UTI']}));
    selectedPatientId='p';medTab='ingreso';showAppByRole('medico');renderMed();
  });
  page.setDefaultTimeout(4500);
  const assert=require('node:assert/strict');
  const touch=width<800;
  const activate=b=>touch?b.tap():b.click();
  await page.waitForTimeout(500);
const old=html.includes('CURRENT_VERSION = 335');
const runId='SINTETICO-'+crypto.randomUUID();
const results=await page.evaluate(async id=>{
 const f=key=>document.getElementById(key);
 const p=getPatients()[0];p.os='Plan A';saveJSON(LS.patients,[p]);
 const a={id:'t',date:'2026-12-21',doctorId:'qa',time:'10:00',patientId:'p',os:'Plan A',dni:p.dni,lastName:p.lastName,firstNames:p.firstNames,status:'turno'};
 saveJSON(LS.appointments,[a,{...a,id:'other',time:'11:00'}]);
 session.role='administrativo';editingAppointmentId='t';
 f('apptDoctor').replaceChildren(new Option('QA','qa'));f('apptDoctor').value='qa';
 for(const [i,v] of Object.entries({apptDate:a.date,apptLastName:p.lastName,apptFirstNames:p.firstNames,apptDni:p.dni,apptOS:'Plan B'}))f(i).value=v;
 const snapshot=()=>JSON.stringify([getAppointments(),getPatients()]);
 const original=snapshot();
 const check=async t=>{f('apptTime').value=t;await saveAppointmentFromUI();return snapshot()===original};
 const occupied=await check('11:00'),missing=await check('');
 session.role='medico';return {occupied,missing};
},runId);
console.log(width,'H06 fully unchanged',results);
if(!old){
 assert(results.occupied&&results.missing);
 const probe=await page.evaluate(async id=>{
   const f=key=>document.getElementById(key);
   const cfg={timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone};
   cfg.ages=['2024-02-28','2024-02-29','2024-03-01','2023-02-28','2023-03-01'].map(d=>HCReview.age('2020-02-29',new Date(d+'T10:00:00')));
   cfg.newborn=HCReview.age('2026-04-03',new Date('2026-04-03T23:00'));
   cfg.search=['garcía ana','Ana Garcia','garcia','ANA','00.000.001','00000001'].every(q=>HCReview.search({lastName:'García',firstNames:'Ana',dni:'00000001'},q));
   cfg.invalid=['12,5','1.000','abc','50mL','−25','-25',''].every(x=>!HCReview.check({kind:'bal',pid:'p',values:{ingresos:x,egresos:''}}));
   const b={kind:'bal',pid:'p',values:{ingresos:'0',egresos:''}};
   cfg.zero=HCReview.check(b)&&b.values.ingresos===0&&b.values.egresos===null;
   cfg.vitals=['abc','120',''].every(x=>!HCReview.check({kind:'sv',pid:'p',values:{sat:x}}))&&HCReview.check({kind:'sv',pid:'p',values:{temp:'37,5'}});
   const now=Date.now(),at=t=>new Date(t).toISOString();
   const result={id,reportedBy:'QA',reportedAt:at(now),gas:{sampleType:'arterial',admissionId:'a',sampledAt:at(now-86400000)},resultRows:[{key:'po2',value:'80',unit:'mmHg'}]};
   const read=r=>HC336.latest([r],{id:'a'},now);
   cfg.expiry=!!read(result)&&!read({...result,gas:{...result.gas,sampledAt:at(now-86400001)}})&&!read({...result,gas:{...result.gas,sampleType:'venous'}})&&!read({...result,gas:{...result.gas,admissionId:'b'}})&&!read({...result,gas:null});
   medTab='evolucion';renderMed();f('btnNuevaEvo').click();f('chk_hemo_Estable').click();f('chk_hemo_Inestable').click();
   cfg.exclusive=!f('chk_hemo_Estable').checked&&f('chk_hemo_Inestable').checked;
   session.role='imagenologo';renderMed();f('btnNuevaEvo')?.click();
   cfg.readOnly=(!f('btnNuevaEvo')||!f('btnNuevaEvo').offsetHeight)&&!f('evoEditorWrap')?.offsetHeight;
   session.role='medico';medTab='epicrisis';
   saveJSON(LS.beds,[...getBeds(),{id:'UCO-1',area:'UCO',label:'UCO 1',bed:'1'}]);
   const ad=getRegistry();ad[0].dx='QA prueba';saveJSON(LS.registry,ad);
   const images=[{id:'i',study:'Archivo',admissionId:'a',files:[{name:'QA.pdf'}]}];
   saveJSON(LS.clinical,{p:{imageResults:images,ingresoFull:{data:{diag:'qa PRUEBA'}}}});
   cfg.dx=nrPatientAutoData('p').diagnoses==='QA prueba';
   const remote={id,title:'QA',text:'Texto de ensayo',date:at(now),admissionId:'a',patientId:'p',institutionId:'inst',published:false};
   cfg.distinct=HCReview.combine([{...images[0],clinicalStudyId:id}],[remote,{...remote,id:'z'},{...remote,id:'c',patientId:'x'}],'p','inst').length===2;
   hcGlobalCurrentInstitutionId=()=> 'inst';hcGlobalAuthToken=()=> 'simulated';
   window.hc289PortalApi=async(action)=>{if(action!=='clinicalStudyList')throw Error('No se autoriza publicación');return {reports:[remote,{...remote,id:'previous',admissionId:'b'},{...remote,id:'missing',admissionId:null}]}};
   renderMed();await new Promise(d=>setTimeout(d,80));
   cfg.episode=document.querySelectorAll('#studyList336 input:enabled').length===2&&document.querySelectorAll('#studyList336 input:disabled').length===2;
   const entry=document.querySelector('#studyList336 [data-epic-img^="report:"]:enabled');if(entry)entry.click();
   const dest=f('epicDestino');dest.value='Transferencia a Servicio UCO';dest.dispatchEvent(new Event('change'));f('epicTransferBed').value='UCO-1';
   f('btnSaveEpic').click();await new Promise(d=>setTimeout(d,20));
   const saved=getClinical().p.epicrisisFull;
   cfg.draft=!!(saved?.draft&&saved.fullText.includes('Texto de ensayo')&&getRegistry()[0].bedId==='UTI-1');
   return cfg;
 },runId);
 console.log(width,'audit',probe,errors);
 assert.deepEqual(probe.ages,[3,4,4,2,3]);assert.equal(probe.newborn,0);
 for(const key of Object.keys(probe).slice(3))assert(probe[key],key);
}
assert.deepEqual(errors,[]);
  console.log('errors',errors);await page.close();
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
