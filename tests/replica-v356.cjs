const {chromium}=require('playwright'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const fs=require('fs'),os=require('os'),path=require('path');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f,timeout=10000){const end=Date.now()+timeout;while(!f()){if(Date.now()>end)throw Error('Timeout '+String(f));await sleep(25)}}
(async()=>{
 const {ledger,createPair,rights}=await import('../v356/ledger.mjs');
 const {serve,relay}=await import('../v356/server.mjs');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'replica356-'));
 const users=Object.fromEntries(Object.keys(rights).map(r=>[r,r]));users.medico2='medico';
 const first=createPair('Centro Norte',users),second=createPair('Centro Sur',{medico:'medico'});
 const chart='demo-1',item=(patch,base=0)=>({id:randomUUID(),base,chart,patch}),open=(which,opts=first)=>ledger(path.join(tmp,which),opts[which],()=>time);
 let time=Date.now(),l=open('local'),c=open('cloud'),b=ledger(':memory:',second.cloud),lan,remote,bridge,browser;
 const tick=()=>{const p=l.packet();l.receive(p,c.exchange(p))};
 const snapshot=(db,id=chart)=>db.read('medico',id);
 try{
  // Exercise the executable shipped to Sistemas, not just the library exports.
  const {spawn,spawnSync}=require('node:child_process');
  const exe=path.resolve(__dirname,'../v356/ensayo.mjs');
  const env={...process.env,HC356_DIR:tmp,HC356_LOCAL_PORT:'0',HC356_CLOUD_PORT:'0'};
  for(const side of ['local','cloud'])fs.writeFileSync(path.join(tmp,side+'.json'),JSON.stringify(first[side]),{mode:0o600});
  const proc=spawn(process.execPath,[exe,'ambos'],{env,stdio:['ignore','pipe','pipe']});
  let output='';proc.stdout.on('data',chunk=>output+=chunk);
  try{
   await until(()=>output.includes('Ctrl+C')||proc.exitCode!==null);
   const links=output.match(/http:\/\/127\.0\.0\.1:\d+/g)||[];assert.equal(links.length,2);
   for(const url of links){
    const r=await fetch(url);assert.match(await r.text(),/Hospitalito · Red de ensayo/);
    const auth=await fetch(url+'/login',{method:'POST',headers:{origin:url,'content-type':'application/json'},body:JSON.stringify({user:'medico',pass:first.passwords.medico})});
    assert.equal(auth.status,200);
    const cookie=auth.headers.get('set-cookie').split(';')[0];
    const data=await fetch(url+'/read',{method:'POST',headers:{origin:url,cookie,'content-type':'application/json'},body:JSON.stringify({chart})}).then(x=>x.json());
    assert.equal(data.state.side,url===links[0]?'cloud':'local')
   }
   for(const side of ['local','cloud'])assert.equal(spawnSync(process.execPath,[exe,'copia',side],{env}).status,0)
  }finally{
   if(proc.exitCode===null){const done=new Promise(r=>proc.once('exit',r));proc.kill('SIGTERM');await done}
  }
  console.log('PASS launcher, generated site, both endpoints, logins, SQLite backups');
  assert.throws(()=>l.submit('medico',item({invasiones:[]})));
  tick();
  const order=item({prescripciones:{ensayo:'pendiente'}});
  assert.equal(c.submit('medico',order).result,'pending');
  assert.equal(c.submit('medico',order).result,'pending');
  assert.equal(snapshot(c).rev,0);
  assert.throws(()=>b.exchange(l.packet()));assert.throws(()=>l.submit('medico',{...order,pair:second.local.pair}));
  assert.throws(()=>l.submit('enfermero',order));assert.throws(()=>l.submit('medico',{...order,chart:'real'}));
  assert.throws(()=>l.submit('observador',order));assert.throws(()=>l.submit('admin',order));assert.throws(()=>l.read('admin',chart));
  assert.throws(()=>l.submit('medico',item({invasiones:JSON.parse('{"__proto__":1}')})));
  assert.throws(()=>l.submit('medico',item({invasiones:'x'.repeat(525000)})));
  const local=item({prescripciones:{ensayo:'sede'}});
  l.submit('medico',local);assert.equal(l.submit('medico',local).rev,1);
  assert.throws(()=>l.submit('medico',{...local,patch:{prescripciones:{}}}));
  const lost=l.packet();c.exchange(lost);l.close();c.close();l=open('local');c=open('cloud');
  assert.deepEqual(l.packet(),lost);tick();tick();tick();
  assert.equal(snapshot(c).conflicts[0].result,'conflict');
  assert.equal(snapshot(c).body.prescripciones.ensayo,'sede');assert.equal(snapshot(b).rev,0);
  assert.throws(()=>c.mark('medico2',order.id));c.mark('medico',order.id);assert.equal(snapshot(c).conflicts.length,0);
  const expired=item({prescripciones:{}},1);c.submit('medico',expired);time+=901000;tick();tick();
  assert.equal(snapshot(c).conflicts[0].result,'expired');assert.equal(snapshot(c).rev,1);
  c.submit('medico2',item({calculatedScales:[]},1));l.disable('admin','medico2');tick();tick();
  assert.equal(c.read('medico2',chart).conflicts[0].result,'denied');assert.throws(()=>l.read('medico2',chart));
  const cases=Object.entries(rights).flatMap(([user,fields])=>fields.map(field=>({user,field})));
  for(const {user,field} of cases){
   const rev=snapshot(c).rev;
   c.submit(user,item({[field]:[{id:randomUUID(),test:true}]},rev));
   tick();assert.equal(snapshot(c).rev,rev);tick();
   assert.deepEqual(snapshot(l).body,snapshot(c).body);
   l.submit(user,item({[field]:[]},rev+1));tick();
   assert.deepEqual(snapshot(l).body,snapshot(c).body)
  }
  assert.equal(snapshot(l,'demo-2').rev,0);
  console.log('PASS',cases.length,'role/field pairs · both ways, replay, stale order, expiration, A/B, disabled user');
  const base=snapshot(l).rev;
  for(let i=0;i<70;i++)l.submit('medico',item({evoluciones:[{test:i}]},base+i));
  const p=l.packet();assert.equal(p.events.length,32);
  assert.throws(()=>c.exchange({...p,events:p.events.slice(1)}));
  assert.throws(()=>l.receive(p,{...c.exchange(p),tip:'invalid'}));assert.equal(l.status().pending,70);
  tick();tick();tick();assert.equal(l.status().pending,0);assert.deepEqual(snapshot(l).body,snapshot(c).body);
  time+=8*3600000;assert.throws(()=>l.submit('medico',item({evoluciones:[]},snapshot(l).rev)));tick();
  const copy=path.join(tmp,'backup');await l.backup(copy);const restored=ledger(copy,first.local,()=>time);
  assert.deepEqual(snapshot(restored).body,snapshot(l).body);assert.deepEqual(restored.packet(),l.packet());restored.close();
  const samples=[];
  for(let i=0;i<20;i++){
   const rev=snapshot(l).rev,begin=performance.now();
   const results=await Promise.all(Array.from({length:5},async(_,j)=>l.submit('medico',item({evoluciones:[{i,j}]},rev))));
   assert.equal(results.filter(r=>r.result==='ok').length,1);
   tick();samples.push(performance.now()-begin)
  }
  console.log('PASS 70 changes, restart, backup, 8h, 20 bursts of 5 stale-version writes. SQLite burst + synchronous relay p95',samples.sort((a,b)=>a-b)[18].toFixed(1),'ms');
  l.close();c.close();l=ledger(':memory:',first.local);c=ledger(':memory:',first.cloud);
  remote=await serve(c,first.cloud);
  await assert.rejects(serve(l,first.local,null,0,{bind:'0.0.0.0'}));
  bridge=relay(l,first.local,remote.url);lan=await serve(l,first.local,bridge);
  const spoof=relay(l,{...first.local,secret:second.local.secret},remote.url);await assert.rejects(spoof.once());assert(!l.status().writable);
  bridge=relay(l,first.local,remote.url);lan.close();lan=await serve(l,first.local,bridge);
  bridge.start();await until(()=>l.status().online);
  browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
  const errors=[],external=[];
  async function login(url,user,width=1280){
   const page=await browser.newPage({viewport:{width,height:860}});
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(url+'/'))external.push(new URL(req.url()).host)});
   page.setDefaultTimeout(9000);await page.goto(url);
   await page.fill('[name=user]',user);await page.fill('[name=pass]',first.passwords[user]);await page.click('#login button');
   await page.locator(user==='admin'?'#admin':'#container iframe').waitFor();
   return page
  }
  const admin=await login(lan.url,'admin');
  const [m,n,away]=await Promise.all([login(lan.url,'medico'),login(lan.url,'enfermero',390),login(remote.url,'medico2')]);
  const cache=await m.evaluate(async()=>{
   const get=await fetch('/forms');const tag=get.headers.get('etag');
   const next=await fetch('/forms',{headers:{'If-None-Match':tag},cache:'no-store'});
   return [get.status,!!tag,next.status]
  });
  assert.deepEqual(cache,[200,true,304]);
  const frame=page=>page.frameLocator('iframe');
  const save=async page=>{await page.click('#save').catch(async e=>{console.error(await page.locator('#notice').innerText());throw e});await page.waitForFunction(()=>!document.querySelector('iframe')?.inert)};
  await admin.click('#pause');await until(()=>bridge.isPaused());
  await frame(m).locator('#in_diag').fill('ensayo de ingreso');
  await frame(m).locator('#in_weightKg').fill('70');await frame(m).locator('#in_heightCm').fill('175');
  await frame(m).locator('#btnGuardarIngreso:visible').click();
  await save(m);await until(()=>snapshot(l).rev===1);
  assert(snapshot(l).body.ingresoFull);assert.equal(snapshot(c).rev,0);

  await n.waitForFunction(()=>document.querySelector('#info').innerText.includes('Rev. 1'));
  await frame(n).locator('#nrNoEvents').check();await frame(n).locator('#nrSave').click();
  await save(n);await until(()=>snapshot(l).rev===2);
  assert.equal(snapshot(l).body.nursingReports.length,1);
  await n.screenshot({path:path.join(os.tmpdir(),'mobile356.png')});
  await admin.click('#pause');await until(()=>snapshot(c).rev===2&&!l.status().pending);
  await away.waitForFunction(()=>document.querySelector('#info').innerText.includes('Rev. 2'));
  await frame(away).locator('[data-medtab=invasiones]').first().click();
  await frame(away).locator('#invTypeSel').selectOption('__otro__');
  await frame(away).locator('#invOtherTxt').fill('Dispositivo ficticio');await frame(away).locator('#btnAddInv').click();
  const t=performance.now();await away.click('#save');await until(()=>snapshot(l).rev===3&&snapshot(c).rev===3);
  assert.equal(snapshot(l).body.invasiones.length,1);
  console.log('PASS clinical UI · local admission and nursing offline, remote intervention round trip',Math.round(performance.now()-t),'ms');
  await m.waitForFunction(()=>document.querySelector('#info').innerText.includes('Rev. 3'));
  await frame(m).locator('[data-medtab=invasiones]').first().click();
  await frame(m).getByText(/Dispositivo ficticio/i).first().waitFor();
  await m.screenshot({path:path.join(os.tmpdir(),'wide356.png')});
  await admin.click('#pause');await until(()=>bridge.isPaused());
  await away.waitForFunction(()=>document.querySelector('#info').innerText.includes('Rev. 3'));
  await frame(away).locator('[data-medtab=invasiones]').first().click();
  await frame(away).locator('#invTypeSel').selectOption('__otro__');
  await frame(away).locator('#invOtherTxt').fill('Otro ensayo');await frame(away).locator('#btnAddInv').click();
  await away.click('#save');await until(()=>c.status().pending===1);
  l.submit('medico',item({invasiones:[{id:'sede'}]},3));
  await admin.click('#pause');await until(()=>c.status().pending===0);
  await away.locator('#review summary').waitFor();assert.equal(snapshot(c).body.invasiones[0].id,'sede');
  await away.locator('#review summary').click();await away.locator('#review button').click();
  await away.locator('#review summary').waitFor({state:'detached'});
  await m.selectOption('#chart','demo-2');await n.selectOption('#chart','demo-2');
  await frame(m).locator('[data-medtab=evolucion]').first().click();
  await frame(m).locator('#btnNuevaEvo').click();await frame(m).locator('#btnEvoModeLibre').click();
  await frame(m).locator('#evo_free + .hc320Rich .hc320RichInput').fill('Texto ficticio del ensayo');
  await frame(m).locator('#btnSaveEvoFree:visible').click();await save(m);
  await until(()=>snapshot(c,'demo-2').rev===1);
  assert(snapshot(c,'demo-2').body.evolucionesFull.length);
  await frame(m).locator('[data-medtab=prescripciones]').first().click();
  await frame(m).locator('.hc275NewRxButton').click();
  await frame(m).locator('#prFreeTextInput + .hc320Rich .hc320RichInput').fill('Indicación ficticia del ensayo');
  await frame(m).locator('#btnAddFreeTextPrescription').click();await save(m);
  await until(()=>snapshot(c,'demo-2').rev===2);
  const original=snapshot(l,'demo-2').body.prescripciones;
  assert(original.infusionesContinuas[0].pendingNurseAlert);
  await n.waitForFunction(()=>document.querySelector('#info').innerText.includes('Rev. 2'));
  await frame(n).locator('[data-medtab=prescripciones]').first().click();
  await frame(n).locator('[data-pr-action=nurse-ack]').first().click();await save(n);
  await until(()=>snapshot(c,'demo-2').rev===3);
  assert.equal(snapshot(c,'demo-2').body.prescripciones.infusionesContinuas[0].pendingNurseAlert,false);
  assert.throws(()=>l.submit('enfermero',{...item({prescripciones:original},3),chart:'demo-2'}));
  console.log('PASS clinical UI · evolution, free order, nursing acknowledgement and role check');
  await m.click('#exit');await m.locator('#login').waitFor();
  assert.equal(await m.evaluate(async()=> (await fetch('/forms')).status),403);
  await admin.getByText('Suspender enfermero',{exact:true}).click();await n.locator('#login').waitFor();
  const writes=await away.evaluate(async()=>{
   const durations=[];
   for(let round=0;round<6;round++){
    const begin=performance.now();
    const answers=await Promise.all(Array.from({length:5},async()=>fetch('/save',{method:'POST',headers:{'content-type':'application/json','x-operator':'medico2'},body:JSON.stringify({base:4+round,chart:'demo-1',id:crypto.randomUUID(),patch:{evoluciones:[{test:true,round}]}})}).then(r=>r.status)));
    durations.push({answers,ms:performance.now()-begin});
    const t=performance.now();
    while(performance.now()-t<5000){
     const r=await fetch('/read',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chart:'demo-1'})}).then(x=>x.json());
     if(r.rev===5+round&&!r.pending.length)break;
     await new Promise(resolve=>setTimeout(resolve,60))
    }
   }
   return durations
  });
  assert.equal(snapshot(c).rev,10);
  for(const {answers} of writes){assert.equal(answers.filter(x=>x===200).length,1);assert.equal(answers.filter(x=>x===409).length,4)}
  console.log('PASS six bursts of five HTTP proposals, exactly one applied per revision, max response ms',Math.ceil(Math.max(...writes.map(x=>x.ms))));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS review, logout, suspended session, no external network requests')
 }finally{
  await browser?.close();await bridge?.stop();lan?.close();remote?.close();
  l.close();c.close();b.close();fs.rmSync(tmp,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e.stack?.slice(0,1500));process.exitCode=1});
