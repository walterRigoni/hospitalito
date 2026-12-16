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
    if(req.url().startsWith(url+"fonts333/"))return route.fulfill({contentType:"font/woff2",path:path.join(__dirname,"..",new URL(req.url()).pathname)});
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
  await page.waitForTimeout(500);
  const shot=async name=>process.env.HOSPITALITO_SCREENSHOTS&&page.screenshot({path:'/tmp/'+name+width+'.jpg',quality:75});
  const box=page.locator('#medIngreso .hc320Rich:visible').first(),ed=box.locator('.hc320RichInput'),bar=box.locator('.hc320RichTools');
  assert(await ed.isVisible());
  assert(!await bar.isVisible());
  await ed.focus();await page.keyboard.type('Texto de prueba');
  await ed.press('Control+a');await activate(box.locator('[data-command=bold]'));
  await activate(box.locator('[data-list=size]'));await activate(box.locator('[data-value="24"]'));
  await activate(box.locator('[data-list=foreColor]'));await activate(box.locator('[data-value="#1762b8"]'));
  assert.match(await ed.innerHTML(),/24px/);
  await activate(box.locator('[data-list=fontName]'));await activate(box.locator('[data-value="Lora"]'));
  await activate(box.locator('[data-list=hiliteColor]'));await activate(box.locator('[data-value="#ffee85"]'));
  await activate(box.locator('[data-command=justifyCenter]'));
  await shot('inline');
  await activate(box.locator('.hc333Expand'));await page.waitForTimeout(200);await shot('sheet');
  const sheet=page.locator('.hc333Sheet[open]');
  await activate(sheet.locator('.hc311Close'));await page.waitForTimeout(200);
  assert.equal(await ed.evaluate(()=>document.getSelection().toString()),'Texto de prueba');
  await ed.evaluate(e=>{const t=e.parentElement.previousElementSibling;t.value=t.value;e.blur()});
  assert.match(await ed.innerHTML(),/center.*strong.*blue.*24px.*Lora.*background-color/);
  assert(!await bar.isVisible());
  const chip=page.locator('#in_ap_chips .chip').first(),bg=b=>b.evaluate(x=>getComputedStyle(x).backgroundColor);
  const prev=await bg(chip);await activate(chip);await page.waitForTimeout(300);assert.notEqual(await bg(chip),prev);
  await page.evaluate(()=>hcSettingsOpen('personalization'));
  const font=page.locator('.hc311Font:visible').first();
  await activate(font.locator('summary'));await page.waitForTimeout(250);
  assert.equal(await font.locator('input').count(),37);assert.equal(await font.locator('fieldset').evaluate(x=>getComputedStyle(x).position),'fixed');
  await shot('font');
  await activate(font.locator('input[value=lato]'));await page.waitForTimeout(150);
  await activate(page.locator('[data-vmode=light]:visible').first());await page.waitForTimeout(150);
  await activate(page.locator('#hcSettingsCloseBtn'));
  await page.evaluate(()=>{medTab='laboratorio';renderMed();});
  await page.waitForTimeout(250);
  await page.evaluate(()=>{
   const el=document.querySelector('#medLab .labResBox')||document.querySelector('#medLab');
   el.insertAdjacentHTML('afterbegin',buildLabResultHTML({resultRows:[{label:'Glucemia',value:'99',ref:'70-110',unit:'mg/dL'},{label:'Urea',value:'65',ref:'15-45',unit:'mg/dL'}],freeNote:'Prueba de contraste'})+'<button type="button">← Volver a resultados</button>');
  });
  await page.waitForTimeout(300);await shot('light');
  const lab=await page.evaluate(()=>[document.body.dataset.hc289Mode,getComputedStyle(document.body).fontFamily,...[...document.querySelectorAll('#medLab .labResultValue,#medLab .hc333Back')].map(e=>[e.className,getComputedStyle(e).color,getComputedStyle(e).backgroundColor])]);
  assert.notEqual(lab[2][1],lab[3][1]);assert.equal(lab[4][2],'rgba(0, 0, 0, 0)');assert(lab[1].includes('Lato'));
  for(const tab of ['invasiones','laboratorio']){
   await page.evaluate(t=>{medTab=t;renderMed()},tab);await page.waitForTimeout(300);await shot(tab);
   if(tab==='invasiones'){
    const ys=await page.evaluate(()=>['invTypeSel','invDetailTxt','invStartAt','btnAddInv'].map(id=>document.getElementById(id).getBoundingClientRect().bottom));
    if(!touch)assert(Math.max(...ys)-Math.min(...ys)<3);
    await page.locator('#invTypeSel').selectOption({index:1});await activate(page.locator('#btnAddInv'));
    const action=page.locator('.hc324InvasionActions summary').first();await activate(action);
    await page.waitForFunction(()=>document.querySelector('.hc324InvasionActions summary')?.title==='Ocultar acciones');
    assert((await action.innerHTML()).includes('M4 12l5 5L20 6'));
    await activate(action);
   }
  }
  const dni=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas');
    canvas.width=160;canvas.height=100;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,160,100);ctx.fillStyle='#000';ctx.fillRect(0,0,22,22);
    let calls=0;
    window.Tesseract={createWorker:async()=>({
      recognize:async c=>{calls++;return {data:{text:c.getContext('2d').getImageData(10,10,1,1).data[0]<50?'ARGENTINA DOCUMENTO NOMBRE':'',confidence:92}};},
      setParameters:async()=>{},terminate:async()=>{}
    })};
    const result=[];
    for(let i=0;i<4;i++){
      const copy=canvas.cloneNode();copy.getContext('2d').drawImage(canvas,0,0);
      const test=window.HC292OCR.rotate(copy,i);
      const blob=await new Promise(resolve=>test.toBlob(resolve,'image/jpeg'));
      const r=await window.hc333Orientation(blob);result.push(r.certain?r.turns:-1);
    }
    const before=calls,g=document.createElement('section');document.body.append(g);
    hc316RenderDniGallery(g,{documents:[{side:'front',upright:true,data:canvas.toDataURL('image/jpeg')}]});
    await g.querySelector('img').decode();await new Promise(resolve=>setTimeout(resolve,60));
    result.push(calls-before);g.remove();return result;
  });
  assert.deepEqual(dni,[0,3,2,1,0]);
  await page.evaluate(()=>{hc289EnterClient({token:'qa',user:{username:'client',name:'Paciente de prueba',role:'cliente'}});});
  await page.waitForTimeout(500);await shot('portal');
  assert.equal(await page.locator('#hc289Portal header [data-portal-section]').count(),4);
  assert.equal(await page.locator('[data-hc310-book]:visible').innerText(),'Nuevo Turno');
  assert.deepEqual(errors,[]);console.log(width,'PASS editor, preferences, labs, navigation, invasions, DNI, portal');
  await page.close();
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
