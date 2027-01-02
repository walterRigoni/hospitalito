import {createServer} from 'node:http';
import {createServer as https} from 'node:https';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const file=n=>readFileSync(new URL(n,import.meta.url),'utf8');
const shell=file('desk.html'),script=file('board.js')+'\n'+file('desk.js');
// En el marco sin almacenamiento, borradores y catálogo solo duran hasta cerrar la vista.
const app=gzipSync(file('../index.html')
 .replace(/async function putCopy\(value\).*?\nasync function getCopy\(id\).*?\n/,'const temporaryCopies=new Map();async function putCopy(value){temporaryCopies.set(value.id,structuredClone(value))}async function getCopy(id){return structuredClone(temporaryCopies.get(id))}\n')
 .replaceAll('Borrador protegido en este equipo · se conserva si se interrumpe la sesión.','Borrador temporal del ensayo. Se pierde al salir.')
 .replace('<head>',()=>'<head><script>'+file('memory.js')+'</script>').replace('</body>\n</html>',()=>'<script>'+file('forms.js')+'</script></body></html>'));
const etag='"'+createHash('sha256').update(app).digest('hex')+'"';
const check=(x,status=403)=>{if(!x)throw Object.assign(Error('Solicitud inválida'),{status})};
export function relay(db,config,address,send=fetch){
 const u=new URL(address);
 check(u.origin===address&&(u.protocol==='https:'||u.hostname==='127.0.0.1'&&u.protocol==='http:'));
 check(config.side==='local');
 let paused=false,flight,timer,run=false,again=false,delay=1500,idle;
 async function sendOne(){
  if(paused)throw Error('Corte simulado');
  const p=db.packet();
  try{
   const res=await send(address+'/bridge',{method:'POST',headers:{authorization:'Bearer '+config.secret,'content-type':'application/json'},
    body:JSON.stringify(p),redirect:'error',signal:AbortSignal.timeout(6000)});
   check(res.ok,res.status);
   const data=await res.json();
   if(paused)throw Error('Corte simulado');
   db.receive(p,data)
  }catch(e){db.failed(e.status);throw e}
 }
 function once(){return flight??=sendOne().finally(()=>flight=null)}
 function schedule(ms){clearTimeout(timer);if(run&&!paused)timer=setTimeout(tick,ms)}
 async function tick(){
  again=false;
  try{
   await once();delay=1500;
   if(!again&&run&&!paused){
    idle=new AbortController();
    try{
     const r=await send(address+'/wait',{method:'POST',headers:{authorization:'Bearer '+config.secret,'content-type':'application/json'},
      body:JSON.stringify({pair:config.pair}),redirect:'error',signal:AbortSignal.any([idle.signal,AbortSignal.timeout(36000)])});
     check(r.ok,r.status);await r.text()
    }catch(e){if(!idle.signal.aborted){db.failed(e.status);throw e}}finally{idle=null}
   }
   schedule(120)
  }
  catch{schedule(delay+Math.random()*500);delay=Math.min(delay*2,60000)}
 }
 db.wake(()=>{idle?.abort();if(flight)again=true;else schedule(120)});
 return {once,start(){run=true;schedule(0)},async stop(){run=false;idle?.abort();clearTimeout(timer);await flight?.catch(()=>{})},
  pause(v){paused=v;idle?.abort();clearTimeout(timer);if(paused)db.failed(0);else if(run)schedule(0)},isPaused:()=>paused}
}
export async function serve(db,config,bridge,port=0,net={}){
 const sessions=new Map(),limits=new Map(),key='session'+config.side+config.pair.replaceAll('-','');
 const host=net.bind||'127.0.0.1',tls=!!net.origin;
 check(tls||host==='127.0.0.1');
 if(tls)check(new URL(net.origin).origin===net.origin&&net.origin.startsWith('https://'));
 let url;
 function live(id){
  const s=sessions.get(id);
  if(!s||s.until<=Date.now()||!db.role(s.user)){sessions.delete(id);return null}
  return s.user
 }
 async function handler(req,res){
  const form=req.url==='/forms';
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy',form?
   "sandbox allow-scripts allow-modals; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'":
   "default-src 'self'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; base-uri 'none'; style-src 'unsafe-inline'");
  const json=(body,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(body))};
  check(url&&req.headers.host===new URL(url).host);
  const id=req.headers.cookie?.split(/; */).find(x=>x.startsWith(key+'='))?.split('=')[1];
  const user=live(id);
  if(req.method==='GET'){
   if(req.url==='/'||req.url==='/desk.js'||form){
    if(form){
     check(user&&db.role(user)!=='admin');
     // No patient records, credentials or inline session data in this static shell.
     res.setHeader('Cache-Control','private,no-cache');res.setHeader('ETag',etag);
     if(req.headers['if-none-match']===etag){res.writeHead(304);res.end();return}
     res.setHeader('Content-Encoding','gzip')
    }
    res.writeHead(200,{'content-type':req.url==='/desk.js'?'text/javascript; charset=utf-8':'text/html; charset=utf-8'});
    res.end(form?app:req.url==='/'?shell:script);return
   }
   check(req.url==='/events',404);check(user,401);
   res.writeHead(200,{'content-type':'text/event-stream','X-Accel-Buffering':'no'});
   const notify=()=>{if(!live(id)){res.end('event: stop\ndata: exit\n\n');return}res.write('data: change\n\n')};
   const off=db.on(notify);notify();
   let previous='';
   const timer=setInterval(()=>{
    if(!live(id)){notify();return}
    const st=db.status(),key=String([st.writable,st.online]);
    if(previous!==key){previous=key;notify()}
    else res.write('event: pulse\ndata: '+JSON.stringify([st.last,st.online,st.writable])+'\n\n')
   },10000);
   res.once('close',()=>{off();clearInterval(timer)});return
  }
  check(req.method==='POST'&&req.headers['content-type']==='application/json');
  const sync=req.url==='/bridge'||req.url==='/wait';
  if(sync){
   const a=Buffer.from('Bearer '+config.secret),b=Buffer.from(req.headers.authorization||'');
   check(config.side==='cloud'&&!req.headers.origin&&a.length===b.length&&timingSafeEqual(a,b))
  }else check(req.headers.origin===url);
  let raw='';req.setEncoding('utf8');
  for await(const c of req){raw+=c;check(raw.length<=(sync?1300000:req.url==='/save'?530000:6000),413)}
  let data;try{data=JSON.parse(raw)}catch{return json({},400)}
  check(data&&typeof data==='object'&&!Array.isArray(data),400);
  if(req.url==='/wait'){
   check(data.pair===config.pair);
   if(db.status().pending)return json({});
   const finish=()=>{off();clearTimeout(timer);if(!res.destroyed&&!res.writableEnded)json({})};
   const off=db.on(finish),timer=setTimeout(finish,30000);
   res.once('close',finish);return
  }
  if(sync)return json(db.exchange(data));
  const cookie=(v,ttl)=>res.setHeader('Set-Cookie',key+'='+v+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+ttl+(tls?'; Secure':''));
  if(req.url==='/login'){
   const ip=req.socket.remoteAddress,t=Date.now();
   for(const [k,v] of limits)if(v.until<=t)limits.delete(k);
   const limit=limits.get(ip)||{tries:0,until:t+60000};limits.set(ip,limit);check(++limit.tries<=8,429);
   check(typeof data.user==='string'&&typeof data.pass==='string'&&await db.login(data.user,data.pass),401);
   limits.delete(ip);sessions.delete(id);for(const k of sessions.keys())live(k);
   const next=randomBytes(32).toString('hex');
   sessions.set(next,{user:data.user,until:t+1800000});cookie(next,1800);return json({})
  }
  check(user&&live(id)===user,401);
  if(req.url==='/exit'){check(req.headers['x-operator']===user);cookie('',0);sessions.delete(id);db.audit(user,'exit');return json({})}
  if(req.url==='/read'){
   check(!req.headers['x-operator']||req.headers['x-operator']===user,401);
   if(db.role(user)==='admin')return json({...db.staff(user),paused:bridge?.isPaused()});
   const roster=db.roster(user);
   const chart=data.chart||(!data.manual&&roster[0]?.chart);
   if(!roster.some(x=>x.chart===chart))return json({user,role:db.role(user),roster,missing:true,state:db.status()});
   return json({...db.read(user,chart,data.chart===chart?data.known:-1),roster})
  }
  check(req.headers['x-operator']===user);
  if(req.url==='/manage')return json(db.manage(user,data));
  if(req.url==='/attachment')return json(db.attachment(user,data.chart,data.id));
  if(req.url==='/save')return json(db.submit(user,data));
  if(req.url==='/review'){db.mark(user,data.id);return json({})}

  if(req.url==='/pause'){
   check(db.role(user)==='admin'&&bridge&&typeof data.value==='boolean');bridge.pause(data.value);
   db.audit(user,data.value?'pause':'resume');return json({})
  }
  return json({},404)
 }
 const h=(req,res)=>handler(req,res).catch(e=>{if(!res.headersSent)res.writeHead(e.status||500);res.end('{}')});
 const server=tls?https({key:readFileSync(net.key),cert:readFileSync(net.cert)},h):createServer(h);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,host,resolve)});
 url=net.origin||'http://127.0.0.1:'+server.address().port;
 return {url,close(){server.closeAllConnections();server.close()}}
}
