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
    saveJSON(LS.registry,[{id:'a',patientId:'p',active:true,bedId:'UTI-1',admDateTime:isoNowLocalFull()}]);
    hcBackendConfigured=()=>false;hc270CheckScope=()=>{};hcBackendScheduleUrgentPush=()=>{};hcBackendMarkLocalSavedSoon=()=>{};
    const now=Date.now(),day=isoNowLocalFull().slice(0,10),inst=localStorage.getItem(LS.backendRegistryId)||'inst';
    localStorage.setItem('hc306.shift.'+inst+'.qa',JSON.stringify({id:'workshift:'+inst+':qa:'+day,kind:'work_shift',user:'qa',institutionDataId:inst,dateLocal:day,startDateTime:new Date(now-3600000).toISOString(),endDateTime:new Date(now+3600000).toISOString(),services:['UTI']}));
    selectedPatientId='p';medTab='ingreso';showAppByRole('medico');renderMed();
  });
  page.setDefaultTimeout(4500);
  const assert=require('node:assert/strict');
  const modal=page.locator('#hcSettingsModal'), toggle=page.locator('#hcSettingsMenuBtn'), nav=page.locator('#hcSettingsNav'), side=page.locator('#hcSettingsSidebar'),sep=page.locator('#hcSettingsDivider');
  const item=id=>nav.locator('[data-hcs-section="'+id+'"]');
  const open=()=>page.evaluate(()=>hcSettingsOpen('account'));
  const close=()=>page.locator('#hcSettingsCloseBtn').click();
  const workspace=async mode=>{
   await page.evaluate(mode=>{
     session.role='medico';
     saveJSON(LS.globalAuthUser,{username:'qa',name:'Profesional de prueba',role:'medico'});
     localStorage.setItem(LS.globalAuthToken,'fixture-professional');
     return hc297Workspace(mode);
   },mode);
   assert.equal(await page.locator('#hc297Workspace [data-settings]').count(),0);
   const account=page.locator('#hc297Workspace [data-pro-profile]');
   if(mobile)await account.tap();else await account.hover();
   await page.locator('[data-hc289-menu=settings]').click();
  };
  const mobile=width<=900;
  const click=locator=>mobile?locator.tap():locator.click();
  const visible=async expected=>{
    assert.equal(await toggle.getAttribute('aria-expanded'),String(expected));
    assert.equal(await side.isVisible(),expected);
    assert.equal(await sep.isVisible(),expected&&page.viewportSize().width>900);
    assert.equal(await side.evaluate(e=>e.inert),!expected);
    assert.equal(await page.locator('#hcSettingsContent').evaluate(e=>e.inert),page.viewportSize().width<=900&&expected);
  };
  const ensureOpen=async()=>{if(!await side.isVisible())await click(toggle);await visible(true);};
  const checkWidth=async px=>assert.equal((await side.boundingBox()).width,px);
  const drag=async delta=>{
    const r=await sep.boundingBox();
    const x=r.x+r.width/2,y=r.y+r.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+delta,y,{steps:8});await page.mouse.up();
  };
  await open();
  await visible(!mobile);
  await ensureOpen();
  await click(toggle);await visible(false);
  assert.equal((await page.locator('#hcSettingsContent').boundingBox()).width,width);
  await click(toggle);await visible(true);
  if(mobile){
    await page.keyboard.press('Escape');await visible(false);
    await ensureOpen();await page.touchscreen.tap(width-10,300);await visible(false);
    await ensureOpen();
  }else{
    await checkWidth(280);await drag(102);await checkWidth(382);
    await click(toggle);await visible(false);await ensureOpen();await checkWidth(382);
    await drag(-211);await checkWidth(220);await drag(340);await checkWidth(480);
    await sep.dblclick();await checkWidth(280);await sep.press('ArrowRight');await checkWidth(290);
    await drag(85);await checkWidth(375);
    await page.setViewportSize({width:850,height:720});await side.waitFor({state:"hidden"});await visible(false);
    await click(toggle);await visible(true);await page.setViewportSize({width,height:800});await sep.waitFor();await visible(true);await checkWidth(375);
    await close();await open();await checkWidth(375);
    await page.evaluate(()=>{session.username='otra';hcSettingsOpen()});await checkWidth(280);
    await page.evaluate(()=>{session.username='qa';hcSettingsOpen()});await checkWidth(375);
    await sep.press('Home');await checkWidth(220);
  }
  await click(item('privacy'));
  await page.locator('#hcsPassCurrent').fill('texto de prueba');
  await click(toggle);await click(toggle);
  assert.equal(await page.locator('#hcsPassCurrent').inputValue(),'texto de prueba');
  await close();
  const base=['account','privacy','signature','members','institutions','personalization','notifications','accessibility','sessions','data','support','diagnostics','logout'];
  for(const mode of ['medico','admin','telemedicine','office','home','transport']){
    const pro=!['admin','medico'].includes(mode);
    if(pro)await workspace(mode);
    else {await page.evaluate(role=>session.role=role,mode);await open();}
    await ensureOpen();
    const sections=await nav.locator('button').evaluateAll(bs=>bs.map(b=>b.dataset.hcsSection));
    const expected=pro?base.concat('private-workspaces','agenda','alerts'):base.filter(id=>id!=='signature'||mode!=='admin');
    assert.deepEqual(sections.slice().sort(),expected.sort());
    const groups=await nav.locator('.hcSettingsNavGroup').allInnerTexts();
    assert.equal(groups.length,new Set(groups).size);
    for(const id of sections){
      await ensureOpen();
      const label=item(id).locator('span > span').first();
      const title=await label.innerText();
      assert(title.length>=4);
      assert(await label.evaluate(e=>e.offsetWidth>0&&e.scrollWidth<=e.clientWidth+1),title);
      await click(item(id));
      await visible(!mobile&&id!=="members");
      await page.waitForTimeout(90);
      assert.equal(await page.locator('#hcSettingsSectionTitle').innerText(),title);
      assert.equal(await nav.locator('[aria-current=page]').count(),1);
      const box=page.locator('#hcSettingsContent');
      assert((await box.innerText()).trim().length>3,mode+' '+id);
      const over=await box.evaluate(e=>e.scrollWidth-e.clientWidth);
      assert(over<=2,mode+' '+id+' overflow '+over);
      if(id==='members'){
        const search=page.locator('.find345 input');
        await search.fill('consulta');
        await page.evaluate(()=>window.hcSettingsRefreshMembers());
        assert.equal(await search.inputValue(),'consulta');
        if(!pro){
          await click(page.locator('.general345'));
          await click(page.locator('.bar345 [data-do=back]'));
          await click(page.locator('#hc289Professionals'));
          assert.equal(await page.evaluate(()=>!!document.elementFromPoint(innerWidth/2,innerHeight/2).closest('#hc278ProfessionalsModal')),true);
          if(mobile)await click(page.locator('#hc278ProfessionalsClose'));else await page.keyboard.press('Escape');
          assert(await modal.isVisible());
          assert(!await page.locator('#hc278ProfessionalsModal').isVisible());
        }
      }
    }
    await close();
    console.log(width,mode,sections.length,'OK');
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
