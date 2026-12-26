block('<button class="btn small" id="hc299ShiftLogin"', '<button class="btn small" id="hc229ShiftClose"', '')
block('if(ev.target.closest?.("#hc299ShiftLogin"))', 'if(ev.target.closest?.("#hc229ShiftClose"))','')
sub(',#hc299ShiftLogin','',2)
sub('#hc299ShiftLogin{margin-right:6px}','')
sub('if(!current||!token||!institutionId)return true;', 'if(!current||current.role==="superadmin"||!token||!institutionId)return true;')
sub('async function admin341(password){',"""const seedKey344='hc344.currentSetup';
async function admin341(password,restore=null){""")
sub("if(!password){hcLoginMessage('Completá la contraseña de ADMIN.');return}", "if(!password&&!restore){hcLoginMessage('Completá la contraseña de ADMIN.');return}")
block(' let visit;\n try{({visit}=await setupCall341', ' finally{entering341=false;',""" let visit,ticket;
 const storedDevice=localStorage.getItem('hc.setup341.device');
 function rememberSeed(){
   if(ticket)localStorage.setItem(seedKey344,JSON.stringify({visit,ticket,at:Date.now()}))
 }
 try{
  if(restore){
   ({visit,ticket}=restore);
   if(!restore.unlocked)await setupCall341('resume',{visit,ticket,device:storedDevice});
   if(loadJSON(seedKey344,null)?.ticket!==ticket||localStorage.getItem('hc.setup341.device')!==storedDevice)return
  }else{
   ({visit,ticket}=await setupCall341('enter',{password,device:storedDevice}));
  }
  if(!visit||session||window.hc289ClientSession)return;
  rememberSeed()
 }
 catch(e){
   if(restore){
     if(e.status===401&&loadJSON(seedKey344,null)?.ticket===ticket)localStorage.removeItem(seedKey344);
     throw e
   }
   hcLoginMessage(e.status===403?'Usuario o contraseña incorrectos.':e.message);return
 }
""")
sub("if(op==='unlink'){localStorage.removeItem(storeKey);device=null;inst=null}", "if(op==='unlink'){localStorage.removeItem(storeKey);localStorage.removeItem(seedKey344);ticket=null;device=null;inst=null}")
sub("if(res.device){localStorage.setItem(storeKey,res.device);device=res.device}", "if(res.device){localStorage.setItem(storeKey,res.device);device=res.device;if(res.ticket){ticket=res.ticket;rememberSeed()}}")
sub("const call=(op,params)=>setupCall341(op,{visit,device,...params});","""let resuming;
 const call=async(op,params)=>{
   if(!visit)throw Error('Sesión cerrada.');
   if(ticket&&Date.now()-last>=720000){
     if(!resuming)resuming=setupCall341('resume',{visit,ticket,device}).finally(()=>resuming=null);
     await resuming;
     if(!visit||loadJSON(seedKey344,null)?.ticket!==ticket)throw Error('Sesión cerrada.');
     last=Date.now();rememberSeed();
     if(op==='activity')return
   }
   return setupCall341(op,{visit,device,...params})
 };""")
sub("last=Date.now();call('activity',{}).catch(e=>{if(e.status===401)leave(true);else last=0})","""if(!visit)return;
   if(ticket&&loadJSON(seedKey344,null)?.ticket!==ticket)return leave(true);
   const now=Date.now();
   if(now-last<720000){last=now;rememberSeed()}
   call('activity',{}).catch(e=>{if(e.status===401)leave(true);else last=0})""")
sub("function otherDevice(e){if((e.key===storeKey", "function otherDevice(e){if(e.key===seedKey344&&ticket&&loadJSON(seedKey344,null)?.ticket!==ticket)return leave(true);if((e.key===storeKey")
sub("inst=null;setupCall341('end',{visit}).catch(()=>{});visit='';","""inst=null;if(loadJSON(seedKey344,null)?.ticket===ticket)localStorage.removeItem(seedKey344);
  setupCall341('end',{visit}).catch(()=>{});visit='';ticket=null;""")
sub("const user=a.user.username;\n localStorage.removeItem('hc.v280.locked.'+user);","""const user=a.user.username;
 localStorage.removeItem(seedKey344);
 localStorage.removeItem('hc.v280.locked.'+user);""")
sub("if(saved?.token&&saved.user?.role==='cliente')setTimeout(()=>window.hc289EnterClient(saved),50);","if(saved?.token&&saved.user?.role==='cliente'&&!window.restore344Pending)setTimeout(()=>window.hc289EnterClient(saved),50);")
sub("let session = loadJSON(LS.session, null);","""let session = loadJSON(LS.session, null);
window.restore344Pending=!!(localStorage.getItem('hc344.currentSetup')||loadJSON('hc289.client',null)?.token||localStorage.getItem(LS.globalAuthToken));
if(window.restore344Pending)document.documentElement.classList.add('checking344');""")
sub('</body>\n</html>',"""<style>html.checking344 body> :not(#recover344):not(#setupLock344){visibility:hidden!important}#recover344{background:var(--card,#142132);color:var(--text,#fff);padding:24px;border:0;border-radius:16px;max-width:min(420px,90vw)}#recover344::backdrop{background:#0d2037e8}</style>
<script>
"""+(p/'restore.js').read_text()+"\n</script>\n</body>\n</html>")

sub("expiry=setTimeout(()=>leave(true),900000)","""expiry=setTimeout(async()=>{
     if(!d.isConnected)return;\n     if(!ticket)return leave(true);
     const ok=await lockSetup344({visit,ticket,device});
     if(ok&&d.isConnected){last=Date.now();rememberSeed();touch()}
   },900000)""")
sub("if(window.seed342Account){window.seed342Account.touch();return}","if(window.seed342Account){if(!document.getElementById('setupLock344'))window.seed342Account.touch();return}")
sub("if(!d.isConnected)return;\n  clearTimeout(expiry);","if(!d.isConnected)return;\n  document.getElementById('setupLock344')?.remove();clearTimeout(expiry);")
