const {chromium}=require('playwright'),assert=require('node:assert/strict'),fixture=require('./fixture-v338.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 const {page:p,errors}=await fixture(b,'index.html','medico',2,2,390);
 p.setDefaultTimeout(4500);
 const result=await p.evaluate(async()=>{
   selectedPatientId='p1';medTab='evolucion';evoRender();
   document.querySelector('#btnNuevaEvo').click();
   const q=s=>document.querySelector(s),below=sel=>!!(q('#btnAttSCALES').compareDocumentPosition(q(sel))&Node.DOCUMENT_POSITION_FOLLOWING);
   const check=[!q('#previous346').open,below('#btnSaveEvo'),below('#btnSaveEvoFree'),q('.saveFree346').hidden];
   q('#btnEvoModeLibre').click();check.push(q('.save346').hidden,!q('.saveFree346').hidden);
   q('#previous346 summary').click();check.push(q('#previous346').open);q('#previous346 summary').click();
   check.push(!q('#previous346').open);
   session.role='enfermero';const panel=document.createElement('div');document.body.append(panel);alerts346(panel);
   const choices=panel.querySelectorAll('input');choices[2].click();check.push(quiet346());choices[2].click();check.push(!quiet346());
   session.role='superadmin';localStorage.setItem(LS.globalAuthToken,'a'.repeat(64));
   const calls=[];window.setupCall341=async(action,params)=>{calls.push(params.task);return {ok:true,result:{username:'prueba/ensayo',doc:'8',sent:true}}};
   for(const name of ['client342','pro342']){
     await window[name](()=>{});
     const f=q(name==='client342'?'form#hc289Signup':'[data-professional-signup]');
     f.querySelector('.tools346 input').click();f.querySelector('.tools346 div input').value='ensayo';f.elements.password.value='1';
     if(f.elements.role)f.elements.role.value='medico';
     if(!f.checkValidity())throw Error([...f.querySelectorAll(':invalid')].map(x=>x.outerHTML.slice(0,100)).join(' '));
     f.requestSubmit();await new Promise(r=>setTimeout(r,30));check.push(f.textContent.includes('prueba/ensayo'));
     f.closest('#hc289Dialog')?.remove();
   }
   session.role='medico';report346(panel);panel.querySelector('textarea').value='Error sintético';panel.querySelector('form').requestSubmit();
   await new Promise(r=>setTimeout(r,40));check.push(panel.textContent.includes('recibido'));
   return {check,calls}
 });
 assert(result.check.every(Boolean),JSON.stringify(result));assert.deepEqual(result.calls,['create','create','send']);
 await p.evaluate(()=>{session.role='administrativo';for(const x of document.body.children)if(!x.matches('#appAdmin,script,style'))x.style.setProperty('display','none','important');
 document.querySelector('#appAdmin').style.setProperty('display','block','important')});
 const nav=p.locator('#appAdmin .adminModuleTabs'),bounds=await nav.boundingBox();assert(bounds);
 const pos=await nav.evaluate(n=>[n.clientWidth,n.scrollWidth]);assert(pos[0]<pos[1],JSON.stringify(pos));
 const c=await p.context().newCDPSession(p),y=bounds.y+15;
 for(let x=310;x>=40;x-=15)await c.send('Input.dispatchTouchEvent',{type:x===310?'touchStart':'touchMove',touchPoints:[{x,y}]});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(320);
 assert(await nav.evaluate(n=>n.scrollLeft>60));assert.deepEqual(errors,[]);console.log('PASS v346 adjuntos, plegado, avisos, altas, reporte y gesto horizontal',pos);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
