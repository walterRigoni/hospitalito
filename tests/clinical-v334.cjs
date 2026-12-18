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
const tab=async t=>{await page.evaluate(name=>{medTab=name;renderMed()},t);await page.waitForTimeout(160)};
await tab('nutricion');
const save=page.locator('#btnSaveNutReq');
await activate(save);
assert.match(await page.locator('.hc334NutStatus').innerText(),/prioridad/);
await page.locator('#nutType').selectOption({index:1});
await page.locator('#nutReqTiming').selectOption('now');
await page.locator('#nutRate').fill('30');
await page.locator('#nutNote + .hc320Rich .hc320RichInput').fill('Prueba');
await activate(save);
assert.equal(await page.locator('.hc324NutritionRow').count(),1);
assert(await page.evaluate(()=>getClinical().p.nutritionRequests[0].id===getClinical().p.prescripciones.infusionesContinuas[0].linkedModuleId));
await tab('prescripciones');
const nut=page.locator('.hc323NutritionRow strong');
assert((await nut.boundingBox()).height<30);
assert.equal(await nut.innerText(),'Nutrición enteral');
console.log('nutrition ok');
await page.evaluate(()=>{
 const c=getClinical(),start=hcLocalDateTimeValue(new Date(Date.now()-400000)),old=hcLocalDateTimeValue(new Date(Date.now()-86400000*3));
 c.p.prescripciones.infusionesContinuas=[
  {id:'past',drugId:'qa',drugName:'Amiodarona',type:'medicacion',via:'Oral',regularidad:'dosis_unica',active:true,medicationScheduleStartAt:old,administrationRecords:[{administeredAt:old}]},
  {id:'prior',drugId:'qa',drugName:'Pasada',type:'infusion_no_continua',administrationMode:'programada',via:'EV',regularidad:'dosis_unica',active:true,scheduleStartAt:old},
  {id:'pause',drugId:'qa',drugName:'Pausada',active:false},
  {id:'future',drugId:'qa',drugName:'Futura',active:true,startedAt:hcLocalDateTimeValue(new Date(Date.now()+3600000))},
  {id:'finished',drugId:'qa',drugName:'Suspendida',active:true,suspendedAt:start},
  {id:'given',drugId:'qa',drugName:'Única',type:'medicacion',active:true,regularidad:'dosis_unica',startedAt:start,administrationRecords:[{administeredAt:start}]},
  {id:'active',drugId:'qa',drugName:'Vigente',type:'medicacion',via:'Oral',active:true,startedAt:start,regularidad:'cada_12h'},
  {id:'current',drugId:'qa',drugName:'Infusión',type:'infusion_continua',via:'EV',active:true,startedAt:old}
 ];
 setClinical(c);selectedPatientId=null;renderMed();
});
assert.deepEqual(await page.locator('.hcServiceRxItemTop b').allTextContents(),['Vigente','Infusión']);
console.log('service ok');
await page.evaluate(()=>{
 selectedPatientId='p';medTab='laboratorio';
 const c=getClinical();c.p.labResults=[{id:'l1',reportedBy:'qa',reportedAt:isoNowLocalFull(),prettyText:'Control',resultRows:[{label:'Glucemia',value:'99'}]}];
 c.p.imageResults=[{id:'i1',reportedBy:'qa',reportedAt:isoNowLocalFull(),report:'Informe',study:'Ecografía'}];
 setClinical(c);renderMed();
 window.calls=[];window.hc289PortalApi=async (action,b)=>{window.calls.push({action,...b});return {ok:true,published:b.published===true}};
});
await page.evaluate(()=>printLabResult('p','l1'));
const preview=page.locator('#previewCard');
await preview.waitFor();
assert(await preview.evaluate(card=>{const r=card.getBoundingClientRect();return card.contains(document.elementFromPoint(r.x+42,r.y+15))}));
if(!touch){
 const box=await preview.boundingBox();await page.mouse.move(box.x+51,box.y+17);
 await page.mouse.down();await page.mouse.move(box.x+120,box.y+77,{steps:6});await page.mouse.up();
 assert((await preview.boundingBox()).x>box.x+40);
}
await activate(page.locator('#btnClosePreview'));
await activate(page.locator('[data-report-visibility="l1"]:visible').first());
const approve=page.locator('[data-approve-report]');
await page.waitForFunction(()=>document.querySelector('[data-approve-report]')?.textContent==='Autorizar publicación'&&document.querySelector('.hc334Share [role=status]')?.textContent.includes('privada'));
assert.equal(await page.evaluate(()=>calls.filter(c=>c.action==='changeReportVisibility').length),0);
await activate(approve);
await page.waitForFunction(()=>document.querySelector('[data-approve-report]').textContent==='Retirar del portal');
await activate(approve);await activate(page.locator('.hc334Share [data-private]'));
assert.deepEqual(await page.evaluate(()=>calls.filter(c=>c.action==='changeReportVisibility').map(c=>c.published)),[true,false]);
await tab('imagenes');
assert(await page.locator('[data-report-visibility="i1"]').isVisible());
console.log('lab, print, portal ok');
await page.evaluate(async()=>{
 const root=HC320UI.openDialog('<div id="agenda"></div><div id="docs"></div>','Prueba');
 const agenda=root.querySelector('#agenda');agenda.id='hc297Workspace';
 agenda.style.height='420px';
 window.HC310.calendar(agenda,{month:new Date(),getEvents:()=>['future','future'],onDay:()=>{}});
 await window.hc292Documents(root.querySelector('#docs'),'test',{visit:{status:'active'},side:'provider',role:'medico'});
});
const day=page.locator('#hc297Workspace [data-day-key]:enabled').first();
assert(await day.evaluate(b=>parseFloat(getComputedStyle(b.querySelector('span')).fontSize)>parseFloat(getComputedStyle(b.querySelector('small')).fontSize)));
assert.equal(await page.locator('#docs .hc334Platform').count(),3);
await page.waitForFunction(()=>[...document.querySelectorAll('#docs .hc334Platform img')].every(i=>i.naturalWidth>0));
await page.evaluate(()=>document.querySelector('#docs').closest('dialog').close());
console.log('agenda and links ok');
await page.evaluate(()=>{
 session.role='enfermero';saveJSON(LS.session,session);saveJSON(LS.users,[getCurrentUser()]);
 const at=hcLocalDateTimeValue(new Date(Date.now()-15000));
 const list=['Claritromicina','Acetilsalicílico'].map((drugName,num)=>({drugName,drugId:'x'+num,id:'r'+num,type:'medicacion',via:'Oral',regularidad:'cada_24h',active:true,continua:false,administrationMode:'programada',createdAt:at,medicationScheduleStartAt:at,pendingNurseAlert:true,pendingNurseAt:at,pendingNurseField:'Nueva indicación'}));
 const cl=getClinical();cl.p={prescripciones:{infusionesContinuas:list}};setClinical(cl);medTab='prescripciones';renderMed();
});
const state=async expected=>{
 await page.waitForTimeout(240);
 const got=await page.evaluate(()=>[hcNursePrescriptionTasks(getClinical().p.prescripciones.infusionesContinuas).map(x=>x.kind+x.itemId),...['.hc275MedicationNameAlert','.hc275DoseAlert','.hcNurseTabAlert','.hcNursePatientAlert'].map(s=>document.querySelectorAll(s).length)]);
 assert.deepEqual(got,expected);
};
await state([['vistor0','vistor1'],2,0,1,1]);
for(const id of ['r0','r1']){
 const first=id==='r0';
 await activate(page.locator('[data-pr-action=nurse-ack][data-pr-id='+id+']').first());
 await state(first?[['medicacionr0','vistor1'],2,1,1,1]:[['medicacionr1'],1,1,1,1]);
 await activate(page.locator('[data-pr-action=dose-administered][data-pr-id='+id+']:enabled').first());
 if(first)await page.locator('.medObsModalCard .hc320RichInput').fill('Prueba de registro');
 await activate(page.locator('#medObsSave'));
 await state(first?[['vistor1'],1,0,1,1]:[[],0,0,0,0]);
}
assert.deepEqual(await page.evaluate(()=>getClinical().p.prescripciones.infusionesContinuas.map(i=>i.administrationRecords.length)),[1,1]);
assert.deepEqual(errors,[]);
console.log(width,'PASS separate acknowledgments and dose records');
  console.log('errors',errors);await page.close();
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
