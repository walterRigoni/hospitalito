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
 const assert=require('node:assert/strict'), reports=[];
 async function setup(role){const width=1280;
  const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block',isMobile:width<800,hasTouch:width<800});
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
  await page.exposeFunction('qaReports',(action,body)=>{
   if(action==='clinicalStudyList')return {reports};
   assert.equal(action,'clinicalStudySave');assert.equal(body.published,false);
   assert.equal(body.patientId,'p');assert.equal(body.admissionId,'a');
   reports.push({id:body.requestId,title:body.title,text:body.report,date:new Date().toISOString(),patientId:'p',institutionId:'inst',admissionId:'a',published:false});
   return {ok:true,report:reports.at(-1)};
  });
  async function init(){

  await page.evaluate(role=>{
    session={username:role,role,institutionId:'inst',name:'Profesional de prueba'};
    getCurrentUser=()=>({id:'qa',...session,active:true});
    saveJSON(LS.users,[getCurrentUser()]);saveJSON(LS.session,session);
    saveJSON(LS.patients,[{id:'p',dni:'00000001',lastName:'Paciente',firstNames:'Prueba',hc:'QA-1'}]);
    saveJSON(LS.beds,[{id:'UTI-1',area:'UTI',bed:'1',label:'UTI 1'}]);
    saveJSON(LS.registry,[{id:'a',patientId:'p',active:true,bedId:'UTI-1',admDateTime:isoNowLocalFull()}]);
    hcBackendConfigured=()=>false;hc270CheckScope=()=>{};hcBackendScheduleUrgentPush=()=>{};hcBackendMarkLocalSavedSoon=()=>{};
    const now=Date.now(),day=isoNowLocalFull().slice(0,10),inst=localStorage.getItem(LS.backendRegistryId)||'inst';
    localStorage.setItem('hc306.shift.'+inst+'.'+role,JSON.stringify({id:'workshift:'+inst+':'+role+':'+day,kind:'work_shift',user:role,institutionDataId:inst,dateLocal:day,startDateTime:new Date(now-3600000).toISOString(),endDateTime:new Date(now+3600000).toISOString(),services:['UTI']}));
    selectedPatientId='p';hcGlobalCurrentInstitutionId=()=> 'inst';hcGlobalAuthToken=()=> 'simulated';window.hc289PortalApi=window.qaReports;medTab=role==='medico'?'epicrisis':'imagenes';showAppByRole(role);renderMed();
  },role);

  }
  page.setDefaultTimeout(4000);await init();
  return {page,errors,init};
 }
 const a=await setup('imagenologo'),b=await setup('medico');
 await a.page.locator('[data-new-study]').first().click();
 await a.page.locator('.hc324StudyForm input[name=title]').fill('Eco sintética');
 await a.page.evaluate(()=>{const f=document.querySelector('.hc324StudyForm');f.elements.report.value='Informe de ensayo multirrol';f.requestSubmit(f.querySelector('[type=submit]'))});
 await a.page.waitForSelector('.hc324StudyForm',{state:'hidden'});
 assert.equal(reports.length,1);
 await b.page.reload();await b.init();
 const p=b.page;
 await p.waitForSelector('#studyList336 input:enabled',{state:'attached'});
 await p.evaluate(()=>{const l=document.querySelector('#studyList336');if(l.closest('details'))l.closest('details').open=true;l.querySelector('input').click();document.getElementById('btnSaveEpic').click()});
 await p.waitForFunction(()=>getClinical().p?.epicrisisFull?.fullText?.includes('Informe de ensayo multirrol'));
 assert.equal(reports[0].published,false);
 await p.reload();
 assert(await p.evaluate(()=>getClinical().p?.epicrisisFull?.fullText?.includes('Informe de ensayo multirrol')));
 await b.init();
 const late=await p.evaluate(async()=>{
   let resolve;window.hc289PortalApi=()=>new Promise(r=>resolve=r);medTab='epicrisis';renderMed();
   selectedPatientId='other';resolve({reports:[{id:'bad',title:'invalido',admissionId:'a'}]});await new Promise(r=>setTimeout(r,50));
   return !!document.querySelector('[data-epic-img="report:bad"]');
 });assert.equal(late,false);assert.deepEqual([...a.errors,...b.errors],[]);
 console.log('PASS Imágenes → Medicina · dos contextos · recarga · privacidad · respuesta tardía');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
