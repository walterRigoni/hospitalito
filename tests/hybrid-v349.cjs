// A laptop with a touch screen and an actual mouse. Network intercepted in fixture.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fixture=require('./fixture-v338.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const {page,errors}=await fixture(b,'index.html','medico',1,1,1280,true);
  page.setDefaultTimeout(5000);
  const account=page.locator('#btnAccount'),menu=page.locator('#hc289AccountMenu');
  await account.hover();
  await menu.waitFor();
  await page.mouse.move(12,90);
  await menu.waitFor({state:'hidden'});
  await account.tap();
  await menu.waitFor();
  assert(!await page.locator('#hcSettingsModal.show').isVisible());
  await menu.locator('[data-hc289-menu=account]').tap();
  await page.waitForSelector('#hcSettingsContent [data-hc314-profile-page]');
  await page.click('#hcSettingsCloseBtn');
  await page.waitForTimeout(450);
  assert(!await menu.isVisible(),'Cerrar el perfil no debe volver a abrir Cuenta');
  assert.deepEqual(errors,[]);
  console.log('PASS mouse y toque en el mismo equipo, perfil y cierre');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
