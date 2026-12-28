// All requests intercepted by the v338 fixture. Run from repository root.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fixture=require('./fixture-v338.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 let n=0,views=0;
 try{
 for(const [width,height,touch] of [[1520,880,false],[1920,1080,false],[1366,768,false],[1024,768,false],[820,1050,true],[390,844,true],[320,720,true]]){
  const {page:p,errors}=await fixture(b,'index.html','medico',10,0,width,touch);
  await p.setViewportSize({width,height});
  await p.evaluate(()=>{
    const patients=getPatients();
    patients[1].lastName='Fernández del Valle'; patients[1].firstNames='María de los Ángeles';
    patients[2].lastName='ApellidoExtensoSinEspaciosParaEnsayo';patients[2].firstNames='Dos';
    saveJSON(LS.patients,patients);
    const cl=getClinical();
    cl.p1.labResults=[{id:'prueba',reportedAt:isoNowLocalFull(),reportedByName:'Profesional de laboratorio',freeNote:'Muestra de ensayo',resultRows:['Glucemia','Urea','Creatinina','Potasio','Sodio'].map((label,i)=>({label,value:['86','35','1,2','4,1','140'][i],unit:i<3?'mg/dL':'mmol/L'}))}];
    saveJSON(LS.clinical,cl);
    medTab='laboratorio';renderMed()
  });
  for(const mode of ['light','dark'])for(const large of [false,true]){
   await p.evaluate(({mode,large})=>{
    localStorage.setItem('hc289.visual.medico',JSON.stringify({mode,color:'blue'}));window.hc289ApplyVisual();
    document.body.classList.toggle('hcUiLargeText',large);
    document.querySelectorAll('#medCenso [data-bed-id]').forEach((e,i)=>{if(i<2)e.classList.add('doctorPatientUnreadItem')});
   },{mode,large});
   await p.waitForTimeout(120);
   if(touch)await p.evaluate(()=>document.querySelector('[aria-label="Abrir censo de pacientes"]')?.click());
   await p.waitForTimeout(touch?320:20);
   const result=await p.evaluate(()=>{
    const box=e=>e.getBoundingClientRect(),font=e=>parseFloat(getComputedStyle(e).fontSize);
    const rows=[...document.querySelectorAll('#medCenso [data-bed-id]')],bad=[];
    rows.forEach((row,i)=>{
      const item=box(row),bed=box(row.querySelector('.hcCensusBed')),name=box(row.querySelector('.hcCensusPatient'));
      if(!item.width||item.x< -1||item.right>innerWidth+1||bed.right>name.left||bed.top<item.top-1||bed.bottom>item.bottom+1||name.top<item.top-1||name.bottom>item.bottom+1||name.right>item.right||i&&item.top<box(rows[i-1]).bottom||row.scrollWidth>row.clientWidth+1)bad.push(i)
    });
    return {bad,count:rows.length,last:box(rows.at(-1)).bottom,limit:box(document.querySelector('#medCenso')).bottom,req:font(document.querySelector('#labReqChips span')),res:font(document.querySelector('.labResultValue'))}
   });
   const id=[width,mode,large,JSON.stringify(result)].join(' ');
   assert.equal(result.count,10,id);assert.deepEqual(result.bad,[],id);assert(Math.abs(result.req-result.res)<1,id);
   assert(result.res>=(large?14:13),id);
   if(!touch&&width>=1366)assert(result.last<=result.limit+1,id);
   if(touch)await p.evaluate(()=>document.querySelector('[aria-label="Cerrar censo de pacientes"]')?.click());
   if(process.env.HC348_PREVIEW&&large&&mode==='light'&&[1520,390].includes(width)){
    await p.waitForTimeout(350);await p.screenshot({path:process.env.HC348_PREVIEW+'/Hospitalito_v348_'+width+'.png'})
   }
   n++;
  }
  for(const tab of await p.evaluate(()=>[...document.querySelectorAll('.medModuleTabs [data-medtab]')].filter(e=>e.offsetWidth&&!e.disabled).map(e=>e.dataset.medtab))){
   const result=await p.evaluate(async tab=>{
    medTab=tab;renderMed();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    document.body.classList.add('hcUiLargeText');
    const m=document.querySelector('#medPanel');
    return [medTab,m.scrollWidth-m.clientWidth,document.documentElement.scrollWidth-innerWidth,[...m.querySelectorAll('.medModuleTabs .tab,.imgStudyChoice,.labResultRow')].filter(e=>e.offsetWidth&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+3)).length];
   },tab);
   assert(result[0]===tab&&result[1]<=3&&result[2]<=2&&result[3]===0,JSON.stringify([width,tab,result]));views++
  }
  assert.deepEqual(errors,[]);console.log('PASS',width,n,views);await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
