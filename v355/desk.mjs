import {createServer} from 'node:http';
import {createServer as secureServer} from 'node:https';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
const page=readFileSync(new URL('desk.html',import.meta.url));
const script=readFileSync(new URL('desk.js',import.meta.url));
export async function startDesk(book,site,env=process.env){
 const sessions=new Map(),tries=new Map();
 const host=env.HC355_BIND||'127.0.0.1',port=Number(env.HC355_PORT||7355);
 const tls=!!env.HC355_ORIGIN;
 if(!tls&&host!=='127.0.0.1')throw Error('Para usar la red interna configurá HTTPS.');
 const address=tls?new URL(env.HC355_ORIGIN):null;
 if(address&&(address.protocol!=='https:'||address.href!==address.origin+'/'||!port))throw Error('Configurá el origen HTTPS del ensayo.');
 let url;
 const live=k=>{
  const member=sessions.get(k);
  if(!member||Date.now()>=member.until){sessions.delete(k);return null}
  return member
 };
 async function serve(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; style-src 'unsafe-inline'; form-action 'self'; object-src 'none'");
  const json=(code,data={})=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(data))};
  if(!url||req.headers.host!==new URL(url).host)return json(403);
  const id=req.headers.cookie?.match(/(?:^|; *)pilot355=([0-9a-f]{64})(?:;|$)/)?.[1];
  const login=live(id)?.user;
  if(req.method==='GET'){
   if(req.url==='/'||req.url==='/desk.js'){
    const html=req.url==='/';
    res.writeHead(200,{'content-type':html?'text/html; charset=utf-8':'text/javascript; charset=utf-8'});
    return res.end(html?page:script)
   }
   if(req.url==='/events'&&login){
    res.writeHead(200,{'content-type':'text/event-stream','X-Accel-Buffering':'no'});
    const notify=()=>{if(!live(id)){res.end();return}res.write('data: update\n\n')};
    const off=book.listen(notify);notify();
    let state=book.summary();
    const keep=setInterval(()=>{
     if(!live(id))return res.end();
     const next=book.summary();
     if(next.online!==state.online||next.writable!==state.writable)notify();
     else res.write(': ping\n\n');
     state=next
    },25000);
    res.once('close',()=>{off();clearInterval(keep)});return
   }
   return json(404)
  }
  if(req.method!=='POST'||req.headers.origin!==url||req.headers['content-type']!=='application/json')return json(403);
  let raw='';
  for await(const chunk of req){raw+=chunk;if(raw.length>1024)return json(413)}
  let b;try{b=JSON.parse(raw)}catch{return json(400)}
  if(!b||Array.isArray(b))return json(400);
  const cookie=(value,ttl)=>res.setHeader('Set-Cookie','pilot355='+value+'; HttpOnly; Path=/; SameSite=Strict; Max-Age='+ttl+(tls?'; Secure':''));
  if(req.url==='/login'){
   const ip=req.socket.remoteAddress,t=Date.now();
   for(const [k,v] of tries)if(v.until<t)tries.delete(k);
   const attempts=tries.get(ip)||{count:0,until:t+60000};
   if(attempts.count>=8)return json(429);
   attempts.count++;tries.set(ip,attempts);
   if(typeof b.user!=='string'||typeof b.pass!=='string'||!book.login(b.user,b.pass))return json(401);
   tries.delete(ip);sessions.delete(id);
   for(const key of sessions.keys())live(key);
   const next=randomBytes(32).toString('hex');sessions.set(next,{user:b.user,until:t+1800000});
   cookie(next,1800);return json(200,{user:b.user,site})
  }
  if(!login)return json(401);
  if(req.url==='/exit'){sessions.delete(id);cookie('',0);return json(200)}
  if(req.url==='/read'){
   if(!['demo-1','demo-2'].includes(b.chart))return json(400);
   return json(200,{user:login,site,...book.list(b.chart,Number.isSafeInteger(b.after)?b.after:0)})
  }
  if(req.url==='/save'){
   if(Object.keys(b).some(k=>!['chart','entry','base','id'].includes(k)))return json(400);
   try{return json(200,{saved:book.add(login,b)})}catch{return json(409)}
  }
  return json(404)
 }
 const handle=(req,res)=>serve(req,res).catch(()=>{if(!res.headersSent)res.writeHead(500);res.end()});
 const server=tls?secureServer({key:readFileSync(env.HC355_TLS_KEY),cert:readFileSync(env.HC355_TLS_CERT)},handle):createServer(handle);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,host,resolve)});
 url=address?.origin||'http://127.0.0.1:'+server.address().port;
 return {server,url}
}
