  const CURRENT_VERSION = 337;
  let next337=0,checking337;
  function hcV246CheckForUpdate(){
    if(checking337)return checking337;
    if(document.hidden||!navigator.onLine||Date.now()<next337||!/^https?:$/.test(location.protocol))return;
    next337=Date.now()+900000;
    checking337=fetch('./version.json',{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(4000)})
    .then(async r=>{
      if(!r.ok||Number(r.headers.get('content-length'))>512)return;
      const {version}=await r.json();
      if(!Number.isInteger(version)||version<=CURRENT_VERSION||document.getElementById('upgrade337'))return;
      const el=document.createElement('div');el.id='upgrade337';el.role='status';
      el.textContent='Hay una nueva versión. Confirmá los guardados y cerrá sesión antes de actualizar.';
      document.body.append(el);
    }).catch(()=>{next337=Date.now()+120000+Math.floor(Math.random()*30000)}).finally(()=>checking337=null);
    return checking337
  }
  window.hcV246CheckForUpdate=hcV246CheckForUpdate;
  setTimeout(hcV246CheckForUpdate,5000);
  document.addEventListener('visibilitychange',hcV246CheckForUpdate);

