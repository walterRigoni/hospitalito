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
 for(const mode of [0,1,2]){
 await page.evaluate(async mode=>{
   hcGlobalCurrentInstitutionId=()=> 'inst';hcGlobalAuthToken=()=> 'simulated';
   window.hc289PortalApi=async()=>({reports:mode?[{id:'i',title:'Estudio QA',text:'Informe sintético',patientId:'p',institutionId:'inst',admissionId:'a',date:new Date().toISOString(),attachmentName:mode===2?'AdjuntoQA.pdf':''}]:[]});
   medTab='epicrisis';renderMed();await new Promise(r=>setTimeout(r,100));
   if(mode)document.querySelector('#studyList336 input').click();
   document.getElementById('epicSummary').value='Inicio QA '+mode+'\n'+(mode?'':'Renglón de ensayo de impresión.\n'.repeat(200))+'FIN QA';
   document.getElementById('hc272PrintEpic').click();
 },mode);
 const body=page.frameLocator('#previewFrame').locator('body');await body.getByText('Inicio QA '+mode,{exact:false}).first().waitFor();
 const text=await body.innerText();
 for(const s of ['00000001','Profesional de prueba','Episodio a','BORRADOR','FIN QA','Fecha de ingreso'])assert(text.includes(s),s);
 assert.equal(text.includes('Informe sintético'),!!mode);assert.equal(text.includes('AdjuntoQA.pdf'),mode===2);
 assert(!text.includes('Guardar borrador'));
 const copy=await browser.newPage();await copy.route('**/*',r=>r.abort());
 await copy.setContent(await body.evaluate(el=>el.ownerDocument.documentElement.outerHTML));
 const pdf=await copy.pdf({format:'A4'});const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
 console.log(width,mode,pages,'A4',text.slice(0,125));assert(pages>=(mode?1:3));await copy.close();
 }
 assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
