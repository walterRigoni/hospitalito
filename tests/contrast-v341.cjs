const {chromium}=require('playwright'),fixture=require('./fixture-v338.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
 try{
 const {page:p,errors}=await fixture(b,'index.html','medico',2,1,390);
 const stats=await p.evaluate(async()=>{
 const audit={},results={};let count=0;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const cache=new Map();
 function color(value){
  if(!cache.has(value)){ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);cache.set(value,[...ctx.getImageData(0,0,1,1).data])}
  return cache.get(value)
 }
 function l(c){const a=c.map(n=>n/255).map(n=>n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4));return .2126*a[0]+.7152*a[1]+.0722*a[2]}
 for(const accent of ['blue','green','orange','violet','red','pink','gray','default'])for(const mode of ['dark','light']){
 localStorage.setItem('hc289.visual.medico',JSON.stringify({mode,color:accent}));window.hc289ApplyVisual();
 for(const tab of [...document.querySelectorAll('[data-medtab]')].filter(b=>b.getClientRects().length).map(b=>b.dataset.medtab)){
 medTab=tab;renderMed();await new Promise(r=>setTimeout(r,38));
 if(tab!==medTab)continue;
 for(const el of document.querySelectorAll('#appMed *,#medPanel *,#hc306ClinicalHeader *')){
 if(!el.matches('input:not([type=checkbox],[type=radio],[type=color]),select,textarea')&&![...el.childNodes].some(c=>c.nodeType===3&&c.nodeValue.trim()))continue;
 if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true})||!el.offsetWidth||!el.offsetHeight||el.disabled)continue;
 let root=el,bg=null,stack=[];const blend=(fg,bg)=>bg.map((c,i)=>i===3?255:(c*(255-fg[3])+fg[i]*fg[3])/255);
 while(root){const s=getComputedStyle(root);if(s.backgroundImage!=='none')break;const rgb=color(s.backgroundColor);if(rgb[3]===255){bg=stack.reverse().reduce((b,f)=>blend(f,b),rgb);break}if(rgb[3]>0)stack.push(rgb);root=root.parentElement}
 if(!bg)continue;
 const style=getComputedStyle(el),fg=color(style.webkitTextFillColor||style.color);if(!fg[3])continue;
 const a=l(bg),b=l(blend(fg,bg)),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
 count++;audit[accent+mode+' '+tab]=1+(audit[accent+mode+' '+tab]||0);
 if(ratio+0.01<(parseFloat(style.fontSize)>=24||(parseFloat(style.fontSize)>=18.7&&Number(style.fontWeight)>=700)?3:4.5)){
 const addr=x=>x.id||x.tagName+'.'+x.className;
 const k=[mode,addr(el),addr(el.parentElement),addr(root),fg.slice(0,3).join(','),bg.slice(0,3).join(',')].join(' ');
 results[k]=[tab,ratio.toFixed(2)]}
 }
 }
 }
 return {count,audit,results}
 });
 console.log(stats.count,Object.keys(stats.audit).length,stats.results,errors.slice(0,3));
 if(stats.count<100||Object.keys(stats.results).length||errors.length)process.exitCode=1;
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
