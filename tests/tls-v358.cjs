const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),net=require('node:net');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const port=()=>new Promise(res=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>res(p))})});
(async()=>{
 const {createPair}=await import('../v358/ledger.mjs');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'stage-hc358-'));
 const file=n=>path.join(root,n),children=[];
 const pair=createPair('Sede ficticia',{admin:'admin',prof:'medico'});
 const nodes={};
 async function start(side){
  const url=nodes[side]||'https://127.0.0.1:'+await port();nodes[side]=url;
  const env={...process.env,HC358_DIR:root,HC358_REMOTE:nodes.cloud,HC358_ORIGIN:url,HC358_BIND:'127.0.0.1',HC358_TLS_KEY:file('server.key'),HC358_TLS_CERT:file('server.pem'),NODE_EXTRA_CA_CERTS:file('server.pem')};
  env['HC358_'+side.toUpperCase()+'_PORT']=new URL(url).port;
  const proc=cp.spawn(process.execPath,[path.join(__dirname,'../v358/ensayo.mjs'),side],{env,stdio:['ignore','pipe','pipe']});
  children.push(proc);
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('startup timeout')),12000);
   proc.stdout.on('data',b=>{if(String(b).includes(url)){clearTimeout(timer);resolve()}});
   proc.once('exit',()=>{clearTimeout(timer);reject(Error('server exited'))})
  });
  return proc
 }
 try{
  for(const side of ['cloud','local'])fs.writeFileSync(file(side+'.json'),JSON.stringify(pair[side]));
  cp.execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=ensayo','-addext','subjectAltName=IP:127.0.0.1','-keyout',file('server.key'),'-out',file('server.pem')],{stdio:'ignore'});
  const tls=require('node:tls');tls.setDefaultCACertificates([fs.readFileSync(file('server.pem'),'utf8')]);
  const cloud=await start('cloud');await start('local');
  const login=async(side,user)=>{
   let cookie='';
   const api=async(route,data={})=>{
    const resp=await fetch(nodes[side]+'/'+route,{method:'POST',headers:{origin:nodes[side],cookie,'x-operator':user,'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(6000)});
    assert.equal(resp.status,200,route+' '+resp.status);
    if(route==='login'){const raw=resp.headers.get('set-cookie');assert(raw.includes('HttpOnly')&&raw.includes('Secure'));cookie=raw.split(';')[0]}
    return resp.json()
   };
   await api('login',{user,pass:pair.passwords[user]});return api
  };
  const wait=async test=>{for(let i=0;i<150;i++){if(await test())return;await delay(100)}throw Error('timeout '+test)};
  const a=await login('local','admin'),local=await login('local','prof');
  await wait(async()=> (await a('read')).state.online);
  const chart=crypto.randomUUID();
  await a('manage',{chart,id:chart,base:0,patch:{op:'admit',bed:'UTI-1',team:['prof']}});
  const online=await login('cloud','prof');
  await wait(async()=> (await online('read',{chart})).rev===1);
  const op=(base,x)=>({id:crypto.randomUUID(),chart,base,patch:{ingreso:{ensayo:x}}});
  assert.equal((await online('save',op(1,1))).result,'pending');
  await wait(async()=> (await local('read',{chart})).body.ingreso?.ensayo===1);
  const exit=new Promise(res=>cloud.once('exit',res));cloud.kill('SIGKILL');await exit;
  const change=op(2,2);
  assert.equal((await local('save',change)).result,'ok');
  await wait(async()=>!(await a('read')).state.online);
  await start('cloud');const back=await login('cloud','prof');
  await wait(async()=> (await back('read',{chart})).body?.ingreso?.ensayo===2);
  await wait(async()=> (await a('read')).state.pending===0);
  assert.equal((await local('save',change)).rev,3);
  console.log('PASS distinct HTTPS processes on loopback, remote proposal, forced cloud stop, local write, restart, zero pending')
 }finally{
  await Promise.all(children.filter(p=>p.exitCode===null&&!p.signalCode).map(p=>new Promise(res=>{p.once('exit',res);p.kill('SIGKILL')})));
  fs.rmSync(root,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=1})
