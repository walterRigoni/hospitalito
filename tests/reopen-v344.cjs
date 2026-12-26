const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 try{
  const ctx=await b.newContext({serviceWorkers:'block'});
  const url='https://reopen.invalid/',token='a'.repeat(64),errors=[],checks=[];
  const user={username:'synthetic-office',role:'administrativo',name:'Secretaría de prueba',active:true};
  const institution={id:'synthetic',name:'Institución de prueba',role:user.role,dataInstitutionId:'synthetic'};
  let offline=false,revoked=false;
  await ctx.route('**/*',r=>{
   const req=r.request();
   if(req.url()===url)return r.fulfill({path:'index.html'});
   if(req.resourceType()==='script')return r.fulfill({body:'',contentType:'text/javascript'});
   const a=req.method()==='POST'?req.postDataJSON()||{}:{};
   if(a.action==='continueAccount'){
    checks.push(a.kind);
    assert.equal(a.token,token);
    assert.equal(a.username,user.username);
    if(offline)return r.abort();
    if(revoked)return r.fulfill({status:401,json:{ok:false,error:'Revocada'}});
   }
   return r.fulfill({json:{ok:true,token,user,institutions:[institution],institution,backend:{...institution,authInstitutionId:institution.id},items:[],users:[],notifications:[],members:[],providers:[],bookings:[],results:[],orders:[],admissions:[]}})
  });
  async function open(){
   const p=await ctx.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.dismiss());
   await p.goto(url);return p
  }
  let p=await open();
  async function login(){
   await p.fill('#loginUser',user.username);await p.fill('#loginPass','fixture-password');await p.press('#loginPass','Enter');
   await p.waitForFunction(()=>session?.username==='synthetic-office');
   assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('fixture-password')),false);
  }
  await login();
  await p.close();offline=true;p=await open();await p.click('#recover344 button:first-child');await p.waitForSelector('#recover344 div:not([hidden])');
  offline=false;await p.click('#recover344 button:first-child');
  await p.waitForSelector('#recover344',{state:'detached'});
  assert.equal(await p.evaluate(()=>session?.username),user.username);
  assert(checks.includes('institution'));
  await p.evaluate(()=>hc300ReturnLogin());await p.waitForSelector('#loginUser');await p.close();
  p=await open();await p.waitForSelector('#loginUser');assert.equal(await p.evaluate(()=>session),null);
  await login();revoked=true;await p.close();p=await open();await p.waitForSelector('#loginUser');
  assert.equal(await p.evaluate(()=>session),null);assert.deepEqual(errors,[]);
  console.log('PASS cerrar y abrir otra ventana, recuperar conexión, salir, revocación');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
