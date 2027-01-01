// Local pilot. No HTTP listener. The only queued operation is a numbered diagnostic.
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes,randomInt} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {setTimeout as wait} from 'node:timers/promises';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
const key=()=>randomBytes(32).toString('hex');
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function endpoint(url){
 const host=new URL(url);
 if(host.protocol!=='https:'||host.username||host.password||host.pathname!=='/'||host.hash||host.search)
  throw Error('Se requiere el origen HTTPS del proyecto de ensayo.');
 return host.origin+'/functions/v1/hospitalito-setup'
}
export function openBridge(file,site,url,apiKey,transport=fetch){
 const api=endpoint(url);
 if(!site||site.length>160||!apiKey?.startsWith('sb_publishable_'))throw Error('Revisá institución y clave pública de ensayo.');
 const db=new DatabaseSync(file);
 db.exec('PRAGMA busy_timeout=2000;PRAGMA synchronous=FULL; PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS node(id INTEGER PRIMARY KEY CHECK(id=1),site TEXT,api TEXT,install TEXT,agent TEXT,ack INTEGER DEFAULT 0,pending INTEGER)');
 db.prepare('INSERT OR IGNORE INTO node(id,site,api,install) VALUES(1,?,?,?)').run(site,api,key());
 const read=()=>db.prepare('SELECT * FROM node').get();
 if(read().site!==site||read().api!==api){db.close();throw Error('Esta instalación corresponde a otra sede o nube.')}
 async function post(args){
  const res=await transport(api,{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',headers:{apikey:apiKey,'content-type':'application/json'},
    body:JSON.stringify({action:'bridge354',site,...args}),signal:AbortSignal.timeout(5000)});
  if(!res.ok)throw Object.assign(Error('Sin confirmación de la nube ('+res.status+').'),{status:res.status});
  const data=await res.json();
  if(!data.ok||!data.state)throw Error('Respuesta inesperada de la nube.');
  return data.state
 }
 let flight;
 async function send(){
  // Commit before I/O. On restart or a lost ACK, send exactly this sequence again.
  db.prepare('UPDATE node SET pending=ack+1 WHERE pending IS NULL AND agent IS NOT NULL').run();
  const {agent,pending}=read();
  if(!agent)throw Error('Falta vincular esta instalación.');
  const r=await post({task:'pulse',agent,seq:pending});
  if(r.waiting===true)return {waiting:true};
  if(r.ack!==pending)throw Error('Confirmación incorrecta.');
  db.prepare('UPDATE node SET ack=pending,pending=NULL WHERE agent=? AND pending=?').run(agent,pending);
  return {ack:pending}
 }
 return {
  fingerprint:createHash('sha256').update(read().install).digest('hex'),
  async offer(){
   const code=Array.from({length:12},()=>alphabet[randomInt(alphabet.length)]).join('');
   const agent=key();
   const r=await post({task:'offer',agent,install:read().install,code});
   if(r.waiting!==true)throw Error('No se pudo iniciar la vinculación.');
   db.prepare('UPDATE node SET agent=?,ack=0,pending=NULL').run(agent);
   return code.match(/.{4}/g).join('-')
  },
  pulse(){return flight??=send().finally(()=>flight=null)},
  status(){const {ack,pending}=read();return {ack,pending}},
  close(){db.close()}
 }
}
async function main(){
 process.umask(0o077);
 const {HC354_SITE:site,HC354_ORIGIN:url,HC354_KEY:apiKey,HC354_DIR:dir}=process.env;
 const command=process.argv[2];
 if(!['preparar','vincular','iniciar'].includes(command)||!dir)throw Error('Revisá HC354_DIR y elegí preparar, vincular o iniciar.');
 mkdirSync(dir,{recursive:true,mode:0o700});
 const node=openBridge(join(dir,'bridge.sqlite'),site,url,apiKey);
 try{
  if(command==='preparar')return console.log(JSON.stringify({[site]:node.fingerprint}));
  if(command==='vincular'){
   if(!process.stdout.isTTY)throw Error('Mostrá el código desde una terminal privada.');
   if(process.stdin.isTTY&&node.status().ack){
    try{
     const previous=await node.pulse();
     if(previous.ack){console.log('Ya está vinculado. Usá Iniciar para reanudar las pruebas.');return}
    }catch(e){if(e.status!==403)throw e}
   }
   const pin=await node.offer();
   console.log('Hospitalito · Servidor local de prueba');
   console.log('Institución',site);
   console.log('En ADMIN > Institución > Servidor local, ingresá este código de un solo uso.');
   console.log('\n       '+pin+'\n');
   console.log('Vence en 10 minutos. Dejá abierta esta ventana durante la prueba.');
  }
  let delay=4000,first=true;
  for(;;){
   try{
    const result=await node.pulse();
    if(first&&result.ack){
     first=false;
     if(process.stdout.isTTY&&command==='vincular')console.clear();
     console.log('Hospitalito · Conexión de prueba confirmada. La atención sigue en la nube.');
     console.log('Si cerrás la ventana, usá Iniciar para continuar las pruebas.')
    }
    delay=4000;
    await wait(result.waiting?12000:90000)
   }catch(e){
    if([400,401,403,404].includes(e.status))throw Error('Vínculo vencido o no autorizado. Revisá el estado con el administrador.');
    if(e.status===429)delay=300000;
    console.warn('Prueba pendiente. Se reintentará sin duplicarla.');
    await wait(delay+randomInt(1500));delay=Math.min(delay*2,300000)
   }
  }
 }finally{node.close()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1})
