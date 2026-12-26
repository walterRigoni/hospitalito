const {chromium}=require('playwright'),assert=require('node:assert/strict'),fixture=require('./fixture-v338.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 const {page:p,errors}=await fixture(b,process.argv[2]||'index.html','medico',2,1);
 p.setDefaultTimeout(4000);
 p.on('pageerror',e=>console.error(e.message));
 const tab=x=>p.locator('[data-medtab="'+x+'"]').first().click();
 const count=async(selector,n)=>assert.equal(await p.locator(selector).count(),n,selector);
 const read=()=>p.evaluate(()=>getClinical().p1);
 const rx=type=>p.locator('.hc323NutritionRow').filter({hasText:type});
 await p.evaluate(()=>window.confirm=()=>true);
 await tab('nutricion');
 for(const [index,rate] of [[0,''],[1,'31'],[2,'74']]){
   await p.locator('#nutType').selectOption({index});
   await count('[data-hc306-meal]:checked',index?0:4);
   if(rate)await p.fill('#nutRate',rate);
   await p.locator('#nutReqTiming').selectOption('now');
   await p.locator('#nutNote + .hc320Rich .hc320RichInput').fill('Ensayo '+index);
   await p.click('#btnSaveNutReq');
   await count('.hc324NutritionRow',index+1);
 }
 const before=await read();
 assert.equal(new Set(before.nutritionRequests.map(r=>r.id)).size,3);
 await tab('prescripciones');
 await count('.hc323NutritionRow',3);
 await count('.hc340Review',0);
 const request=before.nutritionRequests[2];
 for(const width of [320,390,1280]){
  await p.setViewportSize({width,height:850});
  if(process.env.SNAP&&width===390)await p.locator(".hc325IndicationList").first().screenshot({path:"/tmp/nut340.png"});
  assert.ok(await rx('parenteral').evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1));
 }
 await rx('parenteral').locator('button').click();
 assert.equal(await p.inputValue('#nutType'),'Nutrición parenteral');
 assert.equal(await p.inputValue('#nutRate'),'74');
 assert.equal(await p.inputValue('#nutNote'),'Ensayo 2');
 assert.equal(await p.inputValue('#nutReqTiming'),'now');
 await p.fill('#nutRate','82');
 await p.click('#btnSaveNutReq');
 const after=await read();
 assert.equal(after.nutritionRequests.length,3);
 assert.deepEqual(before.nutritionRequests.slice(0,2),after.nutritionRequests.slice(0,2));
 assert.equal(after.nutritionRequests[2].id,request.id);
 assert.equal(after.nutritionRequests[2].rateMlH,'82');
 assert.equal(after.nutritionRequests[2].scheduledAt,request.scheduledAt);
 assert.equal(after.prescripciones.infusionesContinuas.length,3);
 const change=async action=>{
  const row=p.locator('.hc324NutritionRow').filter({hasText:'parenteral'});
  await row.locator('summary').click();await row.locator('[data-status-next="'+action+'"]').click();
 };
 await change('paused');await tab('prescripciones');
 assert.match(await rx('parenteral').innerText(),/Pausada/);
 const active=()=>p.evaluate(()=>hc334ActiveOrders(getClinical().p1).map(r=>r.linkedModuleId));
 assert.equal((await active()).length,2);
 await tab('nutricion');await change('active');await change('suspended');
 assert.equal((await active()).length,2);
 // Simulate an obsolete RX still marked active after the corresponding request was suspended.
 await p.evaluate(({old,id})=>{
   const c=getClinical(),arr=c.p1.prescripciones.infusionesContinuas;
   arr[arr.findIndex(x=>x.linkedModuleId===id)]=old;
   c.p1.prescripciones.historial=[];saveJSON(LS.clinical,c);
 },{old:after.prescripciones.infusionesContinuas.find(r=>r.linkedModuleId===request.id),id:request.id});
 await tab('prescripciones');
 await count('.hc323NutritionRow',2);assert.equal(await rx('parenteral').count(),0);
 assert.equal((await active()).length,2);
 await tab('nutricion');await count('.hc324History .hc324NutritionRow',1);
 await p.evaluate(()=>{const c=getClinical();c.p1.nutritionRequests.pop();saveJSON(LS.clinical,c)});
 await tab('prescripciones');await count('.hc340Review:visible',1);await count('.hc323NutritionRow',2);
 assert.equal((await active()).length,2);
 await tab('nutricion');await count('.hc340Review:visible',1);
 assert.deepEqual(errors,[]);console.log('PASS three routes, exact edit, pause/resume/suspend, stale prescription, missing link, mobile and desktop');
 }finally{await b.close()}
})()
