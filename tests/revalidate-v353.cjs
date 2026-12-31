// Local test of the installed worker and the browser's own conditional requests.
const http=require('node:http'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const worker=fs.readFileSync('service-worker.js'),hits=[];
 let etag='"one"';
 const server=http.createServer((req,res)=>{
  if(req.url==='/service-worker.js')return res.writeHead(200,{'content-type':'text/javascript'}).end(worker);
  if(req.url!=='/')return res.writeHead(200,{'content-type':'text/plain'}).end('demo');
  const status=req.headers['if-none-match']===etag?304:200;
  hits.push(status);
  res.writeHead(status,{'content-type':'text/html',etag,'cache-control':'public, max-age=0'});
  res.end(status===304?'':'<h1>'+etag+'</h1>')
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
  const context=await browser.newContext(),p=await context.newPage();
  await p.goto(url);
  await p.evaluate(async()=>{await navigator.serviceWorker.register('/service-worker.js');await navigator.serviceWorker.ready});
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  hits.length=0;
  await p.goto(url);assert.equal(await p.textContent('h1'),'"one"');
  assert.deepEqual(hits,[304]);
  etag='"two"';
  await p.goto(url);assert.equal(await p.textContent('h1'),'"two"');
  assert.deepEqual(hits,[304,200]);
  await p.waitForFunction(async()=>{const r=await caches.match(location.href);return r&&(await r.text()).includes('two')});
  await context.setOffline(true);await p.reload();
  assert.equal(await p.textContent('h1'),'"two"');
  console.log('PASS shell revalidated with 304, changed version 200, offline shell')
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
