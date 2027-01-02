import {createPair,ledger,rights} from './ledger.mjs';
import {serve,relay} from './server.mjs';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {randomBytes} from 'node:crypto';
const root=process.env.HC356_DIR||fileURLToPath(new URL('privado/',import.meta.url));
const file=k=>join(root,k);
const options=side=>JSON.parse(readFileSync(file(side+'.json'),'utf8'));
const sides=['local','cloud'];
process.umask(0o077);
async function main(){
 const cmd=process.argv[2]||'ambos';
 if(!['ambos','preparar','local','cloud','copia'].includes(cmd))throw Error('Comando no reconocido');
 mkdirSync(root,{recursive:true,mode:0o700});
 if(cmd==='preparar'||(cmd==='ambos'&&!sides.some(s=>existsSync(file(s+'.json'))))){
  if(!process.stdout.isTTY||!process.stdin.isTTY)throw Error('Usá una terminal privada para crear las cuentas de simulación.');
  if(sides.some(s=>existsSync(file(s+'.json'))||existsSync(file(s+'.sqlite'))))throw Error('Esta carpeta ya está preparada. No se reemplazarán sus datos.');
  const term=createInterface({input:process.stdin,output:process.stdout});
  const name=(await term.question('Nombre ficticio de la sede [Centro de ensayo] ')).trim().slice(0,48)||'Centro de ensayo';
  const users={};for(const role of Object.keys(rights))users[role+'1']=role;
  users.medico2='medico';users.enfermero2='enfermero';
  const pair=createPair(name,users);
  for(const side of sides)writeFileSync(file(side+'.json'),JSON.stringify(pair[side]),{mode:0o600,flag:'wx'});
  console.log('Claves ficticias para ambos servidores. Se muestran solo ahora. Guardalas en un lugar privado.');
  for(const [user,pass] of Object.entries(pair.passwords))console.log(user.padEnd(19),pass);
  await term.question('Presioná Enter para borrar las claves de esta pantalla. ');term.close();console.clear();
  if(cmd==='preparar')return
 }
 if(cmd==='copia'){
  const side=process.argv[3];
  if(!sides.includes(side)||!existsSync(file(side+'.sqlite')))throw Error('Elegí local o cloud e iniciá el ensayo antes de copiar.');
  const dest=file(side+'-'+Date.now()+'-'+randomBytes(4).toString('hex')+'.sqlite');
  const db=ledger(file(side+'.sqlite'),options(side));
  try{await db.backup(dest);console.log('Copia de ensayo creada en',resolve(dest))}finally{db.close()}return
 }
 const endpoints=[],dbs=[];
 let link,remote=process.env.HC356_REMOTE;
 const stop=async()=>{await link?.stop();for(const s of endpoints)s.close();for(const db of dbs)db.close()};
 try{
  for(const side of ['cloud','local']){
   if(cmd!=='ambos'&&cmd!==side)continue;
   const cfg=options(side);if(cfg.side!==side)throw Error('La configuración corresponde al otro servidor.');
   const db=ledger(file(side+'.sqlite'),cfg);dbs.push(db);
   const lan=cmd==='ambos'?{}:{origin:process.env.HC356_ORIGIN,bind:process.env.HC356_BIND,key:process.env.HC356_TLS_KEY,cert:process.env.HC356_TLS_CERT};
   if(side==='local')link=relay(db,cfg,remote);
   const server=await serve(db,cfg,link,side==='cloud'?Number(process.env.HC356_CLOUD_PORT||7357):Number(process.env.HC356_LOCAL_PORT||7356),lan);
   endpoints.push(server);
   if(side==='cloud')remote=server.url;
   console.log(side==='cloud'?'Nube de ensayo':'Sede local',server.url)
  }
  link?.start();console.log('Solo pacientes ficticios. No cierres esta ventana. Ctrl+C para terminar.');
  for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>stop().then(()=>process.exit(0)))
 }catch(e){await stop();throw e}
}
main().catch(e=>{console.error('No se inició el ensayo. Revisá la carpeta privada, las direcciones y los puertos.',e.code||'');process.exitCode=1})
