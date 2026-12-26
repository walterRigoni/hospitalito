import hashlib,json
from pathlib import Path
p=Path('v345')
raw=Path('Hospitalito_v344.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='85473b0d809f25f8b4f125f0da270d7e6d408ca6'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new):
 global s
 l=s.index(a);r=s.index(b,l);s=s[:l]+new+s[r:]
for a in ['Hospitalito v344 ·','const CURRENT_VERSION = 344;', "window.HC_DEMO_VERSION='v344';document.title='Hospitalito · Historia Clínica Digital · v344';"]:
 sub(a,a.replace('344','345'))
block(" const el=dialog('Nuevo cliente','<p>Creá", " const f=el.querySelector('form'),msg=f.querySelector", """ const el=dialog('Nuevo cliente',"""+json.dumps((p/'client.html').read_text(),ensure_ascii=False)+""");
 el.classList.add('new345');
 const frame=document.createElement('div');frame.className='client345';frame.append(...el.childNodes);el.append(frame);
 frame.querySelector('.action345 button').onclick=()=>frame.querySelector('[data-289-close]').click();
 frame.querySelector('[name=dob]').max=new Date().toLocaleDateString('sv-SE');
 frame.querySelector('[name=name]').focus();
""")
sub("primary.push(['Cambiar institución','institutions'])","primary.push(['Cambiar lugar de atención','institutions'])")
sub('label:"Mis instituciones",sub:"Ámbitos de trabajo"', 'label:"Cambiar lugar de atención",sub:"Mis instituciones"')
sub('hero("Mis instituciones","Ámbitos de trabajo habilitados para tu cuenta.")','hero("Cambiar lugar de atención","Elegí dónde vas a trabajar.")')
block(' function contacts(box,chat=false){'," const panel=q('section'),msg=q('[role=status]');",""" function contacts(box,chat=false){
   window.chat345(box,{seed:window.seed342Account,siteName:inst.name,workspace,chat,role:r=>roles343[r]||r})
 }
""")
sub('window.seed342Account={leave,go,site,profile,contacts,','''window.seed342Account={leave,go,site,profile,contacts,phone:(task,args)=>{if(!current())return Promise.reject(Error("Sin vínculo."));return call("phone",{...args,task,site:site()})},''')
sub('window.hc280Locked=true;', 'window.phone345End?.();window.hc280Locked=true;')
sub("document.getElementById('setupLock344')?.remove();clearTimeout(expiry);","window.phone345End?.();document.getElementById('setupLock344')?.remove();clearTimeout(expiry);")
sub("reset343();window.HC337.leave();","window.phone345End?.();reset343();window.HC337.leave();")
sub("setInterval(checkIdle,1000);","setInterval(()=>{checkIdle();window.phone345Check?.()},1000);")
sub('<h3>Llamadas · Hospitalito</h3>','<h3>Sala de la institución</h3>')
sub('<div class="hc232CallCreate">','<p>Puede entrar cualquier integrante de la institución. Para una llamada privada, abrí el chat de la persona.</p><div class="hc232CallCreate">')
sub("async function openCallLobby(){await", "async function openCallLobby(){if(document.getElementById('phone345'))return;$('#hc232CallLobby').classList.add('show');$('#hc232CallLobby').setAttribute('aria-hidden','false');await")
sub("catch(e){note.textContent=e.message}$('#hc232CallLobby')?.classList.add('show');$('#hc232CallLobby')?.setAttribute('aria-hidden','false');}", "catch(e){note.textContent=e.message}}")
sub('      __accChatWith = username;', '''      if(window.openChat345&&session?.institutionId){closeAccount();window.openChat345(username);return}
      __accChatWith = username;''')
sub('    box.innerHTML=(map[id]||renderAccount)();','''    if(id==="members"&&(!selectedMember||memberChat)&&session?.role!=="superadmin"){
      window.hc231ActiveChat="";
      return window.chat345(box,{viewer:meName(),peer:memberChat||undefined,role:roleLabel,profile:m=>{selectedMember=m.username;memberChat="";renderSection("members")}})
    }
    box.innerHTML=(map[id]||renderAccount)();''')
sub('    modal.classList.remove("show","nav-open"', '''    if(document.querySelector("#hcSettingsContent .talk345"))document.getElementById("hcSettingsContent").replaceChildren();
    modal.classList.remove("show","nav-open"''')
sub("async function openFloatChat(type='global',peer=''){floatMode=", """window.collab345=collabReq;
window.meeting345=()=>{if(document.getElementById('phone345'))return;window.hcSettingsClose();openCallLobby()};
async function openFloatChat(type='global',peer=''){if(session&&session.role!=='superadmin')return window.openChat345(type==='direct'?peer:'');floatMode=""")
block("if(n.kind==='message'){const peer=n.payload?.fromSeed?", "window.hcSettingsOpen?.('members');}\n", """if(n.kind==='message'){
 if(n.payload?.institutionId&&String(n.payload.institutionId)!==inst()){window.hc289Toast?.('Cambiá al lugar de atención del mensaje.');return}
 return window.openChat345(n.payload?.global?'':n.payload?.fromSeed?'admin':String(n.payload?.from||''))}""")
sub("const id=institutionButton.dataset.hcsSwitchInst;","const id=institutionButton.dataset.hcsSwitchInst;window.phone345End?.();")
sub('</body>\n</html>','<style id="layout345">\n'+(p/'layout.css').read_text()+'</style>\n<script>\n'+(p/'phone.js').read_text()+(p/'chat.js').read_text()+'</script>\n</body>\n</html>')
sub("button.closest('.hc320Rich,#hcSettingsSidebar", "button.closest('.talk345,.new345,#phone345,.hc320Rich,#hcSettingsSidebar")
for f in ['index.html','Hospitalito_v345.html']: Path(f).write_text(s)
Path('version.json').write_text('{"version":345}\n')
w=Path('service-worker.js');w.write_text(w.read_text().replace('v344','v345'))
