const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {randomBytes,randomUUID}=require('node:crypto');
(async()=>{
 const {save,restore,deposit,obtain}=await import('../v357/vault.mjs');
 const {createPair,ledger}=await import('../v357/ledger.mjs');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'hc357-'));
 const file=x=>path.join(root,x);
 const pair=createPair('Ficticia',{gerente:'admin',prof:'medico'}),other=randomUUID();
 const a=ledger(file('source'),pair.local),b=ledger(':memory:',pair.cloud);
 const client=new PGlite();
 try{
 const packet=a.packet();a.receive(packet,b.exchange(packet));
 const id=randomUUID();
 a.manage('gerente',{base:0,id,chart:id,patch:{op:'admit',bed:'UTI-1',team:['prof']}});
 a.submit('prof',{id:randomUUID(),chart:id,base:1,patch:{evoluciones:['ENSAYO-FICTICIO-357']}});
 const key=randomBytes(32);
 const m=await save(pair.local,key,file('source'),file('archive'));
 const raw=fs.readFileSync(file('archive'),'utf8');
 assert(!raw.includes('ENSAYO-FICTICIO-357'));
 fs.writeFileSync(file('wrong'),JSON.stringify({...JSON.parse(raw),seq:99}));
 for(const args of [[pair.local,key,'wrong'],[pair.cloud,key,'archive'],[pair.local,randomBytes(32),'archive'],[{...pair.local,pair:other},key,'archive']]){
  await assert.rejects(restore(args[0],args[1],file(args[2]),file('invalid')));
  assert(!fs.existsSync(file('invalid')))
 }
 const sql=x=>fs.readFileSync(path.join(__dirname,'..','v357',x+'.sql'),'utf8');
 await client.exec(sql('vault'));
 await client.exec("create role nodo_a;create role nodo_b;create role anon; grant hc357_writer to nodo_a,nodo_b");
 await client.query("insert into hc357_vault.bindings values ('nodo_a',$1,'local'),('nodo_b',$2,'local')",[pair.local.pair,other]);
 await client.exec('set role nodo_a');
 assert.equal((await deposit(client,file('archive'))).rows[0].id,m.id);
 await assert.rejects(deposit(client,file('archive')));
 await assert.rejects(client.exec("delete from hc357_vault.archives"));
 await assert.rejects(client.exec("update hc357_vault.bindings set side='cloud'"));
 await client.exec("set role nodo_b");
 await assert.rejects(deposit(client,file('archive')));
 await assert.rejects(obtain(client,pair.local,m.id,file('invalid')));
 assert.equal((await client.query("select * from hc357_vault.archives")).rows.length,0);
 await client.exec("set role anon");await assert.rejects(client.query('select * from hc357_vault.archives'));
 await client.exec("set role nodo_a");
 await obtain(client,pair.local,m.id,file('retrieved'));
 const out=await restore(pair.local,key,file('retrieved'),file('recovered'));
 assert.equal(out.seq,2);await assert.rejects(restore(pair.local,key,file('archive'),file('recovered')));
 const copy=ledger(file('recovered'),pair.local);
 try{
 assert(!copy.status().writable);
 assert.deepEqual(copy.read('prof',id).body,a.read('prof',id).body);
 const p=copy.packet();copy.receive(p,b.exchange(p));assert(copy.status().writable);
 assert.deepEqual(b.read('prof',id).body,copy.read('prof',id).body)
 }finally{copy.close()}
 await client.exec("reset role");
 await assert.rejects(client.exec(sql('rollback')));await client.exec('rollback');
 await client.exec("delete from hc357_vault.archives");
 await client.exec(sql('rollback'));
 console.log('PASS encrypted backup, wrong key, tamper, tenant and side, isolated restore, replay, PostgreSQL RLS A/B, rollback guard');
 }finally{a.close();b.close();await client.close();fs.rmSync(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e.message.slice(0,200),e.stack?.split('\n').slice(-3).join('\n'));process.exitCode=1})
