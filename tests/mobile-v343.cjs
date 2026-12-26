const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',hasTouch:true,isMobile:true});
 p.setDefaultTimeout(6000);
 let pass=false;const errors=[],auth=[];p.on('pageerror',e=>errors.push(e.message));
 const user={username:'synthetic',name:'Hospitalito',role:'superadmin',isGlobalAdmin:true,active:true};
 const data={ok:true,global:true,settings:{collectionEnabled:false,defaultTrialDays:30},memberships:[],accounts:[],contracts:[{institution_id:'ficticia',state:'free',payload:{customer:{name:'Clínica del Valle'},trialEnd:'2027-02-23',amountCents:250000}}],institutions:[{id:'ficticia',name:'Clínica del Valle',active:true},{id:'test-hospital',name:'Centro de atención ambulatoria',active:true},{id:'hc284-12abcd-12345678',name:'Prueba privada v284 hc284-12abcd-12345678'}],users:[],invoices:[],payments:[]};
 const url='https://hospitalito-audit.test/';
 await p.route('**/*',async r=>{
 const u=r.request().url();if(u===url)return r.fulfill({path:'index.html'});
 let a={};try{a=r.request().postDataJSON()||{}}catch{}
 if(a.action==='registerProfessional')auth.push('created');if(a.action==='authenticateUser')auth.push(a.username);
 const json=a.action==='reveal'&&a.password==='fixture-pass'?{ok:true,initial:'historical-fixture'}:a.action==='authenticateUser'?{ok:true,user,token:'synthetic',institutions:[]}:a.action==='overview'||a.action==='platformOverview'?data:a.action==='resolveBackend'&&pass?{ok:true,actor:'synthetic',deviceToken:'device',seedAdminToken:'test-seed',expiresAt:'2030-01-01',institution:{id:'site',name:'Sede',dataInstitutionId:'data'},backend:{id:'data',name:'Sede',authInstitutionId:'site',dataInstitutionId:'data'}}:a.action==='resolveBackend'?{ok:false,error:'Revisá la institución y las credenciales.'}:{ok:true,settings:{},notifications:[],users:[],days:[],institutions:[],providers:[],bookings:[]};
 return r.fulfill({json,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}})
 });
 await p.goto(url);await p.click('#device336');await p.waitForSelector('#access337');assert.equal(auth.length,0);
 await p.fill('#access337 [name=username]','synthetic');await p.fill('#access337 [name=personal]','clave-ficticia');await p.fill('#access337 [name=site]','test');await p.fill('#access337 [name=inst]','test');await p.click('#access337 button[type=submit]');
 await p.waitForFunction(()=>document.querySelector('#access337 [role=status]').innerText.includes('credenciales'));assert.deepEqual(auth,['synthetic']);assert.equal(await p.evaluate(()=>localStorage.getItem('hc.session')),null);
 pass=true;
 await p.fill('#access337 [name=personal]','clave-ficticia');await p.fill('#access337 [name=inst]','test');
 await p.click('#access337 button[type=submit]');
 await p.waitForFunction(()=>session?.localSeed&&session.deviceOwner==='synthetic'&&session.institutionId==='site'&&hcSeedAdminInstitutionReady());
 assert.equal(await p.locator('#access337').count(),0);
 await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await p.goto(url);await p.waitForSelector('#loginUser');
 await p.evaluate(()=>{for(const n of ['synthetic','local'])localStorage.setItem('hc289.visual.'+n,JSON.stringify({color:'default',mode:'light'}))});
 await p.fill('#loginUser','synthetic');await p.fill('#loginPass','test');await p.click('#btnLogin');
 await p.waitForSelector('#customers335 [data-open]');await p.waitForTimeout(600);
 if(process.env.OUTPUT)await p.screenshot({path:process.env.OUTPUT+'/light.png'});
 assert.equal(await p.locator('[data-open].btn:visible').count(),2);
 const dimensions=async()=>p.evaluate(()=>{const el=document.querySelector('#hc231PlatformPage'),top=document.querySelector('.hc304Mainbar').getBoundingClientRect().bottom;return {top,content:el.getBoundingClientRect().top,overflow:el.scrollWidth-el.clientWidth,cut:[...el.querySelectorAll('#customers335 button,#customers335 input,#customers335 select')].filter(b=>b.clientWidth&&b.scrollWidth>b.clientWidth+3).map(b=>b.name||b.innerText)}});
 for(const width of [320,360,390,412,480,768,1024,1366]){
 await p.setViewportSize({width,height:840});await p.waitForTimeout(190);
 const d=await dimensions();console.log(width,d);assert(d.top<=d.content+1&&d.overflow<=1);assert.deepEqual(d.cut,[])
 }
 await p.setViewportSize({width:390,height:844});await p.click('[data-tests]');assert.equal(await p.locator('.customer335').count(),1);await p.click('[data-tests]');
 for(const k of ['merchant','patient','professional','institution'])await p.click('[data-kind='+k+']');

 await p.click('[data-kind=professional]');
 const newButton=p.locator('#customers335 [data-new]');assert.equal(await newButton.getAttribute('aria-label'),'Nuevo profesional');
 console.log('new',await dimensions());await newButton.click();
 await p.evaluate(()=>{window.hc323VerifyEmail=async()=> 'verified-synthetic';window.hcPrepareSignatureDataURL=async()=> 'data:image/png;base64,iVBORw0KGgo=';});
 const file=async color=>({name:'example.png',mimeType:'image/png',buffer:Buffer.from(await p.evaluate(color=>{const c=document.createElement('canvas');c.width=500;c.height=310;const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,500,310);g.fillStyle='#111';g.font='28px sans-serif';g.fillText('DOCUMENTO FICTICIO',16,80);return c.toDataURL().split(',')[1]},color),'base64')});
 const pro=p.locator('[data-professional-signup]');
 await pro.locator('[name=role]').selectOption('medico');
 for(const [name,v] of Object.entries({name:'Prueba Profesional',dni:'00000001',cuil:'20000000019',email:'pro@fixture.invalid',professionalTitle:'Medicina',licenseNumber:'QA-001',specialty:'Prueba',password:'synthetic-password',repeat:'synthetic-password'}))await pro.locator('[name='+name+']').fill(v);
 await pro.locator('[name=signatureFile]').setInputFiles(await file('white'));await pro.locator('[data-sign-preview]').waitFor();await pro.locator('[name=confirmed]').check();await pro.locator('button[type=submit]').click();
 await pro.waitFor({state:'hidden'});

 assert(auth.includes('created'));
 await p.click('[data-kind=institution]');
 await p.click('#customers335 [data-open="0"]');await p.getByText('Ver clave inicial',{exact:true}).first().click();
 assert.equal(await p.locator('#initial341').getByText('historical-fixture').count(),0);
 await p.fill('#initial341 input','fixture-pass');await p.click('#initial341 button[type=submit]');
 await p.waitForSelector('#initial341 button:has-text("Copiar clave inicial")');await p.click('#initial341 .exit');
 console.log('edit',await dimensions());if(process.env.OUTPUT)await p.screenshot({path:process.env.OUTPUT+'/edit.png'});await p.click('#customers335 [data-back]');
 await p.click('[data-tools]');await p.getByRole('button',{name:'Administración técnica',exact:true}).last().click();await p.waitForTimeout(250);
 console.log('tech',await dimensions());if(process.env.OUTPUT)await p.screenshot({path:process.env.OUTPUT+'/tech.png'});
 await p.evaluate(()=>hc300ReturnLogin());await p.waitForSelector('#loginWrap',{state:'visible'});await p.waitForTimeout(500);
 assert.equal(await p.locator('#hc289ManagePortal').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS admin, acceso normal, filtros, clientes y gestión')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
