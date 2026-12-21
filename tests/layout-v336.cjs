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
 for(const [width,height,touch] of [[390,844,false],[390,844,true],[768,1024,false],[1280,720,false],[844,390,true],[640,360,false]]){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',isMobile:touch,hasTouch:touch});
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

  const activate=b=>touch?b.tap():b.click();
  await page.waitForTimeout(500);
 const stats=await page.evaluate(()=>{
 const el=id=>document.getElementById(id), panel=el("medPanel"),hdr=el("pacHdrBar"),c=el("hcMobileCensoBtn");
 const result={load:Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),panel:panel.clientWidth,header:hdr?.innerText?.includes('00000001'),censo:!!c?.offsetWidth,overflow:document.documentElement.scrollWidth-innerWidth};
 for(const n of [100,2000]){
 const patients=Array.from({length:n},(_,i)=>({id:'x'+i,dni:String(50000000+i),lastName:'Ficticio',firstNames:'Ensayo '+i}));
 const start=performance.now();const z=hc270PatientIndex([{id:'inst',institution:{name:'Ensayo'},patients}]);
 if(hc270SearchIndex(z,'50000001').length!==1)throw Error('search');
 result['search'+n]=Math.round(performance.now()-start);
 }
 let t=performance.now();medTab='historia';renderMed();void panel.offsetHeight;result.history=Math.round(performance.now()-t);
 t=performance.now();for(let i=0;i<10;i++){medTab=i%2?'evolucion':'ingreso';renderMed();void panel.offsetHeight}
 result.ten=Math.round(performance.now()-t);
 result.controls=['pacHdrBar','btnNuevaEvo'].map(id=>document.querySelectorAll('#'+id).length);
 return result;
 });
 console.log(JSON.stringify({width,height,touch,...stats,errors}));
 if(html.includes('id="audit336"')){assert(stats.panel>width*.63);assert(stats.controls.every(n=>n<=1));assert.deepEqual(errors,[])}
 await page.close()
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
