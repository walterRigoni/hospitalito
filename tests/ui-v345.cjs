const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),fixture=require('./fixture-v338.cjs');
(async()=>{
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
try{
for(const width of [390,1280]){
 const phone=width===390;
 const p=await b.newPage({viewport:{width,height:865},serviceWorkers:'block',isMobile:phone,hasTouch:phone,...(phone?{userAgent:'Mozilla/5.0 (Linux; Android 14) Chrome/128.0 Mobile Safari/537.36'}:{})});
 p.setDefaultTimeout(8500);const errors=[],ops=[];
 p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});p.on('dialog',d=>d.accept());
 const url='https://fixture.invalid/';let granted=false;const created={login:false};
 await p.route('**/*',async r=>{
  const req=r.request();
  if(req.resourceType()==="script")return r.fulfill({body:"",contentType:"text/javascript"});
  if(req.method()==='POST'){
   const a=req.postDataJSON();
   if(a.action==='register'){created.inst=a.institutionId;created.token=a.token}
   if(a.action==='registerProfessional')created.pro=true;
   if(a.action==='authenticateUser')created.login=true;
   if(a.action==='people-link')created.linked=a.username;
  }
  if(req.url()===url)return r.fulfill({body:fs.readFileSync('index.html'),contentType:'text/html'});
  if(req.url().endsWith('/hospitalito-setup')){
   const data=req.postDataJSON(),a=data.action;ops.push(a);
   if(a==='enter'&&data.password!=='test')return r.fulfill({status:403,json:{ok:false}});

   if(a==='workspace-members'){
    await new Promise(resolve=>setTimeout(resolve,450));
    return r.fulfill({json:{ok:true,members:[{username:'member',name:'Persona sintética',role:'administrativo'}]}});
   }
   if(a==='workspace-send'||a==='workspace-messages')return r.fulfill({json:{ok:true,messages:a==='workspace-send'?[{sender_name:'ADMIN',body:data.body,mine:true,created_at:new Date().toISOString()}]:[]}});
   if(a==='workspace-profile')return r.fulfill({json:{ok:true,details:{phone:'3511234567'},revision:1}});
   if(a==='people-search')return r.fulfill({json:{ok:true,kind:data.query.length===11?'cuil':data.query==='23456789'?'dni':'username',match:data.query==='example'?{name:'Profesional de prueba',username:'example',role:'medico',joined:granted}:null}});
   if(a==='people-link'||a==='people-create')granted=true;
   if(a==='people-remove')granted=false;
   return r.fulfill({json:{ok:true,...(a==='enter'?{visit:'visit',ticket:'ticket'}:a==='bind'||a==='read'?{device:'fixture',staffReady:a==='bind',institution:{id:'fake',name:'Instituto sintético',line1:'Equipo A',revision:2}}:(a.startsWith('people-')||a==='personal')?{site:'fake',users:[{name:'Cliente ficticio',username:'client',role:'cliente'},...(granted?[{username:'example',name:'Profesional de prueba',role:'medico'}]:[])]}:{})}})
  }
  return r.fulfill({json:{ok:true}})
 });
 await p.goto(url);await p.waitForSelector('#hc289RegisterLink');
 const login=async pass=>{await p.fill('#loginUser','admin');await p.fill('#loginPass',pass);await p.press('#loginPass','Enter')};
 const menu=async key=>{if(phone)await p.tap('#btnAccount');else await p.hover('#btnAccount');await p.click('#hc289AccountMenu [data-hc289-menu='+key+']')};
 for(const mode of ['light','dark']){
 await p.evaluate(mode=>{localStorage.setItem('hc289.visual.local',JSON.stringify({mode,color:'blue'}));hc289ApplyVisual()},mode);
 await p.waitForTimeout(150);
 if(!phone){
  const button=p.locator('#btnLogin');await button.hover();await p.waitForTimeout(160);
  assert.match(await button.evaluate(e=>getComputedStyle(e).filter),/brightness/);await p.mouse.move(0,0);
 }
 await p.screenshot({path:'/tmp/login342'+mode+width+'.png'});
 const dims=await p.evaluate(()=>{const c=document.querySelector('#loginWrap>.card').getBoundingClientRect(),l=document.querySelector('.brand342').getBoundingClientRect();return [c.left,l.right,c.top,l.bottom,document.documentElement.scrollWidth]});
 assert.ok(phone?dims[2]>=dims[3]:dims[0]>dims[1]);assert.ok(dims[4]<=width+1)
 }
 await login('wrong');await p.waitForFunction(()=>!document.querySelector('#loginPass').value);
 assert.equal(await p.locator('#seed342').count(),0);
 await login('test');const s=p.locator('#seed342');await s.waitFor();await p.waitForTimeout(350);
 await p.screenshot({path:'/tmp/seed342'+width+'.png'});
 assert.equal(await s.locator('input').count(),2);assert.equal(await s.locator('nav button').count(),7);
 assert.equal(await p.locator('#access337').count(),0);assert.equal(await p.locator('#whoami').innerText(),'ADMIN');
 assert.equal(await p.evaluate(()=>!!session),false);assert.equal(await p.evaluate(()=>phone341()),phone);
 await s.locator('[data-tab=users]').click();assert.equal(await s.locator('form').count(),0);assert.ok(!ops.includes('people-list'));
 await s.locator('nav [data-tab=conf]').click();await menu('settings');
 await p.waitForSelector('#hcSettingsContent [data-vmode]');await p.click('#hcSettingsContent [data-vmode=light]');
 await p.screenshot({path:'/tmp/settings342'+width+'.png'});
 await p.click('#hcSettingsCloseBtn');
 await s.locator('[name=site]').fill('Instituto sintético');
 await s.locator('[name=password]').fill('demo');await s.locator('button.primary').click();
 await s.locator('[data-modify344]').waitFor();
 await p.evaluate(()=>{const d=Date.now;Date.now=()=>d()+125000});
 await p.screenshot({path:'/tmp/inst344'+width+'.png'});
 await s.locator('[data-modify344]').click();await p.waitForTimeout(150);assert(ops.includes('activity'));
 await p.evaluate(()=>{const d=Date.now;Date.now=()=>d()-125000});
 assert.equal(await s.locator('[name=line1]').inputValue(),'Equipo A');

 await s.locator('form [data-tab=conf]').click();
 if(phone)await menu('account');else await p.click('#btnAccount');await p.waitForSelector('.hc318PortraitRow');
 await p.waitForSelector('.strip347 a[href="tel:+543511234567"]');
 await p.screenshot({path:'/tmp/profile344'+width+'.png'});
 await p.click('#hcSettingsCloseBtn');
 await menu('members');await p.waitForSelector('[data-peer]');await p.waitForTimeout(240);assert.match(await p.locator('[data-peer]').first().innerText(),/Persona/);await p.screenshot({path:'/tmp/list'+width+'.png'});await p.click('[data-peer] b');await p.screenshot({path:'/tmp/thread'+width+'.png'});await p.fill('.comm344 textarea','Mensaje privado');await p.click('.comm344 [type=submit]');await p.waitForSelector('.messages344 .own344');await p.screenshot({path:'/tmp/messages'+width+'.png'});
 await p.click('#hcSettingsCloseBtn');await menu('chat');await p.fill('.comm344 textarea','Comunicado');await p.click('.comm344 [type=submit]');await p.waitForSelector('.messages344 .own344');
 await p.click('#hcSettingsCloseBtn');
 assert.equal(await s.locator('.actions342').count(),0);
 assert.deepEqual(await s.locator('nav button').evaluateAll(ns=>ns.map(x=>x.dataset.tab)),['guardia','consultorios','intern','turnos','arch','users','conf']);
 await s.locator('nav [data-tab=users]').click();
 const start=async()=>{await s.locator('[data-pro]').click();return s.locator('[name=query]')};
 const submit=s.locator('form [type=submit]');
 await (await start()).fill('example');await s.locator('[name=role]').selectOption('medico');
 assert.equal(await submit.innerText(),'Añadir a la Institución');await submit.click();
 await s.locator('[data-edit]').waitFor();
 await (await start()).fill('example');await s.getByText('Usuario ya incorporado').waitFor();
 assert(await submit.isDisabled());await s.locator('[data-close]').click();
 await s.locator('[data-filter]').selectOption('cliente');assert.equal(await s.locator('article').count(),1);
 await s.locator('[data-filter]').selectOption('');await s.locator('[data-edit]').click();
 await s.locator('[name=role]').selectOption('admin');await s.locator('form button.primary').click();await s.locator('form').waitFor({state:'hidden'});
 await s.locator('[data-remove]').click();await s.locator('[data-edit]').waitFor({state:'hidden'});
 const input=await start();
 for(const [v,k] of [['staff343','username'],['23456789','dni'],['20234567897','cuil']]){
  await input.fill(v);await s.getByText('Crear usuario y añadir').waitFor();assert.equal(await s.locator('input[name='+k+']').count(),0)
 }
 await s.locator('[name=name]').fill('Usuario nuevo');await s.locator('[name=username]').fill('example');await s.locator('[name=dni]').fill('23456789');await s.locator('[name=role]').selectOption('medico');
 await p.screenshot({path:'/tmp/add343'+width+'.png',fullPage:true});
 assert.equal(await s.evaluate(d=>document.documentElement.scrollWidth<=innerWidth+1),true);
 await submit.click();await s.locator('[data-edit]').waitFor();
 await s.locator('[data-client]').click();await p.waitForSelector('#hc289Signup');await p.screenshot({path:'/tmp/signup'+width+'.png'});
 assert.equal(await p.locator('#hc289Signup input[type=file]').count(),0);await p.evaluate(()=>{window.hc323VerifyEmail=async()=> 'verified-synthetic'});
 const f=p.locator('#hc289Signup');
 await f.locator('[name=username]').fill('example@example.invalid');await f.locator('[name=password]').fill('synthetic-password');
 for(const [name,v] of Object.entries({name:'Cuenta de prueba',dni:'00000001',dob:'1990-01-01'}))await f.locator('[name='+name+']').fill(v);
 await f.locator('[name=confirmedData]').check();await f.locator('button[type=submit]').click();
 await p.waitForFunction(()=>document.querySelector('#seed342 [data-note]')?.innerText.includes('cliente creada'),null,{timeout:11000});
 assert.equal(created.inst,'fake');assert.equal(created.token,'');assert.equal(created.login,false);
 await p.reload();await s.locator('[data-modify344]').waitFor();assert(ops.includes('resume'));
 await p.evaluate(()=>localStorage.setItem(seedKey344,JSON.stringify({...loadJSON(seedKey344,null),at:1})));
 await p.reload();
 if(!phone){await p.fill('#setupLock344 input','test');await p.click('#setupLock344 .primary')}
 await s.locator('[data-modify344]').waitFor();assert.equal(await p.locator('#setupLock344').count(),0);
 await menu('logout');await p.reload();await p.waitForSelector('#loginUser');assert.equal(await p.evaluate(()=>localStorage.getItem(seedKey344)),null);await login('test');await s.locator('[data-modify344]').waitFor();
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('hc.setup341.prefs'))),{mode:'light'});

 await s.locator('nav [data-tab=users]').click();await s.locator('[data-edit]').waitFor();
 assert.equal(await s.locator('input[type=password]').count(),0);assert(!ops.includes('people-enable'));
 await p.evaluate(()=>hcSettingsOpen('privacy'));
 await p.locator('#hcSettingsContent').getByText('Desvincular este equipo').evaluate(b=>b.click());
 await s.locator('[name=site]').waitFor();assert.equal(await p.evaluate(()=>localStorage.getItem('hc.setup341.device')),null);
 await menu('logout');await s.waitFor({state:'hidden'});

 assert.ok(['people-link','people-create','people-remove','people-role','read','unlink'].every(k=>ops.includes(k)));
 assert.equal(await p.locator('#link343,#device336').count(),0);
 await p.evaluate(()=>{session={role:'admin',username:'personal',institutionId:'fake'};saveJSON(LS.session,session);localStorage.setItem(LS.globalAuthToken,'fake');document.getElementById('appAdmin').style.display='block';document.getElementById('loginWrap').style.display='none';setAdminTab('users')});
 await p.waitForSelector('#personal343 article');assert.equal(await p.locator('#adminUsers:visible').count(),0);
 assert.equal(await p.locator('#personal343 [data-client]').count(),1);
 assert.equal(await p.locator('#personal343 :is([data-edit],[data-pro],[data-remove])').count(),0);
 await p.evaluate(()=>{setAdminTab('conf');hcSettingsOpen('privacy')});
 assert.equal(await p.locator('#personal343 input').count(),0);assert.equal(await p.locator('#adminConf:visible').count(),0);
 await p.waitForSelector('#hcSettingsContent [data-rename343]',{state:'attached'});
 assert.deepEqual(errors,[]);await p.close();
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
