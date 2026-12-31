"""Hospitalito v353. Build from the verified v352 document."""
from hashlib import sha1
from pathlib import Path
raw=Path('Hospitalito_v352.html').read_bytes()
assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=="b8864b0ab9c7c133befb3affb36e123c58092b95"
html=raw.decode()
def part(file):
    return Path('v353',file).read_text()
def change(a,b):
    global html
    assert html.count(a)==1,a
    html=html.replace(a,b)
def section(a,b,s):
    change(html[html.index(a):html.index(b,html.index(a))],s)
for text in ['Hospitalito v352 ·','const CURRENT_VERSION = 352;', "window.HC_DEMO_VERSION='v352'","Historia Clínica Digital · v352'"]:
    change(text,text.replace('352','353'))
# The modern member list owns its own requests. Only the old list needs the legacy directory.
change("contactsBusy||!token())return;contactsBusy=true;", """contactsBusy||!token()||!document.querySelector('#hcSettingsModal.show #hcsMemberList'))return;contactsBusy=true;""")
# Avoid fetching the full roster in unrelated settings. A newly opened lobby gets an immediate read.
change("async function refreshCollabDirectory(force=false){if(!session||session.role==='superadmin'||!token()||!inst()||collabBusy)return;collabBusy=true;const scope=JSON.stringify([inst(),actorKey()]);try{const j=await collabReq('directory');",
"""let nextRoster353=0,rosterJob353=null;
function needsRoster353(){
 return !document.hidden&&!window.hc280Locked&&document.querySelector('#hc232CallLobby.show,#hc232GlobalChatWindow.show,#hcSettingsModal.show #hcsMemberList');
}
function refreshCollabDirectory(force=false){
 if(!session||session.role==='superadmin'||!token()||!inst()||!needsRoster353())return;
 const scope=JSON.stringify([inst(),actorKey()]),credential=token();
 if(rosterJob353?.scope===scope&&rosterJob353.credential===credential)return rosterJob353.work;
 if(!force&&directoryOwner352===scope&&performance.now()<nextRoster353)return;
 const job={scope,credential};rosterJob353=job;
 job.work=readRoster353(job,force).finally(()=>{if(rosterJob353===job)rosterJob353=null});
 return job.work
}
async function readRoster353(job,force){
 const {scope,credential}=job;
 try{const j=await collabReq('directory');
 if(job!==rosterJob353||credential!==token()||!needsRoster353())return;""")
change("directoryOwner352=scope;const next=", "directoryOwner352=scope;nextRoster353=performance.now()+30000;const next=")
change(",collabBusy=false,globalBusy=false",",globalBusy=false")
change("console.warn('v232 directory',e)}finally{collabBusy=false}", "console.warn('v232 directory',e)}")
change("await refreshCollabDirectory(false);renderCallLobby();await refreshActiveCalls(true);",
"""const live353=roomIdentity352();
 await refreshCollabDirectory(true);if(!live353?.()||!$('#hc232CallLobby.show'))return;
 renderCallLobby();await refreshActiveCalls(true);""")
# Collapse bursts on startup/focus. Opening the inbox and marking as read still force a request.
change("async function refreshNotifications(render=false){if(!session||notifyBusy||!token())return;notifyBusy=true;", """let badgeOwner353='',badgeNext353=0;
  async function refreshNotifications(render=false){
    if(!session||notifyBusy||!token())return;
    const owner=JSON.stringify([session.username,inst()]),credential=token();
    if(!render&&owner===badgeOwner353&&performance.now()<badgeNext353)return;
    notifyBusy=true;""")
change("limit:60});notifications=Array.isArray(j.notifications)", """limit:60});
    if(!session||owner!==JSON.stringify([session.username,inst()])||credential!==token())return;
    badgeOwner353=owner;badgeNext353=performance.now()+800;
    notifications=Array.isArray(j.notifications)""")
# Modern composer fetches its own thread after confirmed send. Keep old refresh for legacy callers.
change("await window.hc231SendDirectMessage(other,body,attachment)", """const photo=attachment?{type:'image',dataUrl:await readFileAsDataURL(attachment)}:null;
       if(!valid())return;
       await auth('sendMessage',{to:other,body,attachment:photo})""")
for path in ('index.html','Hospitalito_v353.html'):
    Path(path).write_text(html)
Path('version.json').write_text('{"version":353}\n')
worker=Path('service-worker.js')
worker.write_text(worker.read_text().replace("v352","v353").replace("cache:'no-store'","cache:'no-cache'").replace("cache:'reload'","cache:'no-cache'"))
