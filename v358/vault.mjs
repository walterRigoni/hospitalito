// Respaldo de ensayo. La clave de recuperación nunca se manda al otro servidor.
import {reconcile} from './ledger.mjs';
import {DatabaseSync,backup} from 'node:sqlite';
import {createHash,randomBytes,randomUUID,createCipheriv,createDecipheriv} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,mkdtempSync,rmSync,linkSync,statSync,openSync,fsyncSync,closeSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const format='hc358-aes256gcm-1';
const aad=m=>Buffer.from(JSON.stringify([format,m.pair,m.side,m.id,m.seq,m.time]));
export function inspect(path,config){
 const db=new DatabaseSync(path,{readOnly:true});
 try{
  const one=q=>db.prepare(q).get();
  assert.equal(one('PRAGMA integrity_check').integrity_check,'ok');
  const meta=Object.fromEntries(db.prepare('select k,v from meta').all().map(x=>[x.k,x.v]));
  assert(meta.pair===config.pair&&meta.name===config.name&&meta.side===config.side&&meta.version==='358');
  const {n,seq}=one('select count(*) n, coalesce(max(seq),0) seq from decisions');
  assert(n===seq&&Number(meta.ack||0)<=seq);
  assert(!one("select 1 from decisions where seq<1 or id is not json_extract(action,'$.id') or seq is not json_extract(action,'$.seq') limit 1"));
  assert(!one("select 1 from charts c left join episodes e on c.id=e.chart where e.chart is null or c.rev is not (select max(json_extract(action,'$.rev')) from decisions where json_extract(action,'$.chart')=c.id) limit 1"));
  assert(!one('select 1 from episodes left join charts on chart=id where id is null'));
  assert(!one('select 1 from assignments a left join users u on a.user=u.name left join charts c on c.id=a.chart where c.id is null or u.active is not 1'));
  for(const f of db.prepare('select digest,bytes from files').iterate())assert.equal(createHash('sha256').update(f.bytes).digest('hex'),f.digest);
  assert(!one('PRAGMA foreign_key_check'));
  const summary=reconcile(db,config);
  assert.equal(summary.decisions,seq);
  return {...summary,pending:config.side==='cloud'?one('select count(*) n from queue').n:seq-Number(meta.ack||0)}
 }finally{db.close()}
}
function scratch(out,fn){
 if(existsSync(out))throw Error('Destino ocupado');
 const folder=mkdtempSync(join(dirname(out),'.hc358-'));
 return (async()=>{try{
  const tmp=join(folder,'copia');
  const result=await fn(tmp,folder);
  const fd=openSync(tmp,'r+');try{fsyncSync(fd)}finally{closeSync(fd)}
  linkSync(tmp,out);
  return result
 }finally{rmSync(folder,{recursive:true,force:true})}})()
}
export async function save(config,key,source,out){
 return scratch(out,async(tmp,folder)=>{
  const file=join(folder,'instantanea.sqlite');
  const db=new DatabaseSync(source,{readOnly:true});
  try{await backup(db,file)}finally{db.close()}
  const m={format,pair:config.pair,side:config.side,id:randomUUID(),time:Date.now(),seq:inspect(file,config).decisions};
  const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,nonce);
  cipher.setAAD(aad(m));
  const data=Buffer.concat([cipher.update(readFileSync(file)),cipher.final()]);
  writeFileSync(tmp,JSON.stringify({...m,iv:nonce.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:data.toString('base64')}),{flag:'wx',mode:0o600});
  return m
 })
}
export async function restore(config,key,archive,out){
 return scratch(out,async tmp=>{
  assert(!['-wal','-shm','-journal'].some(x=>existsSync(out+x)));
  const m=JSON.parse(readFileSync(archive,'utf8'));
  assert(m.format===format&&m.pair===config.pair&&m.side===config.side);
  const decipher=createDecipheriv('aes-256-gcm',key,Buffer.from(m.iv,'base64'),{authTagLength:16});
  decipher.setAAD(aad(m));decipher.setAuthTag(Buffer.from(m.tag,'base64'));
  const plain=Buffer.concat([decipher.update(m.data,'base64'),decipher.final()]);
  writeFileSync(tmp,plain,{mode:0o600,flag:'wx'});
  assert.equal(inspect(tmp,config).decisions,m.seq);
  // Un respaldo antiguo no acredita un enlace vigente. Exigir resincronización.
  const db=new DatabaseSync(tmp);
  try{db.exec("delete from meta where k='last'; pragma wal_checkpoint(truncate)")}finally{db.close()}
  return {id:m.id,seq:m.seq,time:m.time}
 })
}
// Adaptador parametrizado para el cliente PostgreSQL del servidor de staging.
export async function deposit(client,archive){
 const bytes=readFileSync(archive),m=JSON.parse(bytes);
 assert(m.format===format&&typeof m.data==='string');
 return client.query('insert into hc358_vault.archives(site,side,id,envelope) values ($1,$2,$3,$4) returning id',[m.pair,m.side,m.id,bytes])
}
export async function obtain(client,config,id,out){
 const {rows}=await client.query('select envelope from hc358_vault.archives where site=$1 and side=$2 and id=$3',[config.pair,config.side,id]);
 assert.equal(rows.length,1);
 const bytes=Buffer.from(rows[0].envelope);
 assert.equal(JSON.parse(bytes).id,id);
 writeFileSync(out,bytes,{flag:'wx',mode:0o600})
}
async function main(){
 process.umask(0o077);
 const [cmd,side,keyfile,archive,out]=process.argv.slice(2);
 if(cmd==='keygen'){writeFileSync(side,randomBytes(32),{flag:'wx',mode:0o600});console.log('Clave creada. Guardala fuera de los servidores y del repositorio.');return}
 assert(['local','cloud'].includes(side)&&['save','restore'].includes(cmd));
 const root=process.env.HC358_DIR||fileURLToPath(new URL('privado358/',import.meta.url));
 const config=JSON.parse(readFileSync(join(root,side+'.json'),'utf8'));
 assert.equal(config.side,side);
 if(process.platform!=='win32')assert.equal(statSync(keyfile).mode&0o077,0);
 const key=readFileSync(keyfile);
 const r=cmd==='save'?await save(config,key,join(root,side+'.sqlite'),archive):await restore(config,key,archive,out);
 console.log(cmd==='save'?'Copia cifrada':'Recuperación aislada',r.id,'· secuencia',r.seq,'·',new Date(r.time).toISOString())
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(()=>{console.error('No se completó. Revisá clave, integridad, permisos, sede, lado y destino vacío.');process.exitCode=1})
