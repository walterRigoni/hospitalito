"""Rebuild only the account control of the published v348."""
from hashlib import sha1
from pathlib import Path
raw=Path("Hospitalito_v348.html").read_bytes()
assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='9bcdf43ae4d78c59d89d7f25068497d04e1b7c55'
s=raw.decode()
def edit(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
def block(a,b,body):
    start=s.index(a)
    edit(s[start:s.index(b,start)],body)
for a in ['Hospitalito v348 ·','const CURRENT_VERSION = 348;', "window.HC_DEMO_VERSION='v348';document.title='Hospitalito · Historia Clínica Digital · v348';"]:
    edit(a,a.replace('348','349'))
block("document.addEventListener('pointerover',event=>{\n if(event.pointerType!=='mouse'||menuPinned", "function closeMenu(restore=false)", """// Resolve the actual button even when the pointer is over the name or avatar image.
function accountButton349(node){
 if(!(node instanceof Element))return null;
 const button=node.closest(accountSelector)
  ||node.closest('.hc321AccountGroup')?.querySelector(accountSelector)
  ||node.closest('.hc289PortalWho')?.parentElement.querySelector('#hc289PortalAccount');
 return button&&!button.disabled&&button.getClientRects().length?button:null;
}
function inside349(node){
 return node instanceof Element&&(menu.contains(node)||accountButton349(node)===menuTrigger);
}
let hoverButton349=null;
document.addEventListener('pointerover',event=>{
 // A notebook with a touch screen can report hover:none while using a mouse.
 if(event.pointerType!=='mouse'||menuPinned)return;
 hoverButton349=accountButton349(event.target);
 if(!hoverButton349&&!menu.contains(event.target))return;
 clearTimeout(hoverTimer);
},true);
// Removing a dialog under a stationary cursor also fires pointerover.
// Wait for the mouse to actually move onto the account area.
document.addEventListener('pointermove',event=>{
 if(!hoverButton349||menuPinned||event.pointerType!=='mouse'||event.buttons)return;
 const button=hoverButton349;
 hoverButton349=null;
 if(button===accountButton349(event.target)&&(menu.hidden||menuTrigger!==button))openMenu(button);
},true);
document.addEventListener('pointerout',event=>{
 if(event.pointerType==='mouse')hoverButton349=null;
 if(event.pointerType!=='mouse'||menuPinned||menu.hidden||!inside349(event.target)||inside349(event.relatedTarget))return;
 clearTimeout(hoverTimer);
 hoverTimer=setTimeout(()=>{
  if(!menuPinned&&!menu.contains(document.activeElement)&&!menu.matches(':hover')&&!menuTrigger?.matches(':hover'))closeMenu();
 },360);
},true);
""")
block("document.addEventListener('pointerdown',e=>{if(!e.target.closest('#hc289AccountMenu,'+accountSelector))", " const workspace=account.closest('#hc297Workspace');", """let pointer349=null;
document.addEventListener('pointerdown',e=>{
 const button=accountButton349(e.target);
 pointer349=button?{button,type:e.pointerType}:null;
 if(!button&&!menu.contains(e.target))closeMenu();
},true);
document.addEventListener('pointercancel',()=>{pointer349=null},true);
document.addEventListener('click',e=>{
 const account=accountButton349(e.target);
 const device=e.pointerType||(pointer349?.button===account?pointer349?.type:'');
 pointer349=null;
 if(account){
 e.preventDefault();e.stopImmediatePropagation();
 clearTimeout(hoverTimer);
 const keyboard=e.detail===0&&!device;
 if(keyboard||device!=='mouse'||e.sourceCapabilities?.firesTouchEvents||matchMedia('(hover:none)').matches||!e.target.closest(accountSelector)){
   if(menuTrigger===account&&!menu.hidden&&menuPinned){closeMenu(keyboard);return;}
   openMenu(account);menuPinned=true;
   if(keyboard)menu.querySelector('button')?.focus();
   return;
 }
 // A direct mouse click on the picture retains the profile shortcut.
 closeMenu();
""")
edit("if(trigger&&['ArrowDown','ArrowUp'].includes(e.key)){openMenu(trigger);", "if(trigger&&['ArrowDown','ArrowUp'].includes(e.key)){clearTimeout(hoverTimer);openMenu(trigger);")
for f in ['index.html','Hospitalito_v349.html']:Path(f).write_text(s)
Path('version.json').write_text('{"version":349}\n')
w=Path('service-worker.js')
w.write_text(w.read_text().replace('v348','v349'))
