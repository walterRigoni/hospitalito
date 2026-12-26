const assert=require('node:assert/strict'),{chromium}=require('playwright'),fixture=require('./fixture-v338.cjs');
(async()=>{
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
try{
const {page:p,errors}=await fixture(b,process.argv[2]||'index.html','medico',2,1);
p.setDefaultTimeout(5000);
await p.evaluate(()=>{
 window.confirm=()=>true;
 const data=getClinical();data.p1.nutritionRequests=[{id:123,type:"Vía oral",features:['Test'],status:"active",active:true,timing:'now',priority:'scheduled',scheduledAt:'2026-01-01T12:00',createdAt:'2026-01-01T12:00'}];
 data.p1.prescripciones={infusionesContinuas:[{id:'other',drugName:'fake',active:true}]};
 saveJSON(LS.clinical,data);medTab='nutricion';renderMed()
});
const state=()=>p.evaluate(()=>{const c=getClinical().p1;return [c.nutritionRequests[0].status,c.prescripciones.infusionesContinuas.map(i=>i.nutritionStatus||i.id),c.prescripciones.historial?.length||0]});
const change=async action=>{await p.locator('.hc324NutritionActions summary').click();await p.locator('[data-status-next='+action+']').click()};
for(const width of [320,390]){
 await p.setViewportSize({width,height:810});
 const summary=p.locator('.hc324NutritionActions summary');
 await summary.click();
 assert.equal(await p.locator('.hc324NutritionRow').evaluate(e=>[...e.querySelectorAll('button,summary')].every(b=>{
  const r=b.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+1
 })),true);
 await summary.click();
}
await change('paused');assert.deepEqual(await state(),['paused',['other'],0]);
await change('active');assert.deepEqual(await state(),['active',['active','other'],0]);
await change('paused');assert.deepEqual(await state(),['paused',['paused','other'],0]);
await change('active');await change('suspended');assert.deepEqual(await state(),['suspended',['suspended','other'],1]);
await p.evaluate(()=>{const d=getClinical();d.p1.nutritionRequests.push({id:'orphan',type:'Test',status:'active'});saveJSON(LS.clinical,d);renderNUT()});
await change('suspended');assert.equal(await p.evaluate(()=>getClinical().p1.nutritionRequests.find(r=>r.id==='orphan').status),'suspended');
await p.evaluate(()=>{const d=getClinical();d.p1.nutritionRequests.push({id:'older',type:'Test',status:'active'});saveJSON(LS.clinical,d);renderNUT();d.p1.nutritionRequests.at(-1).note='remote';saveJSON(LS.clinical,d)});
await change('paused');assert.match(await p.locator('.hc334NutStatus').textContent(),/cambió/);
assert.equal(await p.evaluate(()=>getClinical().p1.nutritionRequests.find(r=>r.id==='older').status),'active');
await p.evaluate(()=>{renderNUT();HC335.warn('p1',false,'timeout')});await change('paused');
assert.match(await p.locator('.hc334NutStatus').textContent(),/Reintentar/);
assert.deepEqual(errors,[]);console.log('PASS linked, unlinked, numeric ID, resume, suspend, concurrent edit and stale state')
}finally{await b.close()}
})()
