const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url='https://test.invalid/',people=Array.from({length:20},(_,i)=>({
 username:'perfil'+i,key:'user:perfil'+i,role:'medico',name:'Ensayo '+i,
 active:true,photo:'data:image/jpeg;base64,'+'A'.repeat(16384),contactScope:'institución'
}));
async function sample(browser,path){
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 const events=[],messages=[],errors=[];
 p.on('dialog',d=>d.dismiss());p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(7000);
 await p.route('**/*',async route=>{
  const req=route.request();
  if(req.url()===url)return route.fulfill({path});
  if(req.resourceType()==='script')return route.fulfill({body:'',contentType:'text/javascript'});
  const a=req.method()==='POST'?req.postDataJSON()||{}:{},act=a.action;
  const result={ok:true,settings:{},members:[],contacts:[],messages:[],users:[],items:[],notifications:[],days:[],providers:[],calls:[],rtcConfig:{iceServers:[]}};
  if(act==='listContacts')result.contacts=people;
  if(act==='directory'&&req.url().includes('hospitalito-collab'))result.members=people;
  if(['getMessages','sendMessage','getNotifications'].includes(act))
   await new Promise(resolve=>setTimeout(resolve,100)); // simulated latency per request
  if(act==='sendMessage')messages.push({sender_username:'perfil0',body:a.body,attachment:a.attachment,created_at:new Date().toISOString()});
  if(act==='getMessages')result.messages=messages;
  if(act)events.push({act,bytes:Buffer.byteLength(JSON.stringify(result)),roster:!!(result.contacts.length||result.members.length)});
  return route.fulfill({json:result})
 });
 await p.addInitScript(()=>{
  // Exercise exactly four 3 s callbacks in each version, independent of runner speed.
  const interval=window.setInterval;window.background353=[];
  window.setInterval=(f,ms,...args)=>{
   if(ms===3000&&String(f).includes('refreshActiveCalls(false)'))return -window.background353.push(f);
   return interval(f,ms,...args)
  }
 });
 await p.goto(url);
 await p.evaluate(me=>{
  session={...me,institutionId:'A',institutionName:'Centro A'};
  getCurrentUser=()=>({...session,id:me.username});
  saveJSON(LS.session,session);saveJSON(LS.users,[getCurrentUser()]);saveJSON(LS.globalAuthUser,me);
  localStorage.setItem(LS.globalAuthCurrentInstitution,'A');localStorage.setItem(LS.globalAuthToken,'ficticio');
  // All synthetic participants start on duty, even on slow CI machines.
   const inst=localStorage.getItem(LS.backendRegistryId)||session.institutionId;
   localStorage.setItem('hc306.shift.'+inst+'.'+me.username,JSON.stringify({
    id:'demo-shift',kind:'work_shift',user:me.username,institutionDataId:inst,services:['UTI'],
    startDateTime:new Date(Date.now()-3600000),endDateTime:new Date(Date.now()+3600000)
   }));
   hcBackendConfigured=()=>false;hc270CheckScope=()=>{};hcBackendScheduleUrgentPush=()=>{};
  hcSettingsOpen('personalization')
 },people[0]);
 await p.waitForSelector('#hcSettingsModal.show');
 assert.equal(await p.evaluate(()=>background353.length),1);
 await p.waitForTimeout(850);
 const tick=async()=>{await p.evaluate(()=>background353[0]());await p.waitForTimeout(220)};
 const count=what=>events.filter(x=>x.act===what).length;
 events.length=0;
 for(let i=0;i<4;i++)await tick();
 await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await p.waitForTimeout(380);
 const idle=events.filter(x=>x.roster);
 const data={requests:idle.length,jsonBytes:idle.reduce((v,e)=>v+e.bytes,0)};
 assert(count('getNotifications')>0);
 events.length=0;
 await p.evaluate(()=>hcSettingsOpen('members'));
 const peer=p.locator('.person345[data-peer="1"]');
 await peer.waitFor();assert.match(await peer.innerText(),/Ensayo 1/);
 assert.equal(count('listContacts'),1);
 assert.equal(await p.locator("#hc229ShiftModal.show").count(),0);
 const initial=p.waitForResponse(r=>r.request().method()==='POST'&&r.request().postDataJSON()?.action==='getMessages');
 await peer.click();await initial;
 assert.equal(count('getMessages'),1);
 events.length=0;
 await p.fill('.composer345 textarea','Prueba local');
 const start=performance.now();
 await p.click('.send345');
 await p.waitForSelector('.messages344 .mine345',{state:'attached'});
 data.clickToMessageMs=Math.round(performance.now()-start);
 assert.equal(count('sendMessage'),1);
 data.readsAfterSend=count('getMessages');
 if(path==='index.html'){
  await p.setInputFiles('.composer345 input[type=file]',{name:'demo.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64')});
  await p.click('.send345');await p.waitForSelector('.messages344 img');
  assert.match(messages[1].attachment.dataUrl,/^data:image\/png;base64,/);
  assert.equal(count('sendMessage'),2);assert.equal(count('getMessages'),2);
  events.length=0;
  await p.evaluate(()=>meeting345());
  await p.waitForSelector('#hc232InviteGrid input');
  await tick();await tick();
  assert.equal(events.filter(x=>x.roster).length,1);
  assert(count('activeCalls')>0)
 }
 assert.deepEqual(errors,[]);await p.close();return data;
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 try{
  const before=await sample(browser,'Hospitalito_v352.html'),after=await sample(browser,'index.html');
  console.log({before,after});
  assert(before.requests>=4);assert.equal(after.requests,0);
  assert.equal(before.readsAfterSend,2);assert.equal(after.readsAfterSend,1)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
