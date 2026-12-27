const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true,args:['--allow-loopback-in-peer-connection','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
 const url='https://conversation.invalid/',errors=[],ops=[],messages=[];
 let offered,answer,ended=false;
 async function open(seed){
   const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:seed?1280:390,height:820},permissions:['camera','microphone']});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);
   p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.dismiss());
   const user={username:'desk',role:'administrativo',name:'Secretaría de prueba',active:true};
   const institutions=['A','B'].map(id=>({id,name:'Institución '+id,role:user.role,dataInstitutionId:id}));
   await p.route('**/*',r=>{
     const req=r.request();
     if(req.url()===url)return r.fulfill({path:'index.html'});
     if(req.resourceType()==='script')return r.fulfill({body:'',contentType:'text/javascript'});
     const a=req.method()==='POST'?req.postDataJSON()||{}:{};
     const institution=institutions.find(x=>x.id===a.institutionId)||institutions[0];
     const json={ok:true,token:'synthetic',user,institutions,institution,backend:{...institution,authInstitutionId:institution.id},items:[],users:[],contacts:[],members:[user],messages,notifications:[],orders:[],days:[],providers:[],bookings:[],results:[],admissions:[]};
     if(a.action==='enter')Object.assign(json,{visit:'test-visit',ticket:'test-ticket'});
     if(a.action==='read')json.device='device';
     if(a.action==='workspace-send')messages.push({mine:true,body:a.body,created_at:new Date().toISOString()});
     if(a.action==='phone'){
       ops.push([seed?'seed':'user',a.task]);if(a.task==='ring'&&a.site==='B')return r.fulfill({json:{ok:true}});assert.equal(a.site,'A');
       if(seed)assert.equal(a.device,'device');else assert.equal(a.token,'synthetic');
       if(a.task==='config')json.rtcConfig={iceServers:[]};
       if(a.task==='dial'){offered=a;json.id=a.id;answer=null;ended=false;assert.equal(a.peer,'desk')}
       if(a.task==='ring'&&!seed&&offered&&!ended&&!answer)Object.assign(json,{id:offered.id,name:'ADMIN',video:offered.video});
       if(a.task==='offer')json.sdp=offered.sdp;
       if(a.task==='answer'){answer=a.sdp;json.accepted=true}
       if(a.task==='pulse'){if(a.waiting)json.sdp=answer;json.ended=ended}
       if(a.task==='hangup')ended=true;
     }
     return r.fulfill({json})
   });
   await p.goto(url);if(seed)await p.evaluate(()=>localStorage.setItem('hc.setup341.device','device'));
   assert.equal(await p.locator('#device336,#link343').count(),0);
   await p.fill('#loginUser',seed?'admin':'desk');await p.fill('#loginPass','fixture-password');await p.press('#loginPass','Enter');
   if(seed)await p.waitForFunction(()=>window.seed342Account?.linked());
   else{
     await p.click('[data-institution-id=A]');await p.waitForFunction(()=>session?.institutionId==='A');
     await p.evaluate(()=>hc344Menu());
     const go=p.locator('[data-hc289-menu=institutions]');assert.equal(await go.innerText(),'Cambiar lugar de atención');await go.click();
     assert.equal(await p.locator('[data-hcs-section=institutions]').count(),1);
     await p.click('[data-hcs-switch-inst=B]');await p.waitForFunction(()=>session?.institutionId==='B');
     await p.evaluate(()=>hcSettingsOpen('institutions'));await p.click('[data-hcs-switch-inst=A]');await p.waitForFunction(()=>session?.institutionId==='A');
   }
   await p.evaluate(()=>hcSettingsOpen('members'));await p.click('[data-peer="0"] b');
   return p
 }
 const caller=await open(true),peer=await open(false);
 const box=await caller.locator('.talk345').boundingBox();assert(box.height>700);
 await caller.fill('.talk345 textarea','Turno de prueba');await caller.press('.talk345 textarea','Enter');
 await caller.waitForSelector('.line345');await caller.click('[data-do=reply]');await caller.fill('.talk345 textarea','Respuesta');await caller.click('.talk345 [type=submit]');
 await caller.waitForFunction(()=>document.querySelectorAll('.line345').length===2);
 assert(messages[1].body.includes('Turno de prueba'));
 await caller.screenshot({path:'/tmp/chat-desktop345.png'});
 await caller.click('.bar345 [data-do=video]');await peer.click('#phone345 [data-pick]',{timeout:23000});
 for(const p of [caller,peer]){
   await p.waitForFunction(()=>document.querySelector('#phone345 video')?.videoWidth>0&&document.querySelector('#phone345 [role=status]').textContent.includes('En llamada'),null,{timeout:20000});
   await p.click('#phone345 [data-mic]');assert.equal(await p.evaluate(()=>document.querySelectorAll('#phone345 video')[1].srcObject.getAudioTracks()[0].enabled),false);
   await p.click('#phone345 [data-cam]');await p.click('#phone345 [data-mini]');assert(await p.locator('#phone345.mini345').count());
 }
 await caller.click('[data-end]');await peer.waitForSelector('#phone345',{state:'detached'});assert(ended);
 await caller.click('.bar345 [data-do=call]');
 await peer.waitForSelector('#phone345 [data-pick]',{timeout:26000});
 assert.equal(offered.video,false);assert(!offered.sdp.includes('m=video'));
 await peer.click('#phone345 [data-end]');await caller.waitForSelector('#phone345',{state:'detached'});
 assert.equal(await peer.locator('#phone345').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS admin individual dos sedes, ADMIN, mensajes, video y audio WebRTC en dos navegadores aislados, cámara y micrófono sintéticos, minimizar, colgar');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
