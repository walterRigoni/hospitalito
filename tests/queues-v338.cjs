const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fixture=require('./fixture-v338.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 for(const [role,selector] of [['bioquimico','#labGlobalList'],['microbiologo','#microGlobalReqList'],['imagenologo','#medImg .imgPendingList']]){
 const {page:p,errors}=await fixture(browser,process.argv[2]||'index.html',role,6,10);
 p.setDefaultTimeout(4500);
 for(const width of [390,1280,320]){
 await p.setViewportSize({width,height:860});
 await p.waitForTimeout(240);
 const stat=await p.evaluate(sel=>{
 const q=document.querySelector(sel),els=[...q.querySelectorAll('.q338,.labHistoryItem,.moduleListItem:not(.qOpen)')];
 return [els.length,Math.max(...els.map(x=>x.offsetHeight)),q.clientWidth,q.scrollWidth,els.filter(x=>x.scrollWidth>x.clientWidth+1).length]
 },selector);
 console.log(role,width,stat);
 if(process.env.SNAP&&width===390)await p.screenshot({path:'/tmp/'+role+'.png'});
 assert.equal(stat[0],6);assert.ok(stat[1]>0);assert.ok(stat[3]<=stat[2]+1);assert.equal(stat[4],0)
 }
 if(process.argv[2]){await p.close();continue}
 const q=p.locator(selector);
 assert.equal(await q.locator('.red').count(),2);
 assert.equal(await q.locator('.green').count(),4);
 assert.equal(await q.locator('.green .due').count(),2);
 assert.deepEqual(await q.evaluate(x=>['.red .qTag','.green .due','.green .qTag:not(.due)'].map(s=>getComputedStyle(x.querySelector(s),'::after').animationName)),['qPulse338','qPulse338','none']);
 await p.evaluate(()=>{
 const c=getClinical();const req=c.p1.labRequests[0];req.scheduledAt=new Date(Date.now()+1400).toISOString();
 c.p1.microRequests[0].scheduledAt=c.p1.imageRequests[0].scheduledAt=req.scheduledAt;
 saveJSON(LS.clinical,c);renderMed()
 });
 await q.locator('[data-patient="p1"] .due').waitFor();
 await p.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await q.locator('.red .qTag').first().evaluate(e=>getComputedStyle(e,'::after').animationName),'none');
 if(role==='bioquimico'){
 await p.evaluate(()=>{document.querySelector('#btnLabTabRes').click();renderLAB()});
 assert.ok((await p.locator('#labResultsListBio').textContent()).trim());
 await p.evaluate(()=>document.querySelector('#btnLabTabReq').click())
 }
 if(role==='microbiologo'){
 await p.evaluate(()=>document.querySelector('#btnMicroTabRes').click());
 assert.ok((await p.locator('#microGlobalResList').textContent()).trim());
 await p.evaluate(()=>document.querySelector('#btnMicroTabReq').click());
 assert.equal(await q.locator('[data-queue-print]').count(),6)
 }
 await q.locator('[data-patient="p1"] .qOpen').click();
 if(role==='imagenologo'){
  assert.equal(await p.locator('#imgResultReq').inputValue(),'r1')
 }else{
  await p.waitForSelector('#labModal',{state:'visible'});
  await p.evaluate(()=>document.getElementById('btnCloseLab').click())
 }
 await p.evaluate(()=>{selectedPatientId='p1';renderMed()});
 assert.equal(await p.locator(({bioquimico:'#labPendingListBioPatient',microbiologo:'#microPatientReqList',imagenologo:'#medImg .imgPendingList'})[role]+' .q338 .due').count(),1);
 if(role==='bioquimico'){await p.evaluate(()=>document.querySelector('#btnLabGeneralBio').click());assert.equal(await q.locator('.q338').count(),6)}
 assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser.close()}
})()
