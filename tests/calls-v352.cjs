const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE,args:['--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const url='https://calls.invalid/',errors=[],signals=[],ops=[];
 const people=['ana','bea','cal','dan','eli'].map(username=>({username,name:'Ensayo '+username,role:'medico',active:true,contactScope:'institución',key:'user:'+username}));
 let room=null,dial=null;
 async function open(index,site='A'){
  const me=people[index],name=me.username;
  const p=await browser.newPage({serviceWorkers:'block',viewport:{width:index===1?390:1280,height:835},permissions:['camera','microphone']});
  p.setDefaultTimeout(13500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>{console.log(name,d.message().slice(0,140));d.dismiss()});
  await p.addInitScript(()=>{
   window.tones=0;window.mediaCalls=0;
   const osc=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(){window.tones++;return osc.call(this)};
   const media=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   navigator.mediaDevices.getUserMedia=opts=>{window.mediaCalls++;return media(opts)};
   navigator.mediaDevices.getDisplayMedia=async()=>window.shown=await media({audio:false,video:true})
  });
  await p.route('**/*',route=>{
   const req=route.request();
   if(req.url()===url)return route.fulfill({path:'index.html'});
   if(req.resourceType()==='script')return route.fulfill({body:'',contentType:'text/javascript'});
   const a=req.method()==='POST'?req.postDataJSON()||{}:{},act=a.action;
   const result={ok:true,settings:{},members:people,contacts:people,messages:[],users:[],items:[],notifications:[],orders:[],days:[],providers:[],bookings:[],results:[],admissions:[],calls:[],rtcConfig:{iceServers:[]}};
   const key=me.key,now=new Date().toISOString();
   if(req.url().includes('hospitalito-call')||act==='phone'){
    ops.push([name,a.task||act]);
    assert.equal(a.site||a.institutionId,site);
    assert.equal(a.token,name+'-test');
   }
   if(act==='phone'){
    if(a.task==='dial'){dial={...a,from:name};result.id=a.id}
    if(a.task==='ring'&&dial?.site===site&&dial.peer===name&&!dial.answer)Object.assign(result,{id:dial.id,video:true,name:dial.from});
    if(a.task==='offer')result.sdp=dial.sdp;
    if(a.task==='answer'){dial.answer=a.sdp;result.accepted=true}
    if(a.task==='pulse'){result.ended=!dial;if(a.waiting)result.sdp=dial?.answer}
    if(a.task==='hangup')dial=null
   }
   if(act==='createCall'){
    assert.deepEqual(a.invitees,['user:bea','user:cal','user:dan']);
    room={id:'demo',status:'active',institution_id:site,created_by_key:key,created_by_name:me.name,presenter_key:key,title:'Sala de prueba',created_at:now,
     participants:[key,...a.invitees].map(k=>({participant_key:k,display_name:k.slice(5),invited_at:now,joined_at:k===key?now:null,mic_enabled:true,camera_enabled:true}))};
    result.call=room
   }
   if(act==='activeCalls'&&room?.institution_id===site)result.calls=[room];
   if(a.callId){
    if(!room)return route.fulfill({json:{ok:false,error:'La llamada finalizó.'}});assert.equal(room.institution_id,site);
    const who=room.participants.find(t=>t.participant_key===key);
    if(act==='joinCall'){who.joined_at=now;result.call=room}
    if(act==='leaveCall')who.left_at=now;
    if(act==='sendSignal')signals.push({id:signals.length+1,from_key:key,to_key:a.toKey,kind:a.kind,payload:a.payload});
    if(act==='callPulse'){result.call=room;result.signals=signals.filter(x=>x.to_key===key&&x.id>a.afterId);result.lastId=result.signals.at(-1)?.id||a.afterId}
   }
   return route.fulfill({json:result})
  });
  await p.goto(url);
  await p.evaluate(({me,site})=>{
   session={...me,institutionId:site,institutionName:'Centro '+site};
   getCurrentUser=()=>({...session,id:me.username});
   saveJSON(LS.session,session);saveJSON(LS.users,[getCurrentUser()]);saveJSON(LS.globalAuthUser,me);
   localStorage.setItem(LS.globalAuthCurrentInstitution,site);localStorage.setItem(LS.globalAuthToken,me.username+'-test');
   // All synthetic participants start on duty, even on slow CI machines.
   const inst=localStorage.getItem(LS.backendRegistryId)||session.institutionId;
   localStorage.setItem('hc306.shift.'+inst+'.'+me.username,JSON.stringify({
    id:'demo-shift',kind:'work_shift',user:me.username,institutionDataId:inst,services:['UTI'],
    startDateTime:new Date(Date.now()-3600000),endDateTime:new Date(Date.now()+3600000)
   }));
   hcBackendConfigured=()=>false;hc270CheckScope=()=>{};hcBackendScheduleUrgentPush=()=>{};
  },{me,site});
  await p.mouse.click(40,30);return p
 }
 try{
  const [a,b,c,d,e,other]=await Promise.all([open(0),open(1),open(2),open(3),open(4),open(1,'B')]);
  const start=[await b.evaluate(()=>tones),await c.evaluate(()=>tones)];
  await a.evaluate(()=>hcSettingsOpen('members'));
  await a.click('.tools345 [data-do=people]');
  await a.check('#hc232InviteGrid [value="user:bea"]');await a.check('#hc232InviteGrid [value="user:cal"]');
  await a.check('#hc232InviteGrid [value="user:dan"]');
  await a.click('#hc232CreateCall');
  await a.waitForSelector('#hc232CallWindow.show');
  for(const [i,p] of [b,c].entries()){
   await p.waitForSelector('#phone345.ring352');
   await p.waitForFunction(n=>tones>=n+4,start[i],{timeout:5800});assert.equal(await p.evaluate(()=>mediaCalls),0);
   assert.equal(await p.locator('[data-pick]').innerText(),'Aceptar');
   assert.equal(await p.locator('#phone345 [data-end]').innerText(),'Rechazar');
   assert(await p.locator('#phone345').evaluate(x=>x.scrollWidth<=innerWidth+1));
  }
  await b.screenshot({path:'/tmp/ring352.png'});
  await c.click('#phone345 [data-end]');
  await Promise.all([b,d].map(p=>p.click('#phone345 [data-pick]')));
  for(const p of [a,b,d])await p.waitForFunction(()=>Array.from(document.querySelectorAll('#hc232VideoGrid video')).filter(v=>v.videoWidth).length===3,null,{timeout:30000});
  assert(room.participants[2].left_at);assert.equal(await c.evaluate(()=>mediaCalls),0);
  for(const p of [c,e,other])assert.equal(await p.locator('#phone345').count(),0);
  await a.click('#hc232ShareBtn');await a.waitForFunction(()=>window.shown?.active&&document.querySelector("#hc232ShareBtn").textContent.includes("Dejar"));
  await a.click('#hc232ShareBtn');await a.waitForFunction(()=>!window.shown.active);
  await d.click('#hc232LeaveBtn');await b.click('#hc232LeaveBtn');await a.click('#hc232LeaveBtn');
  await a.waitForSelector('#hc232CallWindow.show',{state:'hidden'});room=null;
  console.log('PASS sala, invitaciones selectivas, timbre, rechazo, A/B, video y pantalla');
  if(await a.locator('#hc229ShiftModal.show').count())await a.click('#hc229ShiftClose');
  await a.evaluate(()=>openChat345('bea'));await a.click('.bar345 [data-do=video]');
  await b.waitForSelector('#phone345.ring352');await a.click('#phone345 [data-end]');
  await b.waitForSelector('#phone345',{state:'detached'});
  await a.click('.bar345 [data-do=video]');await b.click('#phone345 [data-pick]');
  for(const p of [a,b])await p.waitForFunction(()=>document.querySelector('#phone345 video')?.videoWidth>0);
  await a.click('#phone345 [data-share]');await a.waitForFunction(()=>document.querySelector('#phone345 [data-share]').textContent==='Dejar de compartir');
  await a.click('#phone345 [data-share]');await a.waitForFunction(()=>!window.shown.active);
  await b.click('#phone345 [data-end]');await a.waitForSelector('#phone345',{state:'detached'});
  await a.click('.bar345 [data-do=video]');await b.waitForSelector('#phone345.ring352');
  await b.evaluate(()=>{session=null;localStorage.clear()});await b.waitForSelector('#phone345',{state:'detached'});
  assert.deepEqual(errors,[]);console.log('PASS privado profesionales, cancelación, compartir y fin de sesión');
 }catch(e){console.error(errors,ops.slice(-16));throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
