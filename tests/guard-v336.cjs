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
 const guard=await page.evaluate(async()=>{
   session.role='administrativo';const pat={...getPatients()[0],os:'Plan A',street:'Calle A',dob:'1980-01-01',famPhone:'123'};
   setPatients([pat]);const a={id:'g',kind:'guardia',guardia:true,patientId:'p',triageLevel:'verde',triageUpdatedAt:'2026-01-01T11:00',triageUpdatedBy:'triage',status:'recepcionado',active:true};
   setAppointments([a]);editingGuardiaEpisodeId='g';HCReview.remember('guard',getAppointments()[0],getPatients()[0]);
   readGuardiaForm=()=>({lastName:'Paciente',firstNames:'Prueba',dni:'00000001',famPhone:'456',os:'',street:'',triageLevel:'verde',arrivalAt:'2026-01-01T11:00',reason:'Control'});
   clearGuardiaForm=()=>{};renderGuardiaAdmin=()=>{};renderMedCenso=()=>{};
   await saveGuardiaReceptionFromUI();
   const p=getPatients()[0],g=getAppointments()[0]
   HCReview.remember('guard',g,p);setPatients([{...p,os:'Plan C'}]);await saveGuardiaReceptionFromUI();
   const conflict=getPatients()[0].os==='Plan C'&&document.getElementById('note336').innerText.includes('Cambió');
   hcBackendConfigured=()=>true;let seen=[],key;
   window.hc207Req=async(action,body)=>{seen.push(action);if(action==='commit336'){key=body.operationId;throw Error('Conexión interrumpida')}return {ok:true,operationId:key===body.operationId?key:''}};
   const ok=await HCReview.commit('appointment',{appointments:{id:'qa2'},patients:{...getPatients()[0],os:'Plan D'}});
   const rows=[['17',50,90],['08',120,10],['10',130,20]].map(([id,ingresos,egresos])=>({id,dateTime:'2026-01-01T'+id+':00',ingresos,egresos}));
   const x=hc324BalanceRange(rows,'08','17'),inv=hc324BalanceRange(rows,'17','08');rows[0].dateTime='inválido';
   return [p.famPhone,p.os,p.street,p.dob,g.triageUpdatedAt,g.triageUpdatedBy,conflict,ok,seen,x.count,x.income,x.output,x.balance,inv,hc324BalanceRange(rows,'08','17')];
 });
 console.log(width,guard,errors);
 assert.deepEqual(guard,['456','Plan A','Calle A','1980-01-01','2026-01-01T11:00','triage',true,true,['commit336','status336'],3,300,120,180,null,null]);
 await page.reload();assert.deepEqual(await page.evaluate(()=>[getPatients()[0].street,getAppointments()[0].triageUpdatedBy]),['Calle A','triage']);
 const home=await page.evaluate(async()=>{
   const inst={id:'i2',dataInstitutionId:'s2',name:'Ensayo',role:'medico'},user={username:'qa',role:'medico'};
   hcGlobalPendingAuth={token:'simulated',institutions:[inst],user};
   let w=document.createElement('div');w.id='hc297Workspace';document.body.append(w);
   hcGlobalAccountRequest=async()=>{throw Error('Sin conexión')};
   const failed=await hcGlobalEnterInstitution('i2'),retained=w.isConnected;
   hcGlobalAccountRequest=async()=>({user,backend:{dataInstitutionId:'s2'},institution:inst});
   hcBackendApplyResolvedBackend=()=>{};hcBackendEnsureSyncLoop=()=>{};hcBackendPull=()=>{};hcGlobalRefreshInstitutionUsers=()=>{};syncSessionUI=()=>{};
   const success=await hcGlobalEnterInstitution('i2');return [failed,retained,success,w.isConnected,session.institutionId]
 });
 console.log(home,errors);assert.deepEqual(home,[false,true,true,false,'i2']);assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
