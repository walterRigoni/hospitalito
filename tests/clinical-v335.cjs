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
assert.deepEqual(await page.evaluate(()=>[
 HC335.parse('control. dr. ruiz evaluó al paciente. pH 7.35. sin fiebre',[],true,false).seen,
 HC335.parse('pacinte.\nsegunda oracion. dosis 2.5 mg cada 8 h',[],true,false).seen,
 HC335.parse('hola@ejemplo.ar y https://ejemplo.org',[],true,false).seen
]),['Control. Dr. ruiz evaluó al paciente. pH 7.35. Sin fiebre','Paciente.\nSegunda oración. Dosis 2.5 mg cada 8 h','hola@ejemplo.ar y https://ejemplo.org'])
const plan=page.locator('#in_plan + .hc320Rich .hc320RichInput')
await plan.click()
const raw='pacinte esta estable. evolucion favorable. dr. pérez. 2.5 mg. sin fiebre'
const fixed='Paciente está estable. Evolución favorable. Dr. pérez. 2.5 mg. Sin fiebre'
await page.keyboard.type(raw)
assert.equal(await plan.innerText(),fixed)
const toggle=page.locator('#in_plan + .hc320Rich [data-command=spelling]')
await activate(toggle)
assert.equal(await plan.innerText(),raw)
await activate(toggle)
assert.equal(await plan.innerText(),fixed)
const dx=page.locator('#in_diag')
await dx.fill('esta estable')
assert.equal(await dx.inputValue(),'Está estable')
await dx.evaluate(x=>x.setSelectionRange(5,x.value.length))
await page.keyboard.insertText('mañana')
assert.equal(await dx.inputValue(),'Esta mañana')
await dx.evaluate(x=>x.setSelectionRange(0,1))
await page.keyboard.insertText('e')
await page.keyboard.press('End')
await page.keyboard.type('. sin fiebre')
assert.equal(await dx.inputValue(),'esta mañana. Sin fiebre')
await page.locator('#in_weightKg').fill('70')
await page.locator('#in_heightCm').fill('180')
assert(await page.evaluate(()=>document.getElementById('btnGuardarIngreso').getBoundingClientRect().top>document.getElementById('in_plan').getBoundingClientRect().top))
await page.locator('[data-hc278-input=ingreso]').setInputFiles({
  name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aZkAAAAASUVORK5CYII=','base64')});
await page.locator('[data-hc278-pending=ingreso] img').waitFor();
await activate(page.locator('#btnGuardarIngreso:visible'))
assert(await page.evaluate(()=>{const c=getClinical().p;return c.ingresoFull.mediaIds.length===1&&c.clinicalMedia[0].id===c.ingresoFull.mediaIds[0]}))
await page.locator('#ingresoPretty:visible').waitFor()
assert((await page.locator('#ingresoPretty').innerText()).includes(fixed))
await activate(page.locator('#btnEditarIngreso'))
await page.locator('#in_diag').fill('prueba de edicion')
await activate(page.locator('#btnGuardarCambiosIngreso'))
await page.locator('#ingresoPretty:visible').waitFor()
assert.match(await page.locator('#ingresoPretty').innerText(),/prueba de edici/i)
await page.evaluate(()=>{medTab='prescripciones';renderMed()})
assert.equal(await page.locator('.measure335').count(),1)
await activate(page.locator('.measure335 summary'))
await page.locator('.measure335 [name=kg]').fill('81,5')
await activate(page.locator('.measure335 button'))
assert.match(await page.locator('.measure335 summary').innerText(),/81.5 kg.*25.2/)
assert.equal(await page.evaluate(()=>getClinical().p.ingresoFull.data.weightKg),'70')
await page.evaluate(()=>{const panel=document.getElementById('medPres');panel.dataset.prDrug='noradrenalina';panel.dataset.prPanelOpen='1';panel.dataset.prModeDetails='1';renderPrescripciones()})
assert.equal(await page.locator('#prWeightInput').inputValue(),'81.5')
assert(await page.evaluate(()=>['Positiva','Negativa'].every(v=>buildPrettyEvoTemplate({catarsis:v}).includes('CATARSIS\n'+v+'\n\n'))))
assert(await page.evaluate(()=>{
 const rows=new Map(),tabs=document.querySelector('.medModuleTabs')
 for(const b of tabs.querySelectorAll('button'))if(b.offsetHeight)rows.set(b.offsetTop,b.getBoundingClientRect().right);
 return rows.size&&[...rows.values()].every(x=>Math.abs(x-tabs.getBoundingClientRect().right)<7)
}))
await page.evaluate(()=>{session.role='bioquimico';saveJSON(LS.session,session);medTab='historia';renderMed()})
assert.deepEqual(await page.evaluate(()=>[medTab,document.querySelector('.medModuleTabs').offsetHeight,document.querySelector('#medLab').offsetHeight>0]),['laboratorio',0,true])
assert.deepEqual(errors,[])
console.log('PASS',width,'admission, spelling, anthropometry, evolution, laboratory and tabs')
await page.evaluate(()=>{
  window.calls335=[];
  const d={global:true,settings:{defaultTrialDays:30,collectionEnabled:false},users:[{name:'User',username:'user',default_role:'medico'},{name:'QA client',username:'client',default_role:'cliente'}],contracts:[],accounts:[{id:'01',payload:{label:'Alias',active:true}}],institutions:[{id:'z',name:'Sanatorio Prueba'}]};
  window.hc284FinanceRequest=async(a,b)=>{if(a==='saveClient'){calls335.push(b);d.contracts.push({id:'1',payload:{customer:b.customer,...b.payload,trialEnd:new Date().toISOString()},state:'trial'});return {ok:true}}return d};
  session={username:'qa',role:'superadmin',name:'QA'};saveJSON(LS.session,session);
  document.getElementById('hc231PlatformPage').classList.add('show');
})
const host=page.locator('#customers335')
await host.locator('[data-kind=merchant]').waitFor()
for(const k of ['institution','professional','patient','merchant']){
 await activate(host.locator('[data-kind='+k+']'))
 await activate(host.locator(k==='merchant'?'[data-new]':'[data-open]').first())
 if(k==='merchant'){
  await host.locator('[name=name]').fill('Comercio de prueba')
  await host.locator('[name=reference]').fill('CLIENTE01')
  await host.locator('[name=offer]').fill('Productos de prueba')
 }
 assert.equal(await host.locator('[name=trial]').inputValue(),'30')
 await activate(host.locator('button[type=submit]'))
 await host.locator('[data-kind]').first().waitFor()
}
assert.deepEqual(await page.evaluate(()=>calls335.map(x=>[x.customer.kind,x.payload.enabled])),['institution','professional','patient','merchant'].map(k=>[k,false]))
assert(await host.evaluate(el=>el.clientWidth>=el.scrollWidth));console.log('PASS',width,'four client groups, disabled billing')
assert.deepEqual(errors,[])
  console.log('errors',errors);await page.close();
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
