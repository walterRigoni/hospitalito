const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),fixture=require('./fixture-v338.cjs');
(async()=>{
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
try{
for(const width of [390,1280]){
 const phone=width===390;
 const p=await b.newPage({viewport:{width,height:865},serviceWorkers:'block',isMobile:phone,hasTouch:phone,...(phone?{userAgent:'Mozilla/5.0 (Linux; Android 14) Chrome/128.0 Mobile Safari/537.36'}:{})});
 p.setDefaultTimeout(4400);const errors=[],ops=[];
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.on('dialog',d=>d.accept());
 const url='https://fixture.invalid/';
 await p.route('**/*',r=>{
  const req=r.request();if(req.url()===url)return r.fulfill({body:fs.readFileSync('index.html'),contentType:'text/html'});
  if(req.url().endsWith('/hospitalito-setup')){
   const data=req.postDataJSON(),a=data.action;ops.push(a);
   if(a==='enter'&&data.password!=='test')return r.fulfill({status:403,json:{ok:false}});
   return r.fulfill({json:{ok:true,...(a==='enter'?{visit:'visit'}:a==='bind'||a==='read'?{device:'fixture',institution:{id:'fake',name:'Instituto sintético',line1:'Equipo A',revision:2}}:{})}})
  }
  return r.fulfill({json:{ok:true}})
 });
 await p.goto(url);
 const login=async pass=>{await p.fill('#loginUser','admin');await p.fill('#loginPass',pass);await p.press('#loginPass','Enter')};
 await login('wrong');await p.waitForFunction(()=>!document.querySelector('#loginPass').value);
 assert.equal(await p.locator('#setup341').count(),0);
 await login('test');const s=p.locator('#setup341');await s.waitFor();
 assert.equal(await s.locator('input').count(),2);assert.equal(await s.locator('nav button').count(),7);
 assert.equal(await p.locator('#access337').count(),0);
 assert.equal(await p.evaluate(()=>!!session),false);assert.equal(await p.evaluate(()=>phone341()),phone);
 assert.equal(await p.evaluate(()=>{localStorage.setItem('hc.v280.idle.', '2');return hc280Access.idleMinutes()}),phone?0:2);
 await s.locator('[data-tab=users]').click();assert.match(await s.innerText(),/Acceso restringido/);
 await s.locator('[data-back]').click();
 await s.locator('[data-tab=prefs]').click();await s.locator('[data-pref=mode]').selectOption(phone?'light':'dark');
 await s.locator('nav [data-tab=conf]').click();
 assert.equal(await s.evaluate(d=>d.scrollWidth<=d.clientWidth+1),true);
 await s.locator('[name=site]').fill('Instituto sintético');
 await p.screenshot({path:'/tmp/admin'+width+'.png'});
 await s.locator('[name=password]').fill('demo');await s.locator('button.primary').click();
 await s.locator('[name=line1]').waitFor();assert.equal(await s.locator('[name=line1]').inputValue(),'Equipo A');
 await s.locator('header [data-out]').click();await login('test');await s.locator('[data-unlink]').waitFor();
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('hc.setup341.prefs'))),{mode:phone?'light':'dark'});
 await s.locator('[data-unlink]').click();await s.locator('[name=site]').waitFor();assert.equal(await p.evaluate(()=>localStorage.getItem('hc.setup341.device')),null);
 await p.keyboard.press('Escape');await s.waitFor({state:'hidden'});
 assert.ok(ops.includes('read')&&ops.includes('unlink'));assert.deepEqual(errors,[]);await p.close();
 const {page,errors:err}=await fixture(b,'index.html','medico',2,1,width);
 page.setDefaultTimeout(6000);
 assert.equal(await page.evaluate(()=>HC335.parse('TENSION. vía oral. VIA ENTERAL. saturacion. pH 7.40 y 2.5 mg',[],true,false).seen),'TENSIÓN. Vía oral. VÍA ENTERAL. Saturación. pH 7.40 y 2.5 mg');
 await page.evaluate(()=>{medTab='monitoreos';renderMed()});await page.click('#monCameras');await page.selectOption('#cameras341 select','4');
 assert.equal(await page.locator('[data-channel]').count(),4);await page.click('#cameras341 .exit');
 await page.click('[data-medtab=prescripciones]');await page.waitForTimeout(400);await page.waitForSelector('#medPres .presDailyCompactCard');
 const style=await page.locator('#medPres .presDailyCompactCard').first().evaluate(e=>[getComputedStyle(e).borderTopColor,getComputedStyle(e).backgroundColor,getComputedStyle(document.getElementById('medPanel')).backgroundColor]);
 assert.equal(style[0],'rgba(0, 0, 0, 0)');assert.notEqual(style[1],style[2]);assert.deepEqual(err,[]);
 await page.screenshot({path:'/tmp/pres'+width+'.png'});await page.close();
 console.log('PASS',width,'ADMIN, preferences, restore, unlink, phone, spelling, cameras, prescription colors');
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
