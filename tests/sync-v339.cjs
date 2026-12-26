const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const os=require('node:os'),path=require('node:path'),fixture=require('./fixture-v338.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sync339-'));
 try{
 const file=path.join(dir,'test.html'),anchor='window.hc207Inst=hc207Inst;';
 // Only the synthetic harness can install this test session. All HTTP requests are intercepted.
 fs.writeFileSync(file,fs.readFileSync('index.html','utf8').replace(anchor,anchor+`
 window.qa339=()=>{
   hc215ScheduleSync=()=>{};hc207CanMergeLocal=()=>true;hc281BulkSync=()=>false;
   hc207InstitutionId=hc207Inst();hc207Connected=true;hc229ClinicalPending=false;
   hc207DirtyClinical.clear();hc207DirtyBuckets.clear();hc214DirtyFields.clear();
   hc207EnsureSession=async()=> 'synthetic';window.hc280Locked=false;
   window.hcGlobalAuthToken=()=> 'test';
   localStorage.setItem(LS.globalAuthToken,'synthetic');hc214RefreshUI=()=>{};
   window.network339={mode:'timeout',count:0,acks:false};
   const base=window.fetch;
   window.fetch=async (url,opts)=>{
    if(!/hospitalito-(care|patient-sync)/.test(url))return base(url,opts);
    const n=network339,x=JSON.parse(opts.body);
    if(x.action==='sync'){
     return Response.json({ok:true,rows:[],hasMore:false,acknowledged:n.acks?x.rows:[]});
    }
    if(!url.includes('patient-sync'))return Response.json({ok:false},{status:400});
    n.count++;await new Promise(r=>setTimeout(r,55));
    if(n.mode==='timeout')return Response.json({ok:false,error:'canceling statement due to statement timeout'},{status:400});
    const row={bucket:'clinical',institution_id:n.mode==='tenant'?'other':x.institutionId,record_id:hc207RID(n.mode==='patient'?'p2':'p1','nutritionRequests'),sync_seq:10,payload:{value:[{id:'R1',status:'active'}]}};
    return Response.json({ok:true,rows:[row],patientId:x.patientId});
   }
 };
 `));
 const {page,errors}=await fixture(b,file,'medico',2,1);
 await page.evaluate(()=>{medTab='nutricion';renderMed();qa339()});
 const read=()=>page.evaluate(()=>window.hc221PullPatientClinical('p1',true));
 assert.equal(await read(),false);
 assert.equal(await page.evaluate(()=>window.hc221PullPatientClinical('p1',false)),false);
 assert.equal(await page.evaluate(()=>network339.count),1);
 assert.match(await page.locator('#sync335').textContent(),/tardó/);
 await page.evaluate(()=>{HC337.state('','',true);network339.mode='tenant'});
 assert.equal(await page.locator('#sync337').getAttribute('data-ok'),'false');
 assert.equal(await read(),false);
 await page.evaluate(()=>network339.mode='patient');assert.equal(await read(),false);
 assert.equal(await page.evaluate(()=>!!getClinical().p2.nutritionRequests),false);
 const joined=await page.evaluate(async()=>{
 network339.mode='ok';network339.count=0;
 const r=await Promise.all([window.hc221PullPatientClinical('p1',true),window.hc221PullPatientClinical('p1',true)]);
 return [network339.count,...r,HC335.blocked('p1'),getClinical().p1.nutritionRequests?.[0]?.id]
 });
 assert.deepEqual(joined,[1,true,true,false,'R1']);
 await page.evaluate(()=>{HC335.warn('p1');document.querySelector('#sync337').click()});
 await page.waitForFunction(()=>!document.querySelector('#sync335'),null,{timeout:3500});
 assert.doesNotMatch(await page.locator('#sync337').textContent(),/sin verificar/);
 const ack=await page.evaluate(async()=>{
  hc224MarkClinicalFieldDirty('p1','nutritionRequests');
  const a=await hc335Retry(),pending=window.hc281SyncState().pacientesConCambiosPendientes;
  network339.acks=true;
  const ok=await hc335Retry();
  return [a,pending.p1,ok,!!window.hc281SyncState().pacientesConCambiosPendientes.p1]
 });
 assert.deepEqual(ack,[false,['nutritionRequests'],true,false]);
 const switched=await page.evaluate(async()=>{
   const task=window.hc221PullPatientClinical('p1',true);
   session.username='other';return await task;
 });
 assert.equal(switched,false);assert.deepEqual(errors,[]);
 console.log('PASS timeout, tenant, other patient, single flight, retry, missing ACK, recovery, session switch');
 }finally{await b.close();fs.rmSync(dir,{recursive:true,force:true})}
})()
