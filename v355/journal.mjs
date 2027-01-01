// Isolated append-only rehearsal. No clinical payloads, patient IDs or free text.
import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
export const kinds={medica:['evolution-1','evolution-2'],enfermero:['nursing-1','nursing-2']};
export function journal(db,clock=Date.now){
 db.exec(`CREATE TABLE IF NOT EXISTS pilot(id INTEGER PRIMARY KEY CHECK(id=1),generation TEXT,mode TEXT DEFAULT 'cloud',
 revision INTEGER DEFAULT -1,confirmed INTEGER DEFAULT 0,lastOK INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0);
 INSERT OR IGNORE INTO pilot(id) VALUES(1);
 CREATE TABLE IF NOT EXISTS entries(generation TEXT,seq INTEGER,id TEXT UNIQUE,chart TEXT,author TEXT,entry TEXT,at TEXT,
 PRIMARY KEY(generation,seq));
 CREATE INDEX IF NOT EXISTS by_chart ON entries(generation,chart,seq);
 CREATE TABLE IF NOT EXISTS staff(login TEXT PRIMARY KEY,salt TEXT,digest BLOB); `);
 const state=()=>db.prepare('SELECT * FROM pilot').get();
 const high=g=>db.prepare('SELECT coalesce(max(seq),0) AS n FROM entries WHERE generation=?').get(g).n;
 const allowed=s=>!s.blocked&&s.mode==='hybrid'&&s.generation&&s.lastOK>0&&clock()>=s.lastOK&&clock()-s.lastOK<8*3600000;
 const listeners=new Set();
 let wake=()=>{},online=false;
 const notify=()=>{for(const callback of listeners)try{callback()}catch{}};
 function tx(fn){
  db.exec('BEGIN IMMEDIATE');
  try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}
 }
 function summary(){
  const s=state();
  return {mode:s.mode,confirmed:s.confirmed,pending:high(s.generation)-s.confirmed,lastOK:s.lastOK,
    writable:!!allowed(s),blocked:!!s.blocked,online:online&&clock()>=s.lastOK&&clock()-s.lastOK<180000}
 }
 function account(login){
  if(!Object.hasOwn(kinds,login))throw Error('Usuario de ensayo desconocido.');
  const pass=randomBytes(18).toString('base64url'),salt=randomBytes(16).toString('hex');
  db.prepare('INSERT OR REPLACE INTO staff VALUES(?,?,?)').run(login,salt,scryptSync(pass,salt,32));
  return pass
 }
 function login(user,pass){
  const row=db.prepare('SELECT * FROM staff WHERE login=?').get(user);
  const attempt=scryptSync(pass,row?.salt||'synthetic',32);
  return !!row&&timingSafeEqual(row.digest,attempt)
 }
 function packet(){
  const s=state();
  const batch=db.prepare('SELECT seq,id,chart,author,entry,at FROM entries WHERE generation=? AND seq>? ORDER BY seq LIMIT 32').all(s.generation,s.confirmed);
  return {protocol:355,generation:s.generation,revision:s.revision,batch,
    drained:s.mode==='draining'&&!batch.length?s.confirmed:null}
 }
 function apply(r,p,commit){
  if(!r.generation||!['cloud','hybrid','draining'].includes(r.mode)||!Number.isSafeInteger(r.revision)
    ||r.revision<p.revision||r.confirmed!==(p.batch.at(-1)?.seq??state().confirmed)
    ||(p.generation&&r.generation!==p.generation))throw Error('Confirmación de sede inconsistente.');
  const prior=summary();
  tx(()=>{
   const s=state();
   if(s.generation!==p.generation||s.revision!==p.revision||r.confirmed<s.confirmed||
    (r.mode==='cloud'&&r.confirmed!==high(s.generation)))throw Error('La cola local cambió.');
   db.prepare('UPDATE pilot SET generation=?,revision=?,mode=?,confirmed=?,lastOK=?,blocked=0').run(r.generation,r.revision,r.mode,r.confirmed,clock());
   commit()
  });
  online=true;
  if(!prior.online||prior.pending||prior.mode!==r.mode||prior.blocked)notify();
  if(r.revision!==p.revision||summary().pending||r.mode==='draining')wake()
 }
 function failed(status){
  const was=online;online=false;
  if([401,403,410].includes(status))db.exec('UPDATE pilot SET blocked=1');
  if(was||status)notify()
 }
 function reset(){
  const s=summary();
  if(s.pending||(s.mode!=='cloud'&&!s.blocked))throw Error('Hay una transición o registros pendientes. No cambies de vínculo.');
 }
 function add(user,{chart,id,entry,base}){
  if(!kinds[user]?.includes(entry)||!['demo-1','demo-2'].includes(chart)||!Number.isSafeInteger(base)
    ||typeof id!=='string'||!(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/).test(id))throw Error('Datos de prueba inválidos.');
  const result=tx(()=>{
   const s=state();
   if(!allowed(s))throw Error('Escritura local no habilitada.');
   const prior=db.prepare('SELECT * FROM entries WHERE id=?').get(id);
   if(prior){
    if(prior.generation!==s.generation||prior.author!==user||prior.entry!==entry||prior.chart!==chart)throw Error('Identificador en conflicto.');
    return prior.seq
   }
   const latest=db.prepare('SELECT coalesce(max(seq),0) AS n FROM entries WHERE generation=? AND chart=?').get(s.generation,chart);
   if(latest.n!==base)throw Error('Hay novedades. Revisá la historia antes de guardar.');
   const seq=high(s.generation)+1;
   db.prepare('INSERT INTO entries VALUES(?,?,?,?,?,?,?)').run(s.generation,seq,id,chart,user,entry,new Date(clock()).toISOString());
   return seq
  });
  notify();wake();return result
 }
 return {account,login,summary,add,packet,apply,failed,reset,
  renew(){reset();db.exec("UPDATE pilot SET generation=NULL,mode='cloud',revision=-1,confirmed=0,lastOK=0,blocked=0");online=false;notify()},
  list(chart,after=0){
   if(!['demo-1','demo-2'].includes(chart))throw Error('Historia de ensayo desconocida.');
   const s=state();
   return {siteState:summary(),rows:db.prepare('SELECT seq,id,author,entry,at FROM entries WHERE generation=? AND chart=? AND seq>? ORDER BY seq').all(s.generation,chart,after)}
  },
  listen(fn){listeners.add(fn);return ()=>listeners.delete(fn)},onChange(fn){wake=fn}
 }
}
