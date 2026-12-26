from pathlib import Path
import hashlib
p=Path('v343')
raw=Path('Hospitalito_v342.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='6d5ceedc219be72c03d9222dd170e53dfb8bc652'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new):
 global s
 l=s.index(a);r=s.index(b,l);s=s[:l]+new+s[r:]
for a in ['Hospitalito v342 ·','const CURRENT_VERSION = 342;', "window.HC_DEMO_VERSION='v342';document.title='Hospitalito · Historia Clínica Digital · v342';"]:
 sub(a,a.replace('342','343'))
sub(Path('v342/admin.js').read_text(),(p/'admin.js').read_text())
sub('async function admin341(password){',(p/'common.js').read_text()+'\nasync function admin341(password){')
tabs=[x for x in s.splitlines() if ' data-admin-tab="' in x and '<button class="tab' in x]
assert len(tabs)==7
sub('\n'.join(tabs),'\n'.join(tabs[i] for i in [1,5,0,4,3,2,6]))
sub('<div id="adminUsers"','<section hidden id="personal343"></section>\n    <div id="adminUsers"')
sub('  $("#adminUsers").style.display=(t==="users")','  const personal=personal343(t);\n  $("#adminUsers").style.display=(!personal&&t==="users")')
sub('$("#adminConf").style.display=(t==="conf")','$("#adminConf").style.display=(!personal&&t==="conf")')
sub("if(onCreated342){values.institutionId='';values.token='';}","if(onCreated342){values.institutionId=onCreated342.site343||'';values.token='';}")
sub("if(q('#hc289ManagePortal'))q('#hc289ManagePortal').hidden=role()!=='superadmin';","if(!session||session.role!=='superadmin')q('#hc289ManagePortal')?.remove();")
sub("if(role()==='superadmin'&&!q('#hc289ManagePortal'))","if(session?.role==='superadmin'&&!q('#hc289ManagePortal'))")
sub('function showLogin(){','function showLogin(){\n  reset343();')
sub('window.HC337.leave();const pendingKey=',"reset343();window.HC337.leave();const pendingKey=")
sub("kind==='institution'?'Registrar institución':'Nuevo cliente'","kind==='institution'?'Registrar institución':kind==='professional'?'Nuevo profesional':'Nuevo cliente'",2)
sub("kind==='institution'?'Registrar':'Nuevo'","kind==='institution'?'Registrar':kind==='professional'?'Nuevo profesional':'Nuevo'")
sub("?.focus()}else edit({})};","?.focus()}else if(kind==='professional')window.pro342(async()=>{if(valid())await load()});else edit({})};")
sub("else account.go(action)};","""else account.go(action)};
      if(linked&&id==='privacy'){
       const b=document.createElement('button');b.type='button';b.className='hcSettingsBtn danger';b.textContent='Desvincular este equipo';
       b.onclick=()=>{if(confirm('¿Desvincular este equipo? La institución conservará sus datos.')){closeSettings();account.unlink()}};
       box.querySelector('.hcSettingsCard').append(b)
      }""")
sub('<div id="loginMessageBox"','<button type="button" id="link343" class="btn">Activar cuenta nueva</button>\n    <div id="loginMessageBox"')
sub('<div class="hcSettingsCard"><div class="hcSettingsCardTitle">Cambiar contraseña</div><div class="hcSettingsCardSub">Usa el mismo Backend Global de la Cuenta clásica.</div>','$'+'{alias343()}<div class="hcSettingsCard"><div class="hcSettingsCardTitle">Cambiar contraseña</div><div class="hcSettingsCardSub">Usá al menos 10 caracteres.</div>')
sub('    if(!settingsWorkspace&&session?.localSeed)return msg("hcsPassMsg","El administrador de este equipo es una cuenta técnica local. Su contraseña no se modifica desde aquí.","warn");','')
sub('await hcGlobalAccountRequest("changePassword",{token:hcGlobalAuthToken(),currentPassword:cur,newPassword:next})','await credential343("changePassword",{currentPassword:cur,newPassword:next})',2)
sub('Cambiar contraseña</button><p role="status"></p></form>\');el.querySelector','Cambiar contraseña</button><p role="status"></p></form>\'+alias343());el.querySelector')
sub('username:cs.user.username,password:password.value','username:cs.user.loginAlias||cs.user.username,password:password.value')
sub('hc337Owner(session.deviceOwner,password)','hc337Owner(ownerLogin343(),password)')
sub('e.noRetry=r.status<500','e.status=r.status;e.noRetry=r.status<500')
sub('if(!current||!token||!institutionId)return true;\n    try{','''if(!current||!token||!institutionId)return true;
    const same=()=>token===String(localStorage.getItem(LS.globalAuthToken)||session?.globalToken||localStorage.getItem(LS.seedAdminToken)||"").trim()&&institutionId===String(localStorage.getItem(LS.globalAuthCurrentInstitution)||session?.institutionId||localStorage.getItem(LS.seedAdminInstitutionId)||localStorage.getItem(LS.backendRegistryId)||"").trim();
    try{''')
sub('const selected=await authRequest("selectInstitution",{token,institutionId});\n      applySelected','const selected=await authRequest("selectInstitution",{token,institutionId});\n      if(!same())return false;\n      applySelected')
sub('if(/timeout|tardó|fetch|network|PGRST002|schema cache|Could not query|HTTP 5|abort/i.test(String(firstError?.message||firstError)))','''if(!same())return false;
      if(![401,403].includes(firstError.status)&&!/sesión (vencida|revocada)|no tenés acceso|cuenta inactiva|usuario inactivo/i.test(String(firstError?.message||firstError)))''')
sub('setTimeout(()=>{try{showLogin?.();hcLoginMessage?.("La sesión institucional anterior','setTimeout(()=>{if(session||hcGlobalAuthToken())return;try{showLogin?.();hcLoginMessage?.("La sesión institucional anterior')
sub('async function hc207Req(action,payload={}){','''async function hc207Req(action,payload={}){
  if(['admin','administrativo','secretaria'].includes(session?.role)&&Array.isArray(payload.rows)){
    payload={...payload,rows:payload.rows.filter(r=>!['inst','users'].includes(r.bucket))};
  }''')
sub('</body>\n</html>','<style id="skin343">\n'+(p/'theme.css').read_text()+'</style>\n</body>\n</html>')
for f in ['index.html','Hospitalito_v343.html']:Path(f).write_text(s)
