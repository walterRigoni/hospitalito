const fs=require('fs'),{chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
try{
const {page,errors}=await require('./fixture-v338.cjs')(b,process.argv[2]||'index.html',process.env.ROLE||'medico',+process.env.N||40,+process.env.SIZE||4000);
const cdp=await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.CPU||1});
if(process.env.PROFILE){await cdp.send('Profiler.enable');await cdp.send('Profiler.start')}
const metrics=[];
for(const tab of (process.env.TABS||'laboratorio,micro,imagenes,sv,prescripciones,evolucion,laboratorio,micro,imagenes,sv').split(',')){
const result=await page.evaluate(async tab=>{
 const el=document.querySelector('[data-medtab="'+tab+'"]');
 await new Promise(requestAnimationFrame);window.perf={};window.trace338={};window.traceOn=true;
 const start=performance.now();el.click();const sync=Math.round(performance.now()-start);
 await new Promise(requestAnimationFrame);const frame=Math.round(performance.now()-start);window.traceOn=false;
 return {tab,active:medTab,sync,frame,counts:Object.fromEntries(Object.entries(perf).map(([k,[n,t]])=>[k,n+'/'+Math.round(t)])),trace:Object.entries(trace338).sort((a,b)=>b[1]-a[1]).slice(0,6)}
},tab);console.log(JSON.stringify(result));metrics.push(result.frame);
await page.waitForTimeout(130)
}
console.log('frames',metrics.sort((a,b)=>a-b));
if(process.env.PROFILE){const {profile}=await cdp.send('Profiler.stop');fs.writeFileSync('/tmp/'+process.env.PROFILE+'.json',JSON.stringify(profile))}
if(errors.length)throw Error(errors.join());
}finally{await b.close()}
})()
