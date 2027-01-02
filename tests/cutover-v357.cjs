const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{
 const {ledger,createPair}=await import('../v357/ledger.mjs');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ensayo-357-'));
 const times=[];
 const sites=[];
 const action=(chart,base,patch)=>({chart,id:randomUUID(),base,patch});
 let now=Date.now();
 const open=(label,side,cfg)=>ledger(path.join(root,label+'-'+side),cfg[side],()=>now);
 try{
 for(const label of ['norte','sur']){
  const cfg=createPair(label,{alta:'admin',med:'medico',enf:'enfermero',obs:'observador'});
  const local=open(label,'local',cfg),cloud=open(label,'cloud',cfg);
  const site={label,local,cloud,cfg,ids:[]};sites.push(site);
  site.sync=()=>{const p=site.local.packet();const reply=site.cloud.exchange(p);site.local.receive(p,reply)};
  site.sync();
  for(const bed of local.staff('alta').beds){
   const id=randomUUID();site.ids.push(id);
   local.manage('alta',{id,chart:id,base:0,patch:{op:'admit',bed,team:['med','enf','obs']}})
  }
  site.sync();
  for(const chart of site.ids)cloud.submit('med',action(chart,1,{ingreso:{ensayo:label}}));
  local.failed(0);
  assert(!local.status().online&&local.status().writable);
 }
 now+=70000;
 for(const s of sites)assert.throws(()=>s.cloud.read('med',s.ids[0]));
 for(let n=0;n<10;n++)for(const s of sites)for(const chart of s.ids){
  const t=performance.now(),base=1+n;
  const r=s.local.submit('enf',action(chart,base,{signosVitales:Array.from({length:n+1},(_,i)=>({ejemplo:i,sede:s.label}))}));
  assert.equal(r.result,'ok');times.push(performance.now()-t)
 }
 for(const s of sites){
  const {cfg,label,ids}=s;
  s.local.manage('alta',action('staff',0,{op:'disable',user:'obs'}));
  s.local.close();s.cloud.close();
  s.local=open(label,'local',cfg);s.cloud=open(label,'cloud',cfg);
  const lost=s.local.packet();s.cloud.exchange(lost);
  assert(!s.cloud.status().online);assert.throws(()=>s.cloud.read('obs',ids[0]));
  for(let i=0;i<30&&s.local.status().pending;i++)s.sync();
  assert(!s.cloud.role('obs'));assert.equal(s.local.status().pending,0);assert.equal(s.cloud.status().pending,0);
  for(const chart of ids){
   const a=s.local.read('med',chart),b=s.cloud.read('med',chart);
   assert.deepEqual(a.body,b.body);assert.equal(a.body.signosVitales.length,10);
   assert.equal(a.conflicts.length,1);assert.equal(b.conflicts.length,1);assert(!b.body.ingreso);
   assert.throws(()=>sites.find(x=>x!==s).local.read('med',chart))
  }
  const id=ids[0];
  s.cloud.submit('med',action(id,11,{ingreso:{ensayo:label}}));s.sync();s.sync();
  assert.equal(s.local.read('med',id).body.ingreso.ensayo,label);
 }
 now+=8*3600000;
 for(const s of sites){
  assert(!s.local.status().writable);
  assert.throws(()=>s.local.submit('med',action(s.ids[0],12,{ingreso:{}})));
  s.sync();assert(s.local.status().writable)
 }
 times.sort((a,b)=>a-b);
 console.log('PASS 2 sites / 60 episodes / 600 writes / 60 conflicts / recovery, partial batch, ACK loss, 8 h cut. SQLite only, p50 p95 p99 (ms)',[.5,.95,.99].map(q=>times[Math.ceil(q*times.length)-1].toFixed(2)).join(' '))
 }finally{for(const s of sites)for(const db of [s.local,s.cloud])try{db.close()}catch{}fs.rmSync(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e.stack?.slice(0,600));process.exitCode=1})
