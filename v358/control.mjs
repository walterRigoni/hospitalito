// Offline checks on synthetic datasets only. Never connect a restored pair to a live server.
import {inspect,save,restore} from './vault.mjs';
import {randomUUID} from 'node:crypto';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {linkSync,readFileSync,mkdtempSync,statSync,rmSync,realpathSync} from 'node:fs';
import assert from 'node:assert/strict';

export function compare(local,cloud,left,right){
 assert(left.side==='local'&&right.side==='cloud'&&left.pair===right.pair&&left.name===right.name);
 assert.deepEqual(left.people,right.people);
 const a=inspect(local,left),b=inspect(cloud,right);
 assert(a.pending===0&&b.pending===0);
 assert.deepEqual(a,b);
 const {digest,...counts}=a;
 return counts
}

export async function checkpoint(config,key,source,target){
 const id=randomUUID(),name=config.side+'-'+Date.now()+'-'+id+'.hc358';
 const folder=mkdtempSync(join(target,'.hc358-check-'));
 try{
  const archive=join(folder,'snapshot'),copy=join(folder,'test.sqlite');
  const m=await save(config,key,source,archive);
  const restored=await restore(config,key,archive,copy);
  assert(m.id===restored.id&&m.seq===restored.seq);
  linkSync(archive,join(target,name));
  return {name,seq:m.seq}
 }finally{rmSync(folder,{force:true,recursive:true})}
}

async function main(){
 process.umask(0o077);
 const [cmd,side,keypath,folder,minutes]=process.argv.slice(2);
 const root=process.env.HC358_DIR||fileURLToPath(new URL('privado358/',import.meta.url));
 const config=s=>JSON.parse(readFileSync(join(root,s+'.json'),'utf8'));
 const db=s=>join(root,s+'.sqlite');
 if(cmd==='comparar'){
  const r=compare(db('local'),db('cloud'),config('local'),config('cloud'));
  console.log('Conciliación correcta · historias',r.people,'· internaciones',r.episodes,'· adjuntos',r.files,'· decisiones',r.decisions,'· sin aplicar',r.rejected,'· pendientes',r.pending);return
 }
 assert(['copia','programar'].includes(cmd)&&['local','cloud'].includes(side));
 const cfg=config(side);assert(cfg.side===side);
 const directory=realpathSync(folder),keyFile=realpathSync(keypath);
 assert(directory!==realpathSync(root)&&dirname(keyFile)!==directory&&dirname(keyFile)!==realpathSync(root));
 if(process.platform!=='win32')for(const f of [keyFile,directory])assert.equal(statSync(f).mode&0o077,0);
 const key=readFileSync(keyFile);assert.equal(key.length,32);
 const once=async()=>{
  const r=await checkpoint(cfg,key,db(side),directory);
  console.log('Copia recuperada y verificada',r.name,'· secuencia',r.seq)
 };
 if(cmd==='copia')return once();
 const interval=Number(minutes);assert(Number.isInteger(interval)&&interval>=1&&interval<=1440);
 for(;;){
  try{await once()}catch{console.error(new Date().toISOString(),'Falló la copia. Revisá disco, permisos, configuración e integridad.')}
  await new Promise(resolve=>setTimeout(resolve,interval*60000))
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(()=>{
 console.error('Control fallido. Verificá par, clave, permisos, espacio, pendientes e integridad. Conservá ambas bases sin reemplazarlas.');process.exitCode=1
})
