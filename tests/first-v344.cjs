const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 try{
 const p=await b.newPage({viewport:{width:390,height:855},serviceWorkers:'block'});
 p.setDefaultTimeout(7000);
 const errors=[],received=[];p.on('pageerror',e=>errors.push(e.message));
 const url='https://fixture.invalid/';
 await p.route('**/*',r=>{
   const req=r.request();if(req.url()===url)return r.fulfill({path:'index.html'});
   if(req.resourceType()==='script')return r.fulfill({body:'',contentType:'text/javascript'});
   const q=req.method()==='POST'?req.postDataJSON():{};received.push(q.action);
   if(q.action==='authenticateUser'&&q.password==='20234567897')return r.fulfill({status:400,json:{ok:false,error:'Usuario o contraseña incorrectos.'}});
   if(q.action==='activate')assert.equal(q.cuil,'20234567897');
   const user={username:'demo',name:'Alta ficticia',role:'cliente'};
   const json={ok:true,user,token:'fake',institutions:[],members:[],providers:[],bookings:[],orders:[],results:[],admissions:[],privateVisits:[],notifications:[],documents:[],client:{legal_name:'Cliente de prueba',profile:{}},verifications:[]};
   if(q.action==='addMyIdentityDocuments'){assert(q.document.data.startsWith('data:image/jpeg'));assert(q.documentBack.data!==q.document.data)}
   return r.fulfill({json})
 });
 await p.goto(url);await p.waitForSelector('#hc289RegisterLink');
 await p.click('#hc289RegisterLink');await p.click('[data-office344]');
 await p.evaluate(()=>window.hc323VerifyEmail=async()=>'verified');
 for(const [k,v] of Object.entries({name:'Secretaría de ejemplo',email:'qa@example.invalid',dni:'23456789',cuil:'20234567897',password:'Prueba.12345',again:'Prueba.12345'}))await p.fill('#office344 [name='+k+']',v);
 await p.click('#office344 .primary');await p.waitForSelector('#office344',{state:'hidden'});assert(received.includes('registerOffice'));
 await p.fill('#loginUser','demo');await p.fill('#loginPass','20234567897');await p.press('#loginPass','Enter');await p.waitForSelector('#activate344');
 assert.equal(await p.locator('#loginPass').inputValue(),'');
 await p.fill('#activate344 [name=code]','a'.repeat(24));await p.fill('#activate344 [name=password]','Personal.12345');await p.fill('#activate344 [name=again]','Personal.12345');await p.click('#activate344 .primary');
 await p.waitForSelector('#hc289PortalAccount');assert(received.includes('activate'));
 await p.reload();await p.waitForSelector('#hc289PortalAccount');assert(received.includes('continueAccount'));
 await p.click('#hc289PortalAccount');await p.click('[data-doc344] button');
 for(const side of ['front','back']){
  const buffer=Buffer.from(await p.evaluate(side=>{const c=document.createElement('canvas');c.width=640;c.height=420;const g=c.getContext('2d');g.fillStyle=side==='front'?'#349abc':'#feab12';g.fillRect(0,0,640,420);return c.toDataURL().split(',')[1]},side),'base64');
  await p.setInputFiles('[data-doc344] [name='+side+']',{name:side+'.png',mimeType:'image/png',buffer})
 }
 await p.check('[data-doc344] [type=checkbox]');await p.click('[data-doc344] [type=submit]');
 await p.waitForTimeout(600);assert(received.includes('addMyIdentityDocuments'));
 assert.deepEqual(errors,[]);console.log('PASS registro administrativo, activación por entrada única, perfil y carga voluntaria del DNI')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
