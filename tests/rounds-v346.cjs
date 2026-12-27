const {chromium}=require('playwright'),assert=require('node:assert/strict'),fixture=require('./fixture-v338.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 for(const role of ['medico','enfermero','bioquimico','microbiologo','imagenologo','farmaceutico','nutricionista','hemoterapia','kinesiologo','observador']){
  const {page:p,errors}=await fixture(b,'index.html',role,12,50,390);
  if(role==='medico'){
   const html=require('fs').readFileSync('index.html','utf8');
   const formulas=await p.evaluate(src=>{
     const {hcProtocolRateMlHour,hcProtocolDoseFromMlHour}=Function(src+';return {hcProtocolRateMlHour,hcProtocolDoseFromMlHour}')();
     const bad=[];let n=0;
     for(const w of [42,58,70,85,110,132])for(const h of [151,160,174,180,200]){
       if(Math.abs(Number(calcBMI(w,h))-w*1e4/(h*h))>.05001)bad.push([w,h]);n++
     }
     for(const po2 of [42,61,80,97,110])for(const fio2 of [21,40,50,80,100]){
       if(Math.abs(Number(armCalcPAFIFromData({fio2},{po2}))-100*po2/fio2)>.5001)bad.push({po2,fio2});n++
     }
     if(typeof hcProtocolRateMlHour==='function')for(const w of [50,73,91])for(const d of [.05,.1,.2])for(const v of [100,250]){
       const expected=d*w*60*v/8000,h=hcProtocolRateMlHour(d,'mcg/kg/min',w,v,8,'mg');
       if(Math.abs(h-expected)>1e-7||Math.abs(hcProtocolDoseFromMlHour(h,'mcg/kg/min',w,v,8,'mg')-d)>1e-7)bad.push({w,d,v,h});n++
     }
     return {n,bad,invalid:[calcBMI('60a',170),calcBMI(70,'1,70'),calcBMI(70,0),calcPAFI(90,0),calcPAFI(-1,60)]}
   },html.slice(html.indexOf('function hcProtocolUnitParts('),html.indexOf('function hcProtocolRateBounds(')));
   assert(formulas.invalid.every(x=>x===''));console.log('Fórmulas',JSON.stringify(formulas));assert.deepEqual(formulas.bad,[]);
  }
  const result=[];
  for(const width of [390,1280]){
   await p.setViewportSize({width,height:860});
   const ids=await p.evaluate(()=>Array.from(document.querySelectorAll('.medModuleTabs [data-medtab]')).filter(b=>b.offsetWidth&&!b.disabled).map(b=>b.dataset.medtab));
   const issues=[],times=[];
   for(const id of ids){
     const x=await p.evaluate(async id=>{
       const button=document.querySelector('[data-medtab="'+id+'"]');const before=performance.now();button.click();
       await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
       return [Math.round(performance.now()-before),document.documentElement.scrollWidth-innerWidth,medTab];
     },id);
     times.push(x[0]);if(x[1]>2||x[2]!==id)issues.push([id,...x]);
   }
   const tone=await p.evaluate(()=>Array.from(document.querySelectorAll('.q338')).slice(0,3).map(x=>getComputedStyle(x).backgroundColor));
   times.sort((a,b)=>a-b);result.push([width,ids.length,times[Math.ceil(times.length*.95)-1],issues,tone]);
  }
  console.log(role,JSON.stringify(result),JSON.stringify(errors.slice(0,3)));await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
