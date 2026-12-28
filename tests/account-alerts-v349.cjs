const fs = require('node:fs');
const { chromium } = require('playwright');
const path = require('node:path');
const file = process.argv[2] || path.join(__dirname,'../index.html');
const html = fs.readFileSync(file,'utf8');
const url = 'https://hospitalito-audit.test/';
const widths = process.env.HOSPITALITO_QA_WIDTH ? [Number(process.env.HOSPITALITO_QA_WIDTH)] : [1280,390];
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});

try {
 for(const width of widths){
  const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block',isMobile:width<800,hasTouch:width<800});
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const req=route.request();if(req.url()===url)return route.fulfill({contentType:'text/html',body:html});
    let action;try{action=req.postDataJSON()?.action;}catch{}
    const result=action==='publicBranding'?{ok:true,settings:{programName:'Hospitalito'}}:action==='calendar'?{ok:true,days:[]}:action==='directory'?{ok:true,institutions:[],providers:[]}:{ok:true,visits:[],appointments:[],reports:[],prescriptions:[],services:[],items:[]};
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
  });
  await page.goto(url);
  await page.waitForSelector('#loginPass',{timeout:8000});
  await page.evaluate(()=>{
    session={username:'qa',role:'medico',institutionId:'inst',name:'Profesional de prueba'};
    getCurrentUser=()=>({id:'qa',...session,active:true});
    saveJSON(LS.users,[getCurrentUser()]);saveJSON(LS.session,session);
    saveJSON(LS.patients,[{id:'p',dni:'00000001',lastName:'Paciente',firstNames:'Prueba',hc:'QA-1'}]);
    saveJSON(LS.beds,[{id:'UTI-1',area:'UTI',bed:'1',label:'UTI 1'}]);
    saveJSON(LS.registry,[{id:'a',patientId:'p',active:true,bedId:'UTI-1',admDateTime:isoNowLocalFull()}]);
    hcBackendConfigured=()=>false;hc270CheckScope=()=>{};hcBackendScheduleUrgentPush=()=>{};hcBackendMarkLocalSavedSoon=()=>{};
    const now=Date.now(),day=isoNowLocalFull().slice(0,10),inst=localStorage.getItem(LS.backendRegistryId)||'inst';
    localStorage.setItem('hc306.shift.'+inst+'.qa',JSON.stringify({id:'workshift:'+inst+':qa:'+day,kind:'work_shift',user:'qa',institutionDataId:inst,dateLocal:day,startDateTime:new Date(now-3600000).toISOString(),endDateTime:new Date(now+3600000).toISOString(),services:['UTI']}));
    selectedPatientId='p';medTab='ingreso';showAppByRole('medico');renderMed();
  });
  page.setDefaultTimeout(4500);
  const assert=require('node:assert/strict');
  const touch=width<800;
  const activate=b=>touch?b.tap():b.click();
  const menu=page.locator('#hc289AccountMenu'), avatar=page.locator('#btnAccount');
  const item=key=>menu.locator('[data-hc289-menu="'+key+'"]');
  const checkAlerts=async expected=>page.waitForFunction(expected=>{
    const flag=(selector,pseudo='::after')=>{
      const el=document.querySelector(selector);
      if(!el)return null;
      const style=getComputedStyle(el,pseudo);
      return style.backgroundImage.includes('data:image/svg+xml')&&parseInt(style.width)>=16&&style.content!=='none';
    };
    const flags=[flag('#medCenso [data-bed-id="UTI-1"]'),flag('#pacHdrBar .l1','::before'),flag('[data-medtab=laboratorio]')];
    return flags.every((value,i)=>value===expected[i]);
  },expected,{timeout:2500});
  async function show(button){
    if(touch)await button.tap();else await button.hover();
    await menu.waitFor();
    assert.equal(await button.getAttribute('aria-expanded'),'true');
    assert.equal(await page.locator('[data-hc321-account-menu],#hc314AccountMenuTrigger').count(),0);
    const r=await menu.boundingBox(),size=page.viewportSize();
    assert(r.x>=0&&r.x+r.width<=size.width&&r.height<=size.height*.56);
    const exit=await item('logout').boundingBox();
    assert(exit.y+exit.height<=size.height);
    assert(await item('account').isVisible()&&await item('notifications').isVisible()&&await item('settings').isVisible());
  }
  await avatar.waitFor();
  await page.locator('#whoami').waitFor();
  const name=await page.locator('#whoami').boundingBox(),button=await avatar.boundingBox();
  assert(name.x+name.width<=button.x&&button.x+button.width>=width-18);
  const row='#medCenso [data-bed-id="UTI-1"]',head='#pacHdrBar .l1',tab='[data-medtab=laboratorio]';
  await page.evaluate(()=>{
    hc282ReceiveDoctorAlerts(['labResults','prescripciones'].map((field,i)=>({
      bucket:'clinical',record_id:'p::'+field,writer:'qa-other',updated_at:new Date().toISOString(),sync_seq:i+1
    })));
  });
  await page.waitForSelector('#pacHdrBar .hc282PatientUnread',{state:'attached'});
  await checkAlerts([true,true,true]);
  assert.match(await page.locator(row+' .hcCensusPatient').getAttribute('title'),/Laboratorio/);
  assert.equal(await page.locator(head).evaluate(el=>getComputedStyle(el).borderBottomWidth),'0px');
  await page.locator(tab).first().evaluate(b=>b.click());
  await page.waitForFunction(()=>!document.querySelector('[data-medtab=laboratorio].doctorModuleUnread'));
  await checkAlerts([true,true,false]);
  await page.locator('[data-medtab=prescripciones]').first().evaluate(b=>b.click());
  await page.waitForFunction(()=>!document.querySelector('#pacHdrBar .hc282PatientUnread'));
  await checkAlerts([false,false,false]);
  assert.doesNotMatch(await page.locator(row+' .hcCensusPatient').getAttribute('title'),/Cambios nuevos/);
  await page.locator(tab).first().evaluate(b=>b.classList.add('hc288VancoUnread'));
  await checkAlerts([false,false,true]);
  await page.locator(tab).first().evaluate(b=>{b.classList.remove('hc288VancoUnread');b.classList.add('hcNurseTabAlert');});
  await checkAlerts([false,false,true]);
  await page.locator(tab).first().evaluate(b=>b.classList.remove('hcNurseTabAlert'));
  if(touch){
    await show(avatar);
    await avatar.tap();await menu.waitFor({state:'hidden'});
    assert.equal(await avatar.getAttribute('aria-expanded'),'false');
    assert(!await page.locator('#hcSettingsModal.show').count());
  }else{
    await page.locator('#whoami').hover();await menu.waitFor();
    await item('account').hover();await page.waitForTimeout(410);
    assert(await menu.isVisible());
    await page.mouse.move(5,150);await menu.waitFor({state:'hidden'});
    await avatar.press('Enter');await menu.waitFor();
    await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'});
  }
  await show(avatar);
  assert(await menu.locator('button').count()<=7);
  await activate(item('more'));
  await item('booking-alerts').waitFor();
  assert(await item('logout').isVisible());
  assert(await item('outpatient').isVisible()&&await item('chat').isVisible());
  await activate(item('back'));
  await activate(item('settings'));
  await page.locator('#hcSettingsModal.show').waitFor();
  assert.equal(await page.locator('#hcSettingsNav [data-hcs-section=members]').count(),1);
  await activate(page.locator('#hcSettingsCloseBtn'));
  await activate(avatar);if(touch)await item("account").tap();
  await page.locator('#hcSettingsContent [data-hc314-profile-page]').waitFor();
  await activate(page.locator('#hcSettingsCloseBtn'));
  if(touch){
    await page.setViewportSize({width:740,height:340});
    await show(avatar);await item('logout').tap({trial:true});
    await page.touchscreen.tap(15,265);await menu.waitFor({state:'hidden'});
    await page.setViewportSize({width,height:900});
  }else{
    await avatar.press('ArrowDown');await page.keyboard.press('End');
    assert(await item('logout').evaluate(b=>document.activeElement===b));
    await page.keyboard.press('Escape');
    await menu.waitFor({state:'hidden'});
  }
  for(const mode of ['telemedicine','office','home','transport']){
    await page.evaluate(mode=>{
      saveJSON(LS.globalAuthUser,{username:'qa',name:'Profesional de prueba',role:'medico'});
      localStorage.setItem(LS.globalAuthToken,'fixture-professional');
      return hc297Workspace(mode);
    },mode);
    const profile=page.locator('#hc297Workspace [data-pro-profile]');
    await show(profile);
    assert(await item('agenda').isVisible()&&await item('private-workspaces').isVisible());
    await activate(item('notifications'));
    await page.locator('#hcSettingsModal.show .hc319Alerts').waitFor();
    await activate(page.locator('#hcSettingsCloseBtn'));
    await activate(profile);if(touch)await item("account").tap();
    await page.locator('#hcSettingsContent [data-hc314-profile-page]').waitFor();
    await activate(page.locator('#hcSettingsCloseBtn'));
  }
  if(touch)await page.setViewportSize({width:740,height:340});
  await show(page.locator('#hc297Workspace [data-pro-profile]'));
  await activate(item('logout'));
  await page.locator('#loginWrap #loginPass').waitFor();
  assert(!await menu.isVisible());
  if(touch)await page.setViewportSize({width,height:900});
  await page.evaluate(()=>{hc289EnterClient({token:'qa',user:{username:'client',name:'Paciente de prueba',role:'cliente'}});});
  await show(page.locator('#hc289PortalAccount'));
  assert.equal(await menu.locator('button').count(),4);
  await activate(item('logout'));
  await page.locator('#loginWrap #loginPass').waitFor();
  assert(!await menu.isVisible());
  assert.deepEqual(errors,[]);
  console.log(width,'PASS account menus, profile, notifications, exit and unread markers');
  await page.close();
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
