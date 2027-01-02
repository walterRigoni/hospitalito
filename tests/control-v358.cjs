const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {randomUUID,randomBytes}=require('node:crypto'),{DatabaseSync}=require('node:sqlite'),cp=require('node:child_process');
(async()=>{
 const {ledger,createPair}=await import('../v358/ledger.mjs');
 const {compare,checkpoint}=await import('../v358/control.mjs');
 const {restore,inspect}=await import('../v358/vault.mjs');
 const cfg=createPair('Simulación',{adm:'admin',md:'medico',otro:'medico',lab:'bioquimico'});
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'control358-')),pathOf=f=>path.join(root,f);
 const key=randomBytes(32),dir=pathOf('copias');fs.mkdirSync(dir,{mode:0o700});
 const local=pathOf('local.sqlite'),remote=pathOf('cloud.sqlite');
 const a=ledger(local,cfg.local),b=ledger(remote,cfg.cloud);
 const sync=()=>{const p=a.packet();a.receive(p,b.exchange(p))};
 const compareNow=()=>compare(local,remote,cfg.local,cfg.cloud);
 const act=(chart,base,patch)=>({id:randomUUID(),chart,base,patch});
 const snapshot=async (db,config)=>checkpoint(config,key,db,dir);
 try{
  sync();
  const x=randomUUID(),y=randomUUID(),z=randomUUID(),team=['md','lab'];
  a.manage('adm',{id:x,chart:x,base:0,patch:{op:'admit',bed:'UTI-1',team}});
  a.submit('md',act(x,1,{ingreso:{texto:'Simulación ingreso'},evoluciones:['Revisión de ensayo']}));
  a.submit('lab',act(x,2,{file358:{kind:'pdf',data:Buffer.from('%PDF-1.4 ensayo A').toString('base64')}}));
  sync();b.submit('md',act(x,3,{evoluciones:['Cambio no confirmado']}));
  assert.throws(compareNow);
  const pending=await snapshot(remote,cfg.cloud);assert.equal(pending.seq,3);
  a.manage('adm',act(x,3,{op:'discharge'}));
  a.manage('adm',{id:y,chart:y,base:0,patch:{op:'readmit',previous:x,hc:1,bed:'UTI-1',team:['otro']}});
  a.manage('adm',{id:z,chart:z,base:0,patch:{op:'admit',bed:'UTI-2',team}});
  sync();assert.throws(compareNow);sync();
  b.submit('otro',act(y,1,{ingreso:{texto:'Otro episodio'}}));sync();sync();
  a.manage('adm',act('staff',0,{op:'disable',user:'lab'}));sync();
  const result=compareNow();assert.deepEqual(result,{people:2,episodes:3,files:1,decisions:9,rejected:1,pending:0});
  const m=await snapshot(local,cfg.local),n=await snapshot(remote,cfg.cloud);
  const left=pathOf('left'),right=pathOf('right');
  await restore(cfg.local,key,path.join(dir,m.name),left);await restore(cfg.cloud,key,path.join(dir,n.name),right);
  assert.deepEqual(compare(left,right,cfg.local,cfg.cloud),result);
  for(const change of ["update charts set body='{}' where rev=2","delete from assignments","update people set hc=9 where hc=2","update files set author='md'","update users set active=1 where name='lab'","update episodes set previous=null where previous is not null"]){
   const p=pathOf(randomUUID());await restore(cfg.local,key,path.join(dir,m.name),p);
   const sql=new DatabaseSync(p);try{sql.exec(change)}catch(e){assert.match(e.message,/UNIQUE/);continue}finally{sql.close()}
   assert.throws(()=>inspect(p,cfg.local));await assert.rejects(snapshot(p,cfg.local))
  }
  assert.equal(fs.readdirSync(dir).length,3);
  for(const s of ['local','cloud'])fs.writeFileSync(pathOf(s+'.json'),JSON.stringify(cfg[s]));
  const keys=pathOf('keys');fs.mkdirSync(keys,{mode:0o700});const secret=path.join(keys,'key');
  fs.writeFileSync(secret,key,{mode:0o600});
  const cli=args=>cp.spawnSync(process.execPath,[path.join(__dirname,'../v358/control.mjs'),...args],{env:{...process.env,HC358_DIR:root},encoding:'utf8'});
  assert.equal(cli(['comparar']).status,0);assert.equal(cli(['copia','cloud',secret,dir]).status,0);
  assert.equal(cli(['programar','local',secret,dir,'0']).status,1);
  const loop=cp.spawn(process.execPath,[path.join(__dirname,'../v358/control.mjs'),'programar','local',secret,dir,'15'],{env:{...process.env,HC358_DIR:root}});
  try{await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('timeout')),8000);
   loop.stdout.once('data',b=>{clearTimeout(timer);String(b).includes('verificada')?resolve():reject(Error('output'))})
  })}finally{loop.kill()}
  assert.equal(fs.readdirSync(dir).length,5);
  console.log('PASS recuperación de ambos lados, identidad y reingreso, cola, cambios de contenido, adjuntos, permisos y copias programadas')
 }finally{a.close();b.close();fs.rmSync(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e.stack?.slice(0,1100));process.exitCode=1})
