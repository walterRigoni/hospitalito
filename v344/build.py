from pathlib import Path
import hashlib
p=Path('v344')
raw=Path('Hospitalito_v343.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='19124ba34270471e2119ae99b7eda5ae972c6468'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new):
 global s
 l=s.index(a);r=s.index(b,l);s=s[:l]+new+s[r:]
for a in ['Hospitalito v343 ·','const CURRENT_VERSION = 343;', "window.HC_DEMO_VERSION='v343';document.title='Hospitalito · Historia Clínica Digital · v343';"]:
 sub(a,a.replace('343','344'))
sub('    <button type="button" id="link343" class="btn">Activar cuenta nueva</button>','')
sub('<button type="button" id="device336" class="btn">Acceso de administrador personal</button>','')
block('function activate343(){','async function admin341(password){',(p/'access.js').read_text())
sub('root.innerHTML=\'<h2>Institución</h2><p>Solo lectura</p>\'+[\'Nombre\',\'Sede y dirección\',\'Contacto y pie de página\'].map((label,i)=>\'<div class="match343"><small>\'+label+\'</small><b>\'+escHTML(String(inst[\'line\'+(i+1)]||\'Sin completar\'))+\'</b></div>\').join(\'\');',"""root.innerHTML='<h2>Institución</h2>'+institution344(inst,false);""")
sub("if(e.status===410){device=null;localStorage.removeItem(storeKey);inst=null;tab='conf';render()}","if(e.status===410){device=null;localStorage.removeItem(storeKey);inst=null;identity={};logo='';revision=0;tab='conf';window.hcSettingsClose?.();render();window.decorateAccount342()}")
sub(' const panel=q(\'section\'),msg=q(\'[role=status]\');',(p/'workspace.js').read_text()+" const panel=q('section'),msg=q('[role=status]');")
sub("  panel.innerHTML='<form data-op=\"save\">'+","""  if(!edit){panel.innerHTML=institution344({...inst,logoData:logo},true);panel.querySelector('[data-modify344]').onclick=()=>{edit=true;render();panel.querySelector('input').focus()};return}
  panel.innerHTML='<form data-op="save">'+""")
sub('Guardar institución</button></form>\';','Guardar institución</button><button type="button" class="btn" data-tab="conf">Cancelar</button></form>\';')
sub('  tab=next;render();','  edit=false;tab=next;render();')
sub("   tab='conf';render();\n   tell(({bind:", """   edit=false;tab='conf';
   if(!inst){identity={};logo='';revision=0;window.hcSettingsClose?.()}
   render();window.decorateAccount342();
   if(inst)hydrate().catch(e=>{if(current())tell(e.message,true)});
   tell(({bind:""")
sub("window.seed342Account={leave,go,linked:()=>!!inst,touch,unlink:()=>run('unlink')}", """window.seed342Account={leave,go,site,profile,contacts,photo:()=>identity.photo||'',linked:current,touch,unlink:()=>run('unlink'),
  client:(args,api)=>{if(!current()||args.institutionId!==site())throw Error('Vínculo inactivo.');return api('register',{...args,visit,device})}}""")
sub("n=>['account','privacy','personalization','accessibility','logout'].includes(n.id)","n=>['account','privacy','personalization','accessibility','logout'].includes(n.id)||n.id==='members'&&window.seed342Account.linked()")
sub("  const prefKey=()=>PREF_PREFIX+meName();","  const prefKey=()=>PREF_PREFIX+meName()+(window.seed342Account?'.'+window.seed342Account.site():'');")
sub('if(window.seed342Account)return {name:"ADMIN",role:"admin",username:"admin"};', 'if(window.seed342Account)return {name:"ADMIN",role:"admin",username:"admin",photo:window.seed342Account.photo()};')
sub("const account=window.seed342Account, linked=account.linked();","""const account=window.seed342Account, linked=account.linked();
      if(id==='account')return account.profile(box);
      if(id==='members'&&linked)return account.contacts(box,account.chat===true);""")
sub("const active=window.seed342Account?{name:'ADMIN'}:", "const active=window.seed342Account?{name:'ADMIN',photo:window.seed342Account.photo()}:")
sub("['Usuarios','users'],['Institución','conf']]:more?","...window.seed342Account.linked()?[['Miembros','members'],['Chat','chat']]:[],['Usuarios','users'],['Institución','conf']]:more?")
sub("else if(id==='conf'||id==='users')window.seed342Account.go(id);","""else if(id==='conf'||id==='users')window.seed342Account.go(id);
   else if(id==='members'||id==='chat'){window.seed342Account.chat=id==='chat';window.hcSettingsOpen('members');window.seed342Account.chat=false}""")
sub("if(e.target.closest('[data-hcs-section=\"members\"]'))setTimeout", "if(!window.seed342Account&&e.target.closest('[data-hcs-section=\"members\"]'))setTimeout")
sub('modal.classList.toggle("hc289Members",currentSection==="members");','modal.classList.toggle("hc289Members",currentSection==="members"&&!window.seed342Account);')
# A deliberate click opens the profile. The menu remains available from the header and profile.
sub('  $("#btnAccount")?.addEventListener("click", openAccount);','')
block(" if(!menu.hidden&&menuTrigger===account&&menuPinned)", " return;}const color=e.target.closest", """ closeMenu();
 const workspace=account.closest('#hc297Workspace');
 if(workspace)workspace.hc310Account?.('account');
 else if(window.hc289ClientSession)window.hc289ClientAccount('account');
 else window.hcSettingsOpen('account');
""")
sub("const accountSelector='#btnAccount,#hc289PortalAccount,[data-pro-profile]';","""const accountSelector='#btnAccount,#hc289PortalAccount,[data-pro-profile]';
window.hc344Menu=()=>{
 const b=q('#hc297Workspace [data-pro-profile]')||q('#hc289PortalAccount')||q('#btnAccount');
 if(!b)return;
 window.hcSettingsClose?.();
 if(window.hc289ClientSession)q('#hc289Dialog [data-289-close]')?.click();
 openMenu(b);menuPinned=true
};""")
sub('buildNav();setTop(currentSection);renderSection(currentSection);setSettingsNav(','''buildNav();setTop(currentSection);renderSection(currentSection);
    if(currentSection==="account"){
      const button=document.createElement("button");button.type="button";button.className="hcSettingsBtn quick344";button.textContent="Menú de cuenta";
      button.onclick=()=>window.hc344Menu();document.getElementById("hcSettingsContent").prepend(button)
    }
    setSettingsNav(''')
sub("const el=panel('Perfil',window.HC314.profileRows(fields)","""const el=panel('Perfil','<button type="button" class="btn quick344">Menú de cuenta</button>'+window.HC314.profileRows(fields)""")
sub("const retry=el.querySelector('[data-reload-profile]');","el.querySelector('.quick344').onclick=()=>window.hc344Menu();const retry=el.querySelector('[data-reload-profile]');")
sub("function visual(){let v;if(window.seed342Account)return {mode:'dark',color:'blue',font:'default',...loadJSON('hc.setup341.prefs',{})};","""function seedPref344(){const id=window.seed342Account.site();return id?'hc.setup344.visual.'+id:'hc.setup341.prefs'}
function visual(){let v;
 if(window.seed342Account)return {mode:'dark',color:'blue',font:'default',...loadJSON('hc.setup341.prefs',{}),...loadJSON(seedPref344(),{})};
 if(!session&&!window.hc289ClientSession&&!q('#hc297Workspace')){const theme=loadJSON('hc344.login',null);if(theme&&Object.hasOwn(colors,theme.color)&&['light','dark'].includes(theme.mode))return {...theme,font:'default'}}
""")
sub("localStorage.setItem('hc.setup341.prefs',JSON.stringify({...loadJSON('hc.setup341.prefs',{}),...patch}));","localStorage.setItem(seedPref344(),JSON.stringify({...loadJSON(seedPref344(),{}),...patch}));")
sub("function apply(){const v=visual(),p=palette(v);","""function apply(){const v=visual(),p=palette(v);
 if(session||window.hc289ClientSession||window.seed342Account||q('#hc297Workspace')){
  const key='hc344.login',next=JSON.stringify({mode:v.mode,color:v.color});if(localStorage.getItem(key)!==next)localStorage.setItem(key,next)
 }
""")
sub('function showLogin(){\n  reset343();','function showLogin(){\n  reset343();queueMicrotask(()=>window.hc289ApplyVisual?.());')
sub("if(!a.token||!a.user)throw Error('Supabase no devolvió una sesión válida.');","if(!a.token||!a.user)throw Error('Supabase no devolvió una sesión válida.');\n      window.fresh344?.(a);")
sub("}catch(e){hcBackendSetStatus?.('Supabase · error','err');hcLoginMessage?.(e instanceof Error?",r"""}catch(e){
     if(/^\d{11}$/.test(p.replace(/[- ]/g,''))&&/usuario o contraseña|credenciales incorrectas|no se pudo validar el acceso/i.test(e.message)){activate344(u,p);return}
     hcBackendSetStatus?.('Supabase · error','err');hcLoginMessage?.(e instanceof Error?""")
sub('async function acceptLogin(a){window.HC335','async function acceptLogin(a){window.fresh344?.(a);window.HC335')
block('const originalLogin=login;login=async function(){await originalLogin.apply', '\n',"""window.fresh344=a=>{
 if(!a?.token||!a.user?.username||window.hc280Locked)return;
 const user=a.user.username;
 localStorage.removeItem('hc.v280.locked.'+user);
 lastActor=user;lastActivity=Date.now();localStorage.setItem('hc.v280.activity.'+user,String(lastActivity));
};""")
sub("if(e.key===`hc.v280.locked.${session?.username}`&&e.newValue==='1')lock()", "if(e.key===`hc.v280.locked.${session?.username}`&&e.newValue==='1'&&localStorage.getItem(e.key)==='1')lock()")
sub("window.hc289ClientSession.user.username,password:e.target.elements.password.value","window.hc289ClientSession.user.loginAlias||window.hc289ClientSession.user.username,password:e.target.elements.password.value")
sub('window.client342=signup;', (p/'clients.js').read_text()+'\nwindow.client342=assisted344;')
sub("renderDniGallery(gallery,j);status.textContent=!j.documents?.length?", "renderDniGallery(gallery,j);if(!j.documents?.length)optionalDni344(el,status);status.textContent=!j.documents?.length?")
sub("else if(kind==='professional')window.pro342(async()=>{if(valid())await load()});else edit({})", "else if(kind==='professional')window.pro342(async()=>{if(valid())await load()});else if(kind==='patient')window.client342(async()=>{if(valid())await load()});else edit({})")
sub("Actividad particular y acceso a instituciones</small></button></div>');","""Actividad particular y acceso a instituciones</small></button><button type="button" data-office344>Administración<br><small>Secretaría y personal administrativo</small></button></div>');
 q('[data-office344]',el).onclick=()=>{el.remove();office344()};""")

sub('En el login debe elegir «Activar cuenta nueva», ingresar su CUIL y este código de un solo uso antes de 24 h y crear su contraseña.','En Entrar debe usar su usuario y el CUIL como contraseña inicial. Después deberá ingresar este código de un solo uso antes de 24 h y crear su contraseña.')
exec((p/"restore.py").read_text())
sub('</body>\n</html>','<style id="skin344">\n'+(p/'theme.css').read_text()+'</style>\n</body>\n</html>')
for f in ['index.html','Hospitalito_v344.html']:Path(f).write_text(s)
