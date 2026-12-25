const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fixture=require('./fixture-v338.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
 const {page:p,errors}=await fixture(browser,'index.html','medico',2,1);
 const rows=await p.evaluate(()=>{
   const out=[];
   for(const [tab,check,priority,value,when,save,key] of [
     ['laboratorio','[data-lab-item]','#labReqPriority','manana','#labReqDateTime','#btnSaveLabReq','labRequests'],
     ['micro','[data-micro-req]','#microPriority','programado','#microAt','#btnSaveMicroReq','microRequests'],
     ['imagenes','[data-img-study]','#imgReqTiming','morning','#imgReqScheduledAt','#btnSaveImgReq','imageRequests']]){
     medTab=tab;renderMed();document.querySelector(check).click();
     const sel=document.querySelector(priority);sel.value=value;sel.dispatchEvent(new Event('change',{bubbles:true}));
     const field=document.querySelector(when);
     if(!field.offsetWidth)throw Error('No se ve la hora en '+tab);
     field.value='';document.querySelector(save).click();
     if(getClinical().p1[key].length!==1)throw Error('Se admitió una orden sin hora en '+tab);
     field.value='2099-07-24T09:45';field.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector(save).click();
     out.push(getClinical().p1[key].at(-1).scheduledAt)
   }
   return out
 });
 assert.deepEqual(errors,[]);assert.deepEqual(rows,Array(3).fill('2099-07-24T09:45'));
 console.log('PASS · Se solicita y conserva la hora en los tres servicios');
 }finally{await browser.close()}
})()
