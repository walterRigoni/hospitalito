const {chromium}=require('playwright'),assert=require('node:assert/strict'),fixture=require('./fixture-v338.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  for(const file of ['Hospitalito_v339.html','index.html']){
   const {page:p,errors}=await fixture(b,file,'medico',3,1);
   const stats=await p.evaluate(()=>{
    const c=getClinical();
    const pres=c.p1.prescripciones={infusionesContinuas:[],dailySnapshots:{}};
    for(let d=1;d<=22;d++)pres.dailySnapshots['2025-10-'+String(d).padStart(2,'0')]={items:Array.from({length:650},(_,i)=>({id:'qa'+i,title:'Medición sintética',note:'Prueba '.repeat(52)}))};
    saveJSON(LS.clinical,c);
    assertFixture();
    function assertFixture(){if(Object.keys(getClinical().p1.prescripciones.dailySnapshots).length!==22)throw Error('fixture')}
    medTab='prescripciones';renderMed();renderPrescripciones();
    const times=[];
    for(let i=0;i<24;i++){const start=performance.now();renderPrescripciones();times.push(performance.now()-start)}
    times.sort((a,b)=>a-b);
    return {bytes:new Blob([JSON.stringify(c)]).size,median:times[11],p95:times[22]};
   });
   console.log(file,stats);assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b.close()}
})()
