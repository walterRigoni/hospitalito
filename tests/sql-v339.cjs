const fs=require('node:fs'),assert=require('node:assert/strict'),{PGlite}=require('@electric-sql/pglite');
(async()=>{
 const db=new PGlite();
 try{
 const read=p=>fs.readFileSync(p,'utf8');
 const original=read('v339/rollback.sql');
 const changed=read('supabase/migrations/20261226000742_hospitalito_v339_sync.sql');
 await db.exec(original);
 const a={at:"t",value:20},b={...a,value:21},c={name:"c"},d={profileId:"a",units:'u'};
 const samples=[[],[null,null],[1,1,2],[a,a,b,c,a,c,d,d,null,{},true],['á','ñ','é'],[a],[a,b]];
 for(let n=0;n<20;n++)samples.push([...samples[n%7],b,null,a,a,d,c,c,...samples[6-n%7]]);
 const payloads=samples.flatMap(h=>{const x={id:'e',text:'ñ',heparinAdjustmentHistory:h,protocolProfiles:h},plan={items:[x],infusionesContinuas:[x,x],medicacionReglada:[null,x]},days={day:plan,alt:{...plan,medicacionReglada:[x,x,x]},foo:{items:[x],other:'a'},bar:{items:[x],other:'b'},later:null,empty:{items:[]}};return [['clinical','x::prescripciones',{value:{...plan,dailySnapshots:days}}],['pharmacyDrugs','main',{value:[x,{},null,x]}],['clinical','x::labRequests',{value:h}]]});
 payloads.push(['clinical','id::prescripciones',{value:{dailySnapshots:{}}}],['clinical','z::prescripciones',{value:{dailySnapshots:null}}],['clinical','q::prescripciones',{value:{dailySnapshots:{x:{items:[{heparinAdjustmentHistory:[a,b,a]}]},y:{items:[{heparinAdjustmentHistory:[a,b,b]}]}}}}]);
 const check=async()=>{const rows=[];for(const [b,id,p] of payloads)rows.push((await db.query("select public.hc336_payload($1,$2,$3) as v",[b,id,JSON.stringify(p)])).rows[0].v);return rows};
 const run=async()=>{
 const times=[];
 for(let i=0;i<4;i++){
  const start=performance.now();
  const r=await db.query(`select jsonb_array_length(public.hc336_payload('clinical','qa::prescripciones',p)#>'{value,dailySnapshots,1,items,0,heparinAdjustmentHistory}') n from fixture`);
  assert.equal(r.rows[0].n,5);
  if(i)times.push(Math.round(performance.now()-start))
 }
 return times
 };
 await db.exec(`create temp table fixture as with sample as (select jsonb_agg(jsonb_build_object('at',i%5,'info',repeat('x',80))) h from generate_series(1,1500) i),days as (select jsonb_object_agg(j::text,jsonb_build_object('items',jsonb_build_array(jsonb_build_object('heparinAdjustmentHistory',h)))) d from sample,generate_series(1,12) j) select jsonb_build_object('value',jsonb_build_object('dailySnapshots',d)) p from days`);
 const baseline=await check();console.log('before',await run());
 await db.exec('begin;'+changed+'commit;');
 assert.deepEqual(await check(),baseline);console.log('after',await run());
 await db.exec(original);assert.deepEqual(await check(),baseline);console.log('PASS',payloads.length,'fixtures, rollback')
 }finally{await db.close()}
})()
