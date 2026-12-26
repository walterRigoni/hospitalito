from pathlib import Path
import hashlib
p=Path('v342')
raw=Path('Hospitalito_v341.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='d5b670bdf6f60795d1ac5ba55fac027dfab4fd9a'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new):
 global s
 l=s.index(a);r=s.index(b,l);s=s[:l]+new+s[r:]
import base64
for a in ['Hospitalito v341 ·','const CURRENT_VERSION = 341;', "window.HC_DEMO_VERSION='v341';document.title='Hospitalito · Historia Clínica Digital · v341';"]:
 sub(a,a.replace('341','342'))
# Keep the original login form and all credential handlers. Bundle the current icon for standalone use.
logo=base64.b64encode(Path('hospitalito-icon.svg').read_bytes()).decode()
sub('<div id="loginWrap">','<div id="loginWrap">\n  <div class="brand342" aria-hidden="true"><img width="168" height="168" alt="" src="data:image/svg+xml;base64,'+logo+'"><strong>Hospitalito</strong></div>')
sub("document.getElementById('setup341')","document.getElementById('seed342')")
block(" const d=document.createElement('dialog');d.id='setup341'",'function reveal341(site)',(p/'admin.js').read_text())
block(' body #setup341{--ink341:', '#cameras341 section{','}\n}\n')
sub(" const active=session?.localSeed?(findUserByUsername(session.username)||session):U();"," const active=window.seed342Account?{name:'ADMIN'}:session?.localSeed?(findUserByUsername(session.username)||session):U();")
sub("const visible=!!session&&account.style.display!=='none';","const visible=!!window.seed342Account||!!session&&account.style.display!=='none';")
sub("const name=candidate.toLowerCase()===String(session?.username||'').toLowerCase()?'':candidate;","const name=window.seed342Account?'ADMIN':candidate.toLowerCase()===String(session?.username||'').toLowerCase()?'':candidate;")
sub('setTimeout(decorate,0);','window.decorateAccount342=decorate;setTimeout(decorate,0);')
sub("if(b.closest('#hc289AccountMenu,#hcSettingsNav,[data-medtab],#hc289Portal')","if(b.closest('#seed342,#hc289AccountMenu,#hcSettingsNav,[data-medtab],#hc289Portal')")
sub("const entries=more?[['Volver a Cuenta','back'],...secondary]:primary;","const entries=window.seed342Account?[['Perfil','account'],['Configuración','settings'],['Usuarios','users'],['Institución','conf']]:more?[['Volver a Cuenta','back'],...secondary]:primary;")
sub("if(e.target.closest?.('[data-hc289-menu=logout],#hc299ShiftLogin,#btnLogout'))","if(!window.seed342Account&&e.target.closest?.('[data-hc289-menu=logout],#hc299ShiftLogin,#btnLogout'))")
a="const workspace=menuTrigger?.closest('#hc297Workspace');closeMenu();"
sub(a,a+"""
 if(window.seed342Account){
   if(id==='logout')window.seed342Account.leave();
   else if(id==='conf'||id==='users')window.seed342Account.go(id);
   else window.hcSettingsOpen(id==='account'?'account':'personalization');
   return;
 }""")
sub('const meName=()=>String(settingsWorkspace?', 'const meName=()=>window.seed342Account?"admin":String(settingsWorkspace?')
sub('const currentUser=()=>{\n    if(settingsWorkspace){','const currentUser=()=>{\n    if(window.seed342Account)return {name:"ADMIN",role:"admin",username:"admin"};\n    if(settingsWorkspace){')
sub('const settingsNav=()=>settingsWorkspace?', """const settingsNav=()=>window.seed342Account?NAV.filter(n=>['account','privacy','personalization','accessibility','logout'].includes(n.id)).map(n=>n.id==='account'?{...n,sub:'Administración institucional'}:n.id==='privacy'?{...n,sub:'Clave de vinculación'}:n):settingsWorkspace?""")
sub('if(workspace?(!workspace.isConnected||!workspace.dataset.hc313Viewer||!hcGlobalAuthToken()):!session)return;', 'if(workspace?(!workspace.isConnected||!workspace.dataset.hc313Viewer||!hcGlobalAuthToken()):!session&&!window.seed342Account)return;')
sub('window.hcSettingsOpen=openSettings;', 'window.applyAccount342=applyPrefs;window.hcSettingsOpen=openSettings;')
a='const map={account:renderAccount,privacy:renderPrivacy'
sub(a,"""if(window.seed342Account&&!['personalization','accessibility'].includes(id)){
      const account=window.seed342Account, linked=account.linked();
      const [heading,hint,label,action]=id==='privacy'
       ?['Clave de vinculación',linked?'La clave pertenece a la institución vinculada.':'Vinculá primero la institución.',linked?'Cambiar clave':'Vincular institución',linked?'change':'conf']
       :id==='logout'?['Cerrar sesión','Se conservarán las preferencias y el vínculo de este navegador.','Salir','logout']
       :['ADMIN',linked?'Administrador de este equipo · Institución vinculada':'Administrador de este equipo · Sin vincular',linked?'Ver institución':'Vincular institución','conf'];
      box.innerHTML='<div class="hcSettingsPage">'+hero(heading,hint)+'<div class="hcSettingsCard"><button class="hcSettingsBtn primary" type="button">'+label+'</button></div></div>';
      box.querySelector('button').onclick=()=>{closeSettings();if(action==='logout')account.leave();else account.go(action)};
      return
    }
    """+a)
sub("&&active==='privacy'&&!q('[data-hc289-secure]')","&&active==='privacy'&&!window.seed342Account&&!q('[data-hc289-secure]')")
sub("function visual(){let v;try{v=JSON.parse(localStorage.getItem('hc289.visual.'+name()))}", "function visual(){let v;if(window.seed342Account)return {mode:'dark',color:'blue',font:'default',...loadJSON('hc.setup341.prefs',{})};try{v=JSON.parse(localStorage.getItem('hc289.visual.'+name()))}")
sub("async function saveVisual(patch){","""async function saveVisual(patch){
 if(window.seed342Account){
  localStorage.setItem('hc.setup341.prefs',JSON.stringify({...loadJSON('hc.setup341.prefs',{}),...patch}));
  apply();window.hc289PersonalizeRefresh?.();return
 }""")
sub('<button type="button" class="btn" data-activity337>Mi actividad · Uso y seguridad</button>',"""'+(window.seed342Account?'':'<button type="button" class="btn" data-activity337>Mi actividad · Uso y seguridad</button>')+'""")
# Reuse verified registration and avoid switching to a new client's identity.
sub("async function signup(){\n  const photoPanel","window.client342=signup;\nasync function signup(onCreated342){\n  const photoPanel")
a="api('directory').then(d=>{if(el.isConnected)form.elements.institutionId"
sub(a,"if(onCreated342){el.querySelector('#hc290ExistingLogin').textContent='Volver a Usuarios';el.querySelector('#hc290ExistingLogin').onclick=()=>{el.remove();dispose()};form.elements.institutionId.disabled=true;form.elements.institutionId.closest('label').hidden=true;}else "+a)
a="await api('register',values);created=true;form.elements.password.value='';"
sub(a,"if(onCreated342){values.institutionId='';values.token='';}"+a+"if(onCreated342){el.remove();dispose();await onCreated342();return}")
sub('function professionalSignup(){','window.pro342=professionalSignup;\nfunction professionalSignup(onCreated342){')
a="el.remove();q('#loginUser').value=data.email;"
sub(a,"el.remove();if(onCreated342){await onCreated342(data.email,data.role);return}q('#loginUser').value=data.email;")
sub('</body>\n</html>', '<style id="skin342">\n'+(p/'theme.css').read_text()+'</style>\n</body>\n</html>')
for path in ('Hospitalito_v342.html','index.html'):Path(path).write_bytes(s.encode())
