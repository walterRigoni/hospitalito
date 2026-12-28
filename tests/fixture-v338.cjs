const fs=require('fs');
module.exports=async function fixture(b,filename,role,count,size,width=390,touch=true){
const errors=[];
const html=fs.readFileSync(filename,'utf8');
const page=await b.newPage({viewport:{width,height:844},hasTouch:touch,isMobile:width<768,serviceWorkers:'block'});
const url="https://test.invalid/";
await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html'}):r.fulfill({json:{ok:true,items:[],appointments:[],days:[],institutions:[],providers:[],settings:{}}}));
page.on('pageerror',e=>errors.push(e.message));page.on("dialog",d=>d.dismiss());
await page.goto(url);
await page.evaluate(({role,count,size})=>{
 session={username:role,role,institutionId:'inst',name:'Profesional de prueba'};
 getCurrentUser=()=>({id:'qa',...session,active:true});
 saveJSON(LS.users,[getCurrentUser()]);saveJSON(LS.session,session);
 const ids=Array.from({length:count},(_,i)=>i+1),now=isoNowLocalFull();
 saveJSON(LS.patients,ids.map(i=>({id:'p'+i,dni:String(i).padStart(8,'0'),lastName:'Ficticio',firstNames:'Ensayo '+i,hc:'QA-'+i})));
 saveJSON(LS.beds,ids.map(i=>({id:'UTI-'+i,area:'UTI',bed:String(i),label:'UTI '+i})));
 saveJSON(LS.registry,ids.map(i=>({id:'a'+i,patientId:'p'+i,active:true,bedId:'UTI-'+i,admDateTime:now})));
 const cl={};
 for(const i of ids){
 const req={id:'r'+i,createdAt:now,createdByName:'Test',scheduledAt:i%3===1?'2099-12-22T04:00':i%3===2?'2026-01-01T12:00':'',priority:i%3?'fechaHora':'urgente'};
 cl['p'+i]={synthetic:'test '.repeat(size),labRequests:[{...req,items:['Hemograma']}],microRequests:[{...req,priority:i%3?'programado':'urgente',items:[{name:'Hemocultivo'}]}],imageRequests:[{...req,priority:i%3?'scheduled':'urgent',timing:i%3?'custom':'urgent',studies:['Tomografía']}]}
 }
 saveJSON(LS.clinical,cl);hcBackendConfigured=()=>false;hc270CheckScope=()=>{};hcBackendScheduleUrgentPush=()=>{};hcBackendMarkLocalSavedSoon=()=>{};
 const day=now.slice(0,10),inst=localStorage.getItem(LS.backendRegistryId)||'inst';
 localStorage.setItem('hc306.shift.'+inst+'.'+role,JSON.stringify({id:'workshift:'+inst+':'+role+':'+day,kind:'work_shift',user:role,institutionDataId:inst,dateLocal:day,startDateTime:new Date(Date.now()-3600000).toISOString(),endDateTime:new Date(Date.now()+3600000).toISOString(),services:['UTI']}));
 selectedPatientId=role==='medico'?'p1':null;hcGlobalCurrentInstitutionId=()=> 'inst';hcGlobalAuthToken=()=> 'simulated';medTab=role==='medico'?'ingreso':role==='bioquimico'?'laboratorio':role==='microbiologo'?'micro':'imagenes';showAppByRole(role);renderMed();
 window.perf={};window.trace338={};
 for(const n of ['renderMed','renderMedCenso','renderMedPanel','renderPatientHeader','getClinical','getRegistry','getPatients','getBeds','renderLAB','renderMIC','renderIMG','getUsers','hc263UnpackJSON','getLabData']){
 let fn=window[n];if(!fn)continue;
 window[n]=function(...args){
 let start=performance.now();try{return fn.apply(this,args)}finally{
 const p=perf[n]??=[0,0];p[0]++;p[1]+=performance.now()-start;
 if(n==='getClinical'&&window.traceOn){const s=new Error().stack.split('\n').slice(2,5).map(x=>x.trim().split(' ')[1]).join(' ');trace338[s]=(trace338[s]||0)+1}
 }}
 }
}, {role:role,count:count,size:size});
await page.waitForTimeout(500);
return {page,errors};
}
