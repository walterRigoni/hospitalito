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
assert.equal(await page.locator('#loginWrap [data-sound335]').count(),0);
await page.evaluate(()=>{medTab='invasiones';renderMed()});
await page.locator('#invTypeSel').selectOption('__otro__');
assert(await page.locator('#invOtherTxt').isVisible());
await page.locator('#invOtherTxt').fill('Prueba 336');
await page.evaluate(()=>renderINV());
assert.equal(await page.inputValue('#invOtherTxt'),'Prueba 336');
await activate(page.locator('#btnAddInv'));
await page.waitForTimeout(120);
assert(await page.evaluate(()=>hcV200CurrentInvArray('p').some(x=>x.type==='Prueba 336')));
await page.evaluate(()=>{
 const cl=getClinical();cl.p.labRequests=[{id:'req',items:['Gasometría'],requestedAt:isoNowLocalFull(),requestedBy:'qa'}];setClinical(cl);
 window.hc334OfferReport=()=>{};session.role='bioquimico';openLabRequest('p','req');
});
console.log('lab',await page.locator('#gasKind336').count(),errors)
await page.selectOption('#gasKind336','arterial');
await page.locator('#gasDate336').fill(await page.evaluate(()=>isoNowLocalFull().slice(0,16)));
await page.fill('input[data-lab-result-key="po2"]','80');
await activate(page.locator('#btnSendLab'));
console.log(await page.evaluate(()=>getClinical()?.p?.labResults?.[0]?.prettyText),errors);
await page.evaluate(()=>{session.role='medico';medTab='evolucion';renderMed();document.getElementById('btnNuevaEvo').click()});
console.log('evo',await page.locator('#arm_on').count(),errors);
await page.evaluate(()=>{const el=document.getElementById('arm_on');el.checked=true;el.dispatchEvent(new Event('change',{bubbles:true}))});
await page.selectOption('#arm_modo','PCV');
assert.equal(await page.inputValue('#arm_r_po2'),'80');
await page.fill('#arm_p_fio2','40');
assert.equal(await page.inputValue('#arm_r_pafi'),'200');
await page.fill('#arm_r_po2','66,4');
await page.evaluate(()=>HC336.checkOxygen());
assert.equal(await page.inputValue('#arm_r_pafi'),'166');
await page.evaluate(()=>{medTab='prescripciones';renderMed()});
await activate(page.locator('#btnToggleNewPrescription'));
await page.evaluate(()=>{const d=document.getElementById("prDrugSel");d.selectedIndex=1;d.dispatchEvent(new Event("change",{bubbles:true}))});
await activate(page.locator('#btnManualPrescription'));
console.log(await page.evaluate(()=>['#prDurationUnitSel','#pacHdrBar'].map(s=>{const el=document.querySelector(s);return [s,el?.getBoundingClientRect().toJSON(),el?.scrollWidth]})),errors)
console.log(await page.evaluate(()=>[...document.querySelectorAll('#medPres select, #medPres input')].slice(0,15).map(el=>el.id+':'+el.value)));
const trace=await page.evaluate(async()=>{
 const c=document.createElement('canvas');c.width=900;c.height=600;const ctx=c.getContext('2d');
 const g=ctx.createLinearGradient(0,0,900,600);g.addColorStop(0,'#a3a196');g.addColorStop(1,'#fcfcfe');
 ctx.fillStyle=g;ctx.fillRect(0,0,900,600);
 const file=async()=>new File([await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.9))],'test.jpg',{type:'image/jpeg'});
 let blank=false;try{await hcPrepareSignatureDataURL(await file())}catch{blank=true}
 ctx.fillStyle='#142033';ctx.font='bold 28px Arial';ctx.fillText('SELLO DE PRUEBA',290,361);
 ctx.strokeStyle='#184082';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(245,280);ctx.bezierCurveTo(460,10,250,490,630,240);ctx.stroke();
 const src=await file(),data=await hcPrepareSignatureDataURL(src),img=await hcLoadImageFromDataURL(data);
 return [blank,img.width,img.height,data.startsWith('data:image/png'),(await hcPrepareSignatureDataURL(src,true)).startsWith('data:image/jpeg')];
});
console.log('trace',trace);assert(trace[0]&&trace[1]<520&&trace[1]>350&&trace[2]<300&&trace[2]>135&&trace[3]&&trace[4]);
  console.log('errors',errors);await page.close();
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
