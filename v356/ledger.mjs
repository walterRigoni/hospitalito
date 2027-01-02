// Autoridad de ensayo. Cada archivo pertenece a un solo par de sede/nube.
import {DatabaseSync,backup} from 'node:sqlite';
import {createHash,randomUUID,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
export const charts=['demo-1','demo-2'];
const medical='ingreso ingresoFull ingresosPrev evoluciones evolucionesFull ambulatorio prescripciones invasiones epicrisisFull epicrisisTransfers surgicalSheets consentimientos calculatedScales clinicalMedia nutritionRequests hemotherapyRequests kinesiologiaRequests labRequests imageRequests microRequests signosVitales balances balanceDetalles';
export const rights=Object.fromEntries(Object.entries({
 medico:medical,enfermero:'nursingReports signosVitales balances balanceDetalles invasiones',
 bioquimico:'labResults labRequests',microbiologo:'microResults microRequests',imagenologo:'imageRequests imageResults',
 nutricionista:'nutritionRequests nutritionEvolutions',hemoterapia:'hemotherapyRequests hemotherapyEvolutions',
 kinesiologo:'kinesiologiaRequests kinesiologiaEvolutions',observador:'',admin:''
}).map(([k,v])=>[k,v.split(' ').filter(Boolean)]));
const ok=(b,status=409)=>{if(!b)throw Object.assign(Error('Operación rechazada'),{status})};
const json=JSON.stringify;
const hash=x=>createHash('sha256').update(json(x)).digest('hex');
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const int=x=>Number.isSafeInteger(x)&&x>=0;
function check(x,d=0){
 ok(d<42,400);
 if(typeof x==='string')ok(!/data:|javascript:|<\s*(?:iframe|script|object|embed)\b/i.test(x),400);
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){
  ok(!['__proto__','prototype','constructor'].includes(k),400);check(v,d+1)
 }
}
// A nursing acknowledgement may clear exactly one pending flag. Never accept a new order or altered dose.
function acknowledgement(old,next,user){
 if(!obj(old)||!obj(next)||!Array.isArray(old.infusionesContinuas)||!Array.isArray(next.infusionesContinuas))return false;
 const expected=structuredClone(old);
 let count=0;
 for(const [i,row] of expected.infusionesContinuas.entries()){
  const n=next.infusionesContinuas[i];
  if(json(row)===json(n))continue;
  if(!obj(n)||!row.pendingNurseAlert||row.deleted||row.active===false||typeof n.nurseSeenAt!=='string'||
   !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(n.nurseSeenAt))return false;
  Object.assign(row,{pendingNurseAlert:false,pendingNurseField:'',pendingHydrationChangeAlert:false,
   nurseSeenAt:n.nurseSeenAt,nurseSeenByName:'Prueba '+user,updatedAt:n.nurseSeenAt});
  count++
 }
 if(count!==1||!obj(next.dailySnapshots))return false;
 const diff=Object.keys(next.dailySnapshots).filter(k=>json(next.dailySnapshots[k])!==json(old.dailySnapshots?.[k]));
 if(diff.length!==1||!/^\d{4}-\d\d-\d\d$/.test(diff[0]))return false;
 const k=diff[0],day=next.dailySnapshots[k];
 if(!day||typeof day.savedAt!=='string'||day.savedAt.length>32)return false;
 expected.dailySnapshots??={};
 expected.dailySnapshots[k]={planDate:k,savedAt:day.savedAt,items:expected.infusionesContinuas};
 return json(expected)===json(next)
}
export function ledger(file,config,clock=Date.now){
 const {pair,side}=config,cloud=side==='cloud';
 ok(uuid(pair)&&['cloud','local'].includes(side));
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA busy_timeout=2000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS meta(k text primary key,v text);
 CREATE TABLE IF NOT EXISTS users(name text primary key,role text,salt text,digest blob,active int default 1);
 CREATE TABLE IF NOT EXISTS charts(id text primary key,rev integer,body text);
 CREATE TABLE IF NOT EXISTS decisions(seq integer primary key,id text unique,action text);
 CREATE TABLE IF NOT EXISTS queue(id text primary key,author text,body text,created integer);
 CREATE TABLE IF NOT EXISTS audit(at integer,actor text,action text,ref text);
 CREATE INDEX IF NOT EXISTS author_decisions ON decisions(json_extract(action,'$.user'),json_extract(action,'$.chart'),seq) WHERE json_extract(action,'$.result')<>'ok';
 CREATE TABLE IF NOT EXISTS reviewed(id text primary key,actor text,at integer);`);
 const run=(q,...args)=>db.prepare(q).run(...args),one=(q,...args)=>db.prepare(q).get(...args),all=(q,...args)=>db.prepare(q).all(...args);
 const meta=k=>one('select v from meta where k=?',k)?.v;
 const put=(k,v)=>run('insert or replace into meta values(?,?)',k,String(v));
 const tx=fn=>{db.exec('begin immediate');try{const r=fn();db.exec('commit');return r}catch(e){db.exec('rollback');throw e}};
 const audit=(actor,action,ref='')=>run('insert into audit values(?,?,?,?)',clock(),actor,action,ref);
 const role=u=>one('select role from users where name=? and active=1',u)?.role;
 const seq=()=>one('select coalesce(max(seq),0) n from decisions').n;
 const ack=()=>Number(meta('ack')||0);
 const get=id=>{ok(charts.includes(id),404);const r=one('select rev,body from charts where id=?',id);return {rev:r.rev,body:JSON.parse(r.body)}};
 if(!meta('pair'))tx(()=>{
  put('pair',pair);put('side',side);put('name',config.name);
  for(const id of charts)run('insert into charts values(?,0,?)',id,'{}');
  for(const [name,x] of Object.entries(config.people)){
   ok(Object.hasOwn(rights,x.role)&&/^[a-z0-9-]{2,40}$/.test(name));
   run('insert into users(name,role,salt,digest) values(?,?,?,?)',name,x.role,x.salt,Buffer.from(x.digest,'hex'))
  }
 });
 ok(meta('pair')===pair&&meta('side')===side&&meta('name')===config.name);
 const listeners=new Set();
 let online=false,wake=()=>{};
 const notify=()=>{for(const f of listeners)try{f()}catch{}};
 function status(){
  const last=Number(meta('last')||0),age=clock()-last;
  return {side,name:config.name,last,online:online&&age>=0&&age<65000,
   pending:cloud?one('select count(*) n from queue').n:seq()-ack(),
   writable:!!last&&!meta('blocked')&&age>=0&&age<(cloud?65000:8*3600000),seq:seq(),ack:ack()}
 }
 function read(user,chart,known=-1){
  const r=role(user);ok(r&&r!=='admin',403);
  const {body,rev}=get(chart);
  const pending=cloud?all('select id from queue where author=? and json_extract(body,\'$.chart\')=?',user,chart):[];
  const conflicts=all(`select id,action from decisions where json_extract(action,'$.user')=? and json_extract(action,'$.chart')=? and json_extract(action,'$.result')<>'ok' and id not in (select id from reviewed) order by seq desc limit 8`,user,chart).map(x=>JSON.parse(x.action));
  return {user,role:r,fields:r==='enfermero'?[...rights[r],'prescripciones']:rights[r],chart,rev,body:known===rev?undefined:body,pending,conflicts,state:status()}
 }
 function validate(a){
  ok(obj(a)&&uuid(a.id)&&charts.includes(a.chart)&&int(a.base)&&obj(a.patch)&&Object.keys(a.patch).length>0,400);
  ok(Buffer.byteLength(json(a))<=524288,413);check(a.patch);
  ok(Object.hasOwn(rights,a.role)&&Object.keys(a.patch).every(k=>rights[a.role].includes(k)||(a.role==='enfermero'&&k==='prescripciones'&&a.source==='local')),403);
  ok(a.pair===pair&&int(a.at)&&['cloud','local'].includes(a.source),403);
 }
 function apply(d){
  const cur=get(d.chart);
  if(d.result==='ok'){
   ok(d.base===cur.rev&&d.rev===cur.rev+1);
   run('update charts set rev=?,body=? where id=?',d.rev,json({...cur.body,...d.patch}),d.chart)
  }else ok(d.rev===cur.rev&&['conflict','expired','denied'].includes(d.result));
  run('insert into decisions values(?,?,?)',d.seq,d.id,json(d));audit(d.user,d.result,d.id)
 }
 const signature=x=>hash([x.pair,x.user,x.role,x.source,x.chart,x.base,x.patch]);
 const existing=a=>{
  const rec=one('select action from decisions where id=?',a.id);
  if(rec){const d=JSON.parse(rec.action);ok(signature(a)===signature(d));return d}
 };
 function decide(a){
  validate(a);const old=existing(a);if(old)return old;
  const cur=get(a.chart);
  const result=role(a.user)!==a.role?'denied':a.source==='cloud'&&(clock()-a.at>900000||a.at-clock()>60000)?'expired':cur.rev!==a.base?'conflict':'ok';
  const d={...a,seq:seq()+1,result,rev:cur.rev+Number(result==='ok'),decided:clock()};
  apply(d);return d
 }
 function submit(user,input){
  const r=role(user);ok(r&&r!=='admin',403);
  ok(obj(input)&&Object.keys(input).sort().join(',')==='base,chart,id,patch',400);
  const a={...input,pair,role:r,user,source:side,at:clock()};validate(a);
  const result=tx(()=>{
   const old=existing(a);if(old)return old;
   const q=one('select body from queue where id=?',a.id);
   if(q){ok(signature(a)===signature(JSON.parse(q.body)));return {result:'pending'}}
   ok(status().writable,503);
   if(cloud){
    ok(get(a.chart).rev===a.base);
    ok(!one("select 1 from queue where author=? and json_extract(body,'$.chart')=?",user,a.chart));
    run('insert into queue values(?,?,?,?)',a.id,user,json(a),clock());audit(user,'proposed',a.id);
    return {result:'pending'}
   }
   if(r==='enfermero'&&Object.hasOwn(a.patch,'prescripciones')){
    const start=get(a.chart);
    ok(start.rev===a.base&&acknowledgement(start.body.prescripciones,a.patch.prescripciones,user),403)
   }
   return decide(a)
  });
  notify();if(!cloud)wake();
  return {id:a.id,result:result.result,rev:result.rev}
 }
 function mark(user,id){
  const d=JSON.parse(one('select action from decisions where id=?',id)?.action||'null');
  ok(role(user)&&d&&d.user===user&&d.result!=='ok',403);
  tx(()=>{run('insert or ignore into reviewed values(?,?,?)',id,user,clock());audit(user,'reviewed',id)});notify()
 }
 function batch(q,...args){
  const list=[];let bytes=0;
  for(const row of all(q,...args)){bytes+=Buffer.byteLength(row.body);if(bytes>1200000)break;list.push(JSON.parse(row.body))}
  return list
 }
 const tip=n=>n?hash(JSON.parse(one('select action from decisions where seq=?',n).action)):'empty';
 function packet(){
  ok(!cloud);const base=ack();
  return {pair,base,tip:tip(base),events:batch('select action body from decisions where seq>? order by seq limit 32',base)}
 }
 function exchange(p){
  ok(cloud&&p.pair===pair,403);ok(Array.isArray(p.events)&&p.events.length<=32&&int(p.base)&&p.base<=seq()&&p.tip===tip(p.base));
  const prev=status();
  const response=tx(()=>{
   let n=p.base;
   for(const d of p.events){
    validate(d);ok(d.seq===++n);
    if(d.seq<=seq()){ok(tip(d.seq)===hash(d));continue}
    if(d.source==='cloud'){
     const q=one('select body from queue where id=?',d.id);
     ok(q&&signature(JSON.parse(q.body))===signature(d));
     run('delete from queue where id=?',d.id)
    }
    apply(d)
   }
   ok(n===seq());put('last',clock());put('ack',n);
   return {pair,confirmed:n,tip:tip(n),proposals:batch('select body from queue order by rowid limit 32')}
  });
  online=true;if(!prev.online||p.events.length)notify();return response
 }
 function receive(p,r){
  ok(!cloud&&p.pair===pair&&r.pair===pair&&p.base===ack()&&r.confirmed===p.base+p.events.length&&r.tip===tip(r.confirmed));
  ok(Array.isArray(r.proposals)&&r.proposals.length<=32);
  const prev=status();
  tx(()=>{
   for(const a of r.proposals){
    ok(a.source==='cloud'&&Object.keys(a).sort().join(',')==='at,base,chart,id,pair,patch,role,source,user');
    decide(a)
   }
   put('last',clock());put('blocked','');put('ack',r.confirmed)
  });
  online=true;if(!prev.online||prev.pending||r.proposals.length)notify();
  if(seq()>ack())wake()
 }
 function failed(code){
  const before=online;online=false;
  if([400,401,403,409].includes(code))put('blocked','1');
  if(before||code)notify()
 }
 return {read,role,submit,mark,packet,exchange,receive,failed,status,
  on(fn){listeners.add(fn);return ()=>listeners.delete(fn)},wake(fn){wake=fn},
  async login(user,password){
   const row=one('select salt,digest from users where name=? and active=1',user);
   const candidate=await derive(password,row?.salt||'empty');
   const valid=!!row&&timingSafeEqual(row.digest,candidate)&&!!role(user);
   if(row)audit(user,valid?'login':'rejected');return valid
  },
  disable(actor,user){
   ok(role(actor)==='admin'&&actor!==user&&role(user),403);
   tx(()=>{run('update users set active=0 where name=?',user);audit(actor,'disabled',user)});notify()
  },
  audit,backup:path=>backup(db,path),close(){db.close()}
 }
}
import {scrypt} from 'node:crypto';
function derive(pass,salt){return new Promise((resolve,reject)=>scrypt(pass,salt,32,(e,d)=>e?reject(e):resolve(d)))}
export function createPair(name,users){
 const people={},passwords={};
 for(const [user,role] of Object.entries(users)){
  const salt=randomBytes(18).toString('hex'),pass=randomBytes(18).toString('base64url');
  people[user]={role,salt,digest:scryptSync(pass,salt,32).toString('hex')};passwords[user]=pass
 }
 const opts={name,people,pair:randomUUID(),secret:randomBytes(32).toString('hex')};
 return {local:{...opts,side:'local'},cloud:{...opts,side:'cloud'},passwords}
}
