const {chromium}=require('playwright'),assert=require('node:assert/strict'),fixture=require('./fixture-v338.cjs'),fs=require('fs');
const original=fs.readFileSync('Hospitalito_v346.html','utf8').split('const EX_FIS_DEFAULT =')[1].split(String.fromCharCode(96))[1];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  for(const width of [390,1280]){
   const {page:p,errors}=await fixture(b,'index.html','medico',2,2,width,width<800);
   p.setDefaultTimeout(4500);
   await p.evaluate(()=>{selectedPatientId='p1';medTab='evolucion';renderMed();document.querySelector('#btnNuevaEvo').click()});
   const field=p.locator('#evo_ef'), editor=p.locator('#evo_ef + .hc320Rich .hc320RichInput');
   const check=p.locator('#evoConfirm351'),save=p.locator('#btnSaveEvo');
   const list=()=>p.evaluate(()=>evoGetList('p1').arr);
   await editor.waitFor({state:'visible'});
   assert.equal(await field.inputValue(),original);
   assert.equal(await editor.textContent(),original);
   await p.locator('#btnEvoModeLibre').click();
   assert(await editor.isHidden()&&await check.isHidden());
   await p.locator('#btnEvoModePlantilla').click();
   assert.equal(await field.inputValue(),original);
   await save.click();
   assert.equal((await list()).length,0);
   assert(await p.locator('#evoConfirm351Issue336').isVisible());
   await check.check();
   await save.click();
   const record=(await list()).at(-1);
   assert.equal(record?.data.ef,original);
   assert(record.prettyText.includes(original));
   await p.locator('#btnNuevaEvo').click();
   await editor.waitFor({state:'visible'});
   await check.check();
   await editor.fill(original.split('\n')[0]);
   assert(!await check.isChecked()&&await check.isVisible());
   await editor.fill('Examen de prueba');
   assert(await check.isHidden());
   await save.click();
   assert.equal((await list()).at(-1).data.ef,'Examen de prueba');
   assert.equal((await list())[0].data.ef,original);
   for(const ef of ['', 'Texto previo']){
    await p.evaluate(ef=>{evoUIState='edit';evoRenderEditor({kind:'plantilla',data:{ef}})},ef);
    assert.equal(await field.inputValue(),ef);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',width,'plantilla original, libre, revisión, edición y persistencia aislada');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
