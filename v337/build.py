from pathlib import Path
import subprocess,re,hashlib,sys
w=Path("v337")
def web(name):return (w/name).read_text()
raw=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else Path('Hospitalito_v336.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='b1a054988e012c1d63cd5450ab179a08b369df2f'
s=raw.decode()
def change(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b,1 if a=='<head>' else -1)
def span(a,b,content):
 global s
 start=s.index(a);end=s.index(b,start)
 s=s[:start]+content+s[end:]
change('Hospitalito v336 ·','Hospitalito v337 ·')
change("window.HC_DEMO_VERSION='v336';document.title='Hospitalito · Historia Clínica Digital · v336';","window.HC_DEMO_VERSION='v337';document.title='Hospitalito · Historia Clínica Digital · v337';")
span('  const CURRENT_VERSION = 336;', '  // Pedir al navegador',web('version.js'))
span('  async function signIn(url, fallback, key, credentials, onRetry) {','  const fonts=window.hc333Families;',web('login.js'))
change("if ([401,403].includes(response.status)) throw accessFailure(false);","if ([401,403].includes(response.status)) throw accessFailure(false,'No se pudo validar el acceso. Revisá tus datos.');")
span('    for(let attempt=0;attempt<2;attempt++){\n      try{return await hc235AuthFetch', '    throw last||new Error("No se pudo conectar con Supabase.',"""    const allowed=['selectInstitution','myInstitutions','platformOverview'].includes(action)?2:1;
    for(let attempt=0;attempt<allowed;attempt++){
      try{return await hc235AuthFetch(AUTH_URL,action,payload,5000)}
      catch(e){
        last=e;if(e?.noRetry||!navigator.onLine||attempt+1>=allowed)throw e;
        await new Promise(resolve=>setTimeout(resolve,300+Math.random()*400));
      }
    }
""")
change('aria-label="Configuración">\'+\n      Object.entries(sections)','aria-label="Configuración"><button type="button" class="hcSettingsNavBtn" data-activity337>Mi actividad</button>\'+\n      Object.entries(sections)')
change('<h2>Personalización</h2><p>Color,','<h2>Personalización</h2><button type="button" class="btn" data-activity337>Mi actividad · Uso y seguridad</button><p>Color,')
change('function logout(){\n  window.hc280PersistDrafts?.();','function logout(){\n  window.HC337.leave();\n  window.hc280PersistDrafts?.();')
change('async function logoutClient(){const saved=window.hc289ClientSession;','async function logoutClient(){const saved=window.hc289ClientSession;window.HC337.leave(saved?.token);')
change('function hc207Status(text,cls=""){try{','function hc207Status(text,cls=""){try{window.HC337.state(text,cls);')
change('    setTimeout(()=>hc281BulkSync(),100);\n    if(showAlert)alert(applied?',"""    if(!hasMore&&!hc281CarePending()&&!hc229ClinicalPending&&!hc207DirtyBuckets.size&&!hc207DirtyClinical.size)window.HC337.state('','',true);
    setTimeout(()=>hc281BulkSync(),100);
    if(showAlert)alert(applied?""")
change('setInterval(install,900);install();','install();')
change('setInterval(decorate,1200);','')
change('setInterval(()=>{if(!document.hidden)decorate();},5000);','')
change('Información del dispositivo que está usando esta sesión.")}', 'Información del dispositivo que está usando esta sesión.")}<button type="button" class="btn" data-activity337>Mi actividad</button>')
change('function hc207Dirty(bucket,pids=[],fieldMap=null){','function hc207Dirty(bucket,pids=[],fieldMap=null){\n  window.HC337?.state("pendiente","warn");')
change("      const check=await hcGlobalAccountRequest('selectInstitution',{token,institutionId:String(instRow.id)});", """      const selectedAt=performance.now();
      const check=await hcGlobalAccountRequest('selectInstitution',{token,institutionId:String(instRow.id)});
      window.HC337.measure('institution',selectedAt);""")
change('hc207Status("Supabase · autenticando…","warn");await hc207EnsureSession(false);',"""hc207Status("Supabase · autenticando…","warn");const beginSync=performance.now();await hc207EnsureSession(false);window.HC337.measure('sync-session',beginSync);""")
span('<details class="hc308AdminHelp"><summary>Acceso de administración local','</details>', '<button type="button" id="device336" class="btn">Administrar este equipo</button>')
change('Administrar este equipo</button></details>','Administrar este equipo</button>')
span('async function hc336VerifyDevice(', 'async function hcEnterLocalSeedAdmin(',web('admin.js'))
span('  try{await hc279PrepareDevice();}catch(e){','  const institutionId=String(', '')
change('  if(!owner)return;\n  const institutionId=String(', '  if(!owner||!localStorage.getItem(LS.seedAdminToken))return;\n  const institutionId=String(')
change('    const button = $("#btnLogin");','''    if($("#loginUser").value.trim().toLowerCase()==="admin"){hc337Admin();return}
    const button = $("#btnLogin");''')
change("  const login236=async function(username,password){", """  const login236=async function(username,password){
    if(String(username).trim().toLowerCase()==='admin'){hc337Admin();return;}""")
span('async function hc279RestoreDevice(){','</script>',"""async function hc279RestoreDevice(personalToken){
 if(!personalToken)throw Error('Volvé a ingresar desde Administrar este equipo.');
 const deviceToken=localStorage.getItem('hc.deviceBinding.v279');
 const j=await hc279DeviceRequest('restoreDevice',{deviceToken,personalToken});
 if(j.institution?.id!==localStorage.getItem(LS.seedAdminInstitutionId))throw Error('Cambió la institución.');
 localStorage.setItem(LS.seedAdminToken,j.seedAdminToken);localStorage.setItem(LS.globalAuthToken,j.seedAdminToken);
 localStorage.setItem('hc.seedAdmin.expires.v279',j.expiresAt);return j
}
""")
span('async function hc285RestoreSeedForUnlock(){','function lock(){if(!session||window.hc280Locked',"""async function hc285RestoreSeedForUnlock(password){
 const answer=await hc337Owner(session.deviceOwner,password);
 try{
  const restored=await hc279RestoreDevice(answer.token);
  session={...session,globalToken:restored.seedAdminToken,institutionId:String(restored.institution.id),institutionName:String(restored.institution.displayName||restored.institution.name)};
  saveJSON(LS.session,session);
 }finally{window.HC337.call('logout',{token:answer.token},true).catch(()=>{})}
}
""")
change("await hc336VerifyDevice(session.deviceOwner,q('#hc280UnlockPassword').value);await hc285RestoreSeedForUnlock();","await hc285RestoreSeedForUnlock(q('#hc280UnlockPassword').value);")
span('    hcBackendConnectInstitutionFromUI=async function(){','    hcBackendSaveInstitutionFromUI=',"""    hcBackendConnectInstitutionFromUI=async function(){alert('Para cambiar la vinculación, salí de la cuenta y elegí Administrar este equipo.');return false};
""")
span('      if(current.localSeed&&localStorage.getItem("hc.deviceBinding.v279")){','        try{localStorage.removeItem(LS.globalAuthToken);localStorage.removeItem(LS.seedAdminToken);localStorage.removeItem(LS.session);}', '      {\n')
change('  const wasLocalSeed=!!session?.localSeed;','''  const wasLocalSeed=!!session?.localSeed;
  if(wasLocalSeed)localStorage.removeItem(LS.seedAdminToken);''')
span('    await hc214InitialPull(false);\n    hc207Status(hc229ClinicalPending?', '    try{\n      const pid=String(typeof selectedPatientId',"""    const start337=performance.now(),loaded337=await hc214InitialPull(false);
    window.HC337.measure('pull',start337);
    if(!session||connectActor!==hc279ActorKey()||inst!==hc207Inst())return;
    if(!loaded337)throw Error("Sin confirmación de descarga inicial.");
""")
span(' function drawList(){\n   if(!valid())return;','   q(\'[data-admin]\').onclick=technical;',web('platform.js'))
change("kind=b.dataset.kind;search='';main()","kind=b.dataset.kind;tests337=false;search='';main()")
change("   const id=who();page.setAttribute","   align337();const id=who();page.setAttribute")
change("if(!id){owner=data=current=null;search='';","if(!id){tests337=false;owner=data=current=null;search='';")
change('<!-- LOGIN -->','<style>'+web('style.css')+web('platform.css')+'</style><script>'+web('activity.js')+'</script>\n<!-- LOGIN -->')
change('<input id="hc231NewInstPass" type="password" placeholder="Obligatoria · luego puede modificarse">','<input id="hc231NewInstPass" type="password" autocomplete="new-password" placeholder="Escribir o generar"><div class="key337"><button type="button" class="btn" data-key337="make">Generar</button><button type="button" class="btn" data-key337="copy">Copiar</button><small id="msgKey337" role="status">Guardá la clave inicial antes de crear la institución.</small></div>')
change("$('#hc231PlatformMsg').textContent='Institución creada correctamente.';", "$('#msgKey337').textContent='';$('#hc231PlatformMsg').textContent='Institución creada correctamente.';")
change('  window.HC337.leave();','  window.HC337.leave();const pendingKey=document.getElementById("hc231NewInstPass");if(pendingKey)pendingKey.value="";')
for f in ['index.html','Hospitalito_v337.html']:Path(f).write_text(s)
