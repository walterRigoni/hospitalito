const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  const calls=[],errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5500);
  await page.route('**/*',r=>{
   if(r.request().url()==='https://demo.invalid/')return r.fulfill({contentType:'text/html',body:fs.readFileSync('index.html','utf8')});
   const x=r.request().postDataJSON()||{};
   if(x.action==='support'){
     calls.push(x.task);
     return r.fulfill({json:{ok:true,account:{name:'Ejemplo',role:'cliente'},trial:'fixture',result:{workers:['ficticio'],agenda:[],sent:true}}});
   }
   return r.fulfill({json:{ok:true,items:[],days:[],bookings:[],providers:[],institutions:[],settings:{}}});
  });
  await page.goto('https://demo.invalid/');
  await page.fill('#loginUser','prueba/sim');await page.fill('#loginPass','1');await page.click('#btnLogin');
  await page.waitForSelector('.sheet346 select');assert.deepEqual(calls,['login','agenda']);
  await page.locator('.sheet346 header button').click();await page.waitForTimeout(100);assert(calls.includes('end'));
  await page.evaluate(async()=>{window.hc289ClientSession={user:{name:'Paciente ficticio',username:'fixture'},token:'fixture'};await window.hc289ClientAccount('settings')});
  await page.click('[data-client-settings=support]');await page.fill('.tools346 textarea','Prueba aislada');await page.click('.tools346 [type=submit]');
  await page.getByText('Reporte recibido por Hospitalito',{exact:false}).waitFor();
  assert(calls.includes('send'));assert.deepEqual(errors,[]);console.log('PASS acceso de ensayo y reporte de portal a 390 px');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
