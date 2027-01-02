const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{chromium}=require('playwright');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async fn=>{for(let i=0;i<200;i++){if(fn())return;await delay(40)}throw Error('Timeout '+fn)};
(async()=>{
 const {createPair,ledger}=await import('../v358/ledger.mjs');
 const {serve,relay}=await import('../v358/server.mjs');
 const cfg=createPair('Ensayo Norte',{adm:'admin',med:'medico',otro:'medico',enf:'enfermero'});
 const a=ledger(':memory:',cfg.local),b=ledger(':memory:',cfg.cloud);
 const sync=()=>{const p=a.packet();a.receive(p,b.exchange(p))};
 const event=(chart,base,patch)=>({id:randomUUID(),chart,base,patch});
 function start(previous,hc,bed='UTI-1',team=['med','enf']){
  const id=randomUUID();return {id,chart:id,base:0,patch:previous?{op:'readmit',previous,hc,team,bed}:{op:'admit',team,bed}}
 }
 const admin=x=>a.manage('adm',x);
 let server,remote,bridge,browser;
 try{
  sync();const old=admin(start()).id,other=admin(start(null,null,'UCE-4')).id;
  a.submit('med',event(old,1,{ingreso:{texto:'Primera internación simulada'},prescripciones:{infusionesContinuas:[{id:'ficticia'}]}}));
  const file=event(old,2,{file358:{kind:'pdf',data:Buffer.from('%PDF-1.4 ensayo').toString('base64')}});
  a.submit('med',file);sync();
  assert.throws(()=>admin(start(old,1,'UCO-2')));
  b.submit('med',event(old,3,{evoluciones:['Pendiente previa al alta']}));
  a.failed(0);admin(event(old,3,{op:'discharge'}));
  for(const x of [start(old,2),start(randomUUID(),1),start(old,1,'UCE-4'),start(old,1,'UTI-1',[])])assert.throws(()=>admin(x));
  assert.throws(()=>a.manage('med',start(old,1)));assert.throws(()=>b.manage('adm',start(old,1)));
  const cmd=start(old,1,'UTI-1',['med','otro']);
  admin(cmd);admin(cmd);assert.throws(()=>admin(start(old,1,'UTI-2')));
  sync();sync();
  for(const db of [a,b]){
   assert.equal(db.read('med',old).conflicts[0].result,'denied');
   const r=db.read('med',cmd.chart);assert.equal(r.episode.hc,1);assert.equal(r.episode.number,3);
   assert.equal(db.read('med',other).episode.hc,2);assert.deepEqual(r.body,{});assert.deepEqual(r.files,[]);
   assert.throws(()=>db.read('enf',cmd.chart));assert.throws(()=>db.read('otro',old));
   assert.throws(()=>db.attachment('otro',cmd.chart,file.id));assert.equal(db.roster('otro').length,1);
   assert(!('previous' in db.roster('otro')[0]));assert.throws(()=>db.submit('med',event(old,4,{ingreso:{}})))
  }
  b.submit('med',event(cmd.chart,1,{ingreso:{texto:'Reingreso simulado'}}));sync();sync();
  assert.equal(a.read('med',cmd.chart).body.ingreso.texto,'Reingreso simulado');
  assert.equal(a.read('med',old).body.ingreso.texto,'Primera internación simulada');
  admin(event(cmd.chart,2,{op:'discharge'}));assert.throws(()=>admin(start(old,1)));sync();
  console.log('PASS reingreso durante corte, edición tardía rechazada, HC y equipos por episodio, adjuntos aislados, sin arrastre de órdenes');
  remote=await serve(b,cfg.cloud);bridge=relay(a,cfg.local,remote.url);server=await serve(a,cfg.local,bridge);bridge.start();
  const api=async(route,x,cookie='')=>fetch(server.url+'/'+route,{method:'POST',headers:{origin:server.url,'x-operator':'adm',cookie,'content-type':'application/json'},body:JSON.stringify(x)});
  const cookies=await Promise.all([0,1].map(async()=> (await api('login',{user:'adm',pass:cfg.passwords.adm})).headers.get('set-cookie').split(';')[0]));
  const responses=await Promise.all(cookies.map((token,i)=>api('manage',start(cmd.chart,1,'UCO-'+(i+1)),token)));
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);const fourth=(await responses.find(r=>r.ok).json()).id;
  await wait(()=>b.status().seq===a.status().seq);
  admin(event(fourth,1,{op:'discharge'}));await wait(()=>b.status().seq===a.status().seq);
  console.log('PASS dos puestos HTTP, una internación aceptada y un rechazo por simultaneidad');
  browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
  const errors=[];
  async function login(host,user,width){
   const p=await browser.newPage({viewport:{width,height:840}});
   p.on('dialog',d=>d.accept());p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
   await p.goto(host.url);await p.fill('[name=user]',user);await p.fill('[name=pass]',cfg.passwords[user]);await p.click('#login button');
   await p.locator(user==='adm'?'#admin':'#workspace').waitFor();return p
  }
  const adm=await login(server,'adm',360);
  await adm.selectOption('#case',old);await adm.getByText('Ver última internación',{exact:false}).click();
  assert.equal(await adm.inputValue('#case'),fourth);
  await adm.getByText('Reingresar paciente',{exact:true}).click();
  assert.equal(await adm.locator('#team input:checked').count(),0);
  await adm.check('#team input[value=med]');await adm.fill('#code','2');await adm.getByText('Confirmar reingreso').click();
  await adm.getByText(/no coincide/).waitFor();assert.equal(a.roster('adm').length,4);
  await adm.fill('#code','1');await adm.getByText('Confirmar reingreso').click();await wait(()=>b.roster('adm').length===5);
  const md=await login(remote,'med',390);
  await md.click('#history summary');assert.equal(await md.locator('#history button').count(),4);
  for(const p of [md,adm])assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1));
  await md.locator('#history button').last().click();await md.getByText(/Internación cerrada/).waitFor();
  assert.equal(await md.inputValue('#chart'),old);assert(await md.locator('#save').isDisabled());
  await md.click('#history summary');await md.locator('#history button').first().click();
  await md.frameLocator('iframe').locator('#in_diag').waitFor();
  assert.equal(await md.frameLocator('iframe').locator('#in_diag').inputValue(),'');
  assert.deepEqual(errors,[]);console.log('PASS móvil 360/390, validación HC, acceso histórico por equipo, regreso al formulario vacío')
 }finally{await browser?.close();await bridge?.stop();server?.close();remote?.close();a.close();b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,1000));process.exitCode=1})
