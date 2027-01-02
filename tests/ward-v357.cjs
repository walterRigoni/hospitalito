const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{chromium}=require('playwright');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async fn=>{for(let i=0;i<200;i++){if(fn())return;await delay(40)}throw Error('Timeout '+fn)};
(async()=>{
 const {createPair,ledger}=await import('../v357/ledger.mjs');
 const {serve,relay}=await import('../v357/server.mjs');
 const first=createPair('Centro ficticio Norte',{admin:'admin',medica:'medico',otra:'medico',ana:'enfermero',bea:'enfermero',lab:'bioquimico'});
 const second=createPair('Centro ficticio Sur',{admin:'admin',medica:'medico'});
 let time=Date.now();
 const a=ledger(':memory:',first.local,()=>time),b=ledger(':memory:',first.cloud,()=>time),s=ledger(':memory:',second.local,()=>time);
 const sync=()=>{const p=a.packet();a.receive(p,b.exchange(p))};
 const make=(chart,base,patch)=>({id:randomUUID(),chart,base,patch});
 const admit=bed=>{const id=randomUUID();return {id,chart:id,base:0,patch:{op:'admit',bed,team:['medica','ana','bea','lab']}}};
 let browser,cloud,local,bridge;
 try{
 sync();const start=admit('UTI-1'),c=start.chart;
 assert.throws(()=>a.manage('medica',start));assert.throws(()=>b.manage('admin',start));
 a.manage('admin',start);a.manage('admin',start);assert.throws(()=>a.manage('admin',admit('UTI-1')));
 const packet=a.packet();b.exchange(packet);sync();
 assert.equal(b.roster('medica').length,1);assert.equal(a.roster('otra').length,0);
 for(const d of [a,b]){assert.throws(()=>d.read('otra',c));assert.throws(()=>d.read('admin',c));assert.throws(()=>d.submit('otra',make(c,1,{ingreso:{}})))}
 assert.throws(()=>s.read('medica',c));assert.throws(()=>s.receive(a.packet(),b.exchange(a.packet())));
 const pending=make(c,1,{ingreso:{texto:'Ejemplo'}});
 b.submit('medica',pending);
 a.manage('admin',make(c,1,{op:'transfer',bed:'UCO-2'}));sync();sync();
 assert.equal(b.read('medica',c).conflicts.length,1);assert.equal(a.read('medica',c).body.ingreso,undefined);
 assert.throws(()=>a.manage('admin',make(c,1,{op:'discharge'})));
 const file={kind:'png',data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aZkAAAAASUVORK5CYII='};
 const upload=make(c,2,{file357:file});
 assert.throws(()=>a.submit('ana',upload));assert.throws(()=>a.submit('lab',make(c,2,{file357:{...file,kind:'pdf'}})));
 a.submit('lab',upload);sync();assert.deepEqual(b.attachment('medica',c,upload.id),file);
 assert.throws(()=>b.attachment('otra',c,upload.id));
 const read=()=>a.read('medica',c);
 const day=new Date(time-new Date(time).getTimezoneOffset()*60000).toISOString().slice(0,10);
 const at=new Date(time-(1+new Date(time).getTimezoneOffset())*60000).toISOString().slice(0,16);
 const row={id:'orden-ficticia',active:true,type:'medicacion',regularidad:'dosis_unica',firstDoseAt:at,drugId:'demo',pendingNurseAlert:false};
 const order={infusionesContinuas:[row],dailySnapshots:{}};
 a.submit('medica',make(c,3,{prescripciones:order}));
 const adminRecord=user=>{
  const next=structuredClone(order),it=next.infusionesContinuas[0];
  it.patientSupplied=false;it.billable=true;
  it.administrationRecords=[{id:randomUUID(),slotKey:row.id+'|'+at,scheduledAt:at,administeredAt:at,byId:user,byName:'Prueba '+user,patientSupplied:false,billable:true,observation:''}];
  it.updatedAt=at;next.dailySnapshots[day]={planDate:day,savedAt:at,items:next.infusionesContinuas};
  return make(c,4,{prescripciones:next})
 };
 const invalid=adminRecord('ana');invalid.patch.prescripciones.infusionesContinuas[0].drugId='otro';
 assert.throws(()=>a.submit('ana',invalid));
 const altered=adminRecord('ana');altered.patch.prescripciones.infusionesContinuas[0].administrationRecords[0].slotKey='falso';assert.throws(()=>a.submit('ana',altered));
 const race=await serve(a,first.local);
 try{
  const send=(route,user,input,cookie='')=>fetch(race.url+'/'+route,{method:'POST',headers:{origin:race.url,'x-operator':user,cookie,'content-type':'application/json'},body:JSON.stringify(input)});
  const nurses=['ana','bea'];
  const creds=await Promise.all(nurses.map(async u=>{
   const res=await send('login',u,{user:u,pass:first.passwords[u]});assert.equal(res.status,200);
   return res.headers.get('set-cookie').split(';')[0]
  }));
  const actions=nurses.map(adminRecord);
  const raceResponses=await Promise.all(actions.map((x,i)=>send('save',nurses[i],x,creds[i])));
  assert.deepEqual(raceResponses.map(x=>x.status).sort(),[200,403]);
  const i=raceResponses.findIndex(x=>x.status===200);
  const ack=await send('save',nurses[i],actions[i],creds[i]);
  assert.equal((await ack.json()).rev,5);
  assert.equal(read().body.prescripciones.infusionesContinuas[0].administrationRecords[0].byId,nurses[i]);
  console.log('PASS simultaneous dose requests over HTTP, one accepted and same-ID replay')
 }finally{race.close()}


 assert.throws(()=>a.submit('bea',adminRecord('bea')));assert.throws(()=>a.submit('bea',{...adminRecord('bea'),base:5}));
 assert.equal(a.submit('medica',make(c,5,{prescripciones:order})).result,'denied');sync();
 assert.equal(b.read('medica',c).body.prescripciones.infusionesContinuas[0].administrationRecords.length,1);
 const forged=structuredClone(read().body.prescripciones);
 forged.dailySnapshots[day].items[0].administrationRecords=[];
 assert.equal(a.submit('medica',make(c,5,{prescripciones:forged})).result,'denied');
 const queued=make(c,5,{ingreso:{prueba:true}});b.submit('medica',queued);
 a.manage('admin',make(c,5,{op:'assign',team:['otra','ana']}));sync();sync();
 for(const d of [a,b]){assert.throws(()=>d.attachment('medica',c,upload.id));assert.throws(()=>d.read('medica',c));assert.equal(d.read('otra',c).body.ingreso,undefined)}
 a.manage('admin',make('staff',0,{op:'disable',user:'ana'}));sync();assert(!b.role('ana'));
 const close=make(c,6,{op:'discharge'});
 a.manage('admin',close);sync();assert(b.read('otra',c).episode.ended);
 assert.throws(()=>a.submit('otra',make(c,7,{ingreso:{}})));
 assert.throws(()=>a.manage('admin',make(c,7,{op:'transfer',bed:'UTI-9'})));
 a.manage('admin',admitNoNurse('UCO-2'));sync();
 function admitNoNurse(bed){const x=admit(bed);x.patch.team=['otra'];return x}
 assert.equal(b.roster('otra').length,2);assert(a.staff('admin').audit.some(x=>x.action==='discharge'));
 time+=66000;assert.throws(()=>b.read('otra',c));sync();
 console.log('PASS ACL, beds, lost ACK, transfer, discharge, PNG, suspension, blocked duplicate administration, stale and revoked remote edits');
 cloud=await serve(b,first.cloud);bridge=relay(a,first.local,cloud.url);local=await serve(a,first.local,bridge);bridge.start();
 browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE||undefined});
 const errors=[];
 const login=async(user,width=1240,host=local)=>{
  const page=await browser.newPage({viewport:{width,height:890}});page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.goto(host.url);await page.fill('[name=user]',user);await page.fill('[name=pass]',first.passwords[user]);
  await page.click('#login button');await page.locator(user==='admin'?'#admin':'#workspace').waitFor();return page
 };
 const adm=await login('admin',390),md=await login('medica');
 await adm.selectOption('#bed','UTI-2');await adm.check('#team input[value=medica]');await adm.check('#team input[value=lab]');
 await adm.getByText('Internar',{exact:true}).click();await wait(()=>a.roster('medica').length===1);
 const id=a.roster('medica')[0].chart;
 await md.waitForFunction(()=>document.querySelector('#chart').options.length>0);
 if(!await md.locator('iframe').count())await md.selectOption('#chart',id);
 const f=md.frameLocator('iframe');await f.locator('#in_diag').fill('Ejemplo ficticio');await f.locator('#btnGuardarIngreso:visible').click();
 await md.click('#save');await wait(()=>b.read('medica',id).rev===2);
 await adm.selectOption('#case',id);await adm.selectOption('#bed','UCE-1');
 await adm.getByText('Trasladar',{exact:true}).click();await wait(()=>b.read('medica',id).episode.bed==='UCE-1');
 await adm.screenshot({path:require('path').join(require('os').tmpdir(),'admin357.png'),fullPage:true});
 assert(await adm.evaluate(()=>document.body.scrollWidth<=innerWidth+1));
 const remote=await login('medica',390,cloud);
 await remote.locator('iframe').waitFor();
 await adm.uncheck('#team input[value=medica]');await adm.getByText('Guardar equipo').click();
 await remote.locator('iframe').waitFor({state:'detached'});await md.locator('iframe').waitFor({state:'detached'});
 await adm.selectOption('#case',id);await adm.check('#team input[value=medica]');await adm.getByText('Guardar equipo').click();
 await md.waitForFunction(()=>document.querySelector('#chart').options.length>1);
 assert.equal(await md.locator('iframe').count(),0);
 await md.selectOption('#chart',id);await md.locator('iframe').waitFor();
 await adm.getByText('Dar de alta',{exact:true}).click();
 await md.getByText(/Internación cerrada/).waitFor();
 const endedFrame=md.frameLocator('iframe');await endedFrame.locator('body').getByText(/Ejemplo ficticio/).first().waitFor({state:'attached'});
 assert.equal(await endedFrame.locator('input:enabled,select:enabled,textarea:enabled').count(),0);
 assert(await md.locator('#save').isDisabled());
 assert.deepEqual(errors,[]);
 console.log('PASS ADMIN UI, admission, clinical form, remote revocation, mobile layout')
 }finally{await browser?.close();await bridge?.stop();cloud?.close();local?.close();a.close();b.close();s.close()}
})().catch(e=>{console.error(e.stack?.slice(0,1350));process.exitCode=1})
