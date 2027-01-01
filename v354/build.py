"""Hospitalito v354. Build from the verified v353 document."""
from hashlib import sha1
from pathlib import Path
raw=Path('Hospitalito_v353.html').read_bytes()
assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=="ca64afd2cecdd88184ae3fc8f21fdc29fa2bbc83"
html=raw.decode()
def part(file):
    return Path('v354',file).read_text()
def change(a,b):
    global html
    assert html.count(a)==1,a
    html=html.replace(a,b)
def section(a,b,s):
    change(html[html.index(a):html.index(b,html.index(a))],s)
for text in ['Hospitalito v353 ·','const CURRENT_VERSION = 353;', "window.HC_DEMO_VERSION='v353'","Historia Clínica Digital · v353'"]:
    change(text,text.replace('353','354'))
change(" function paintProfile(data){",part('panel.js')+"""
 function paintProfile(data){
  if(data.bridge354===true&&pilotSite354!==site()){
   pilotSite354=site();panel.querySelector('.server354')?.ready354()
  }""")
change("if(!edit){panel.innerHTML=institution344({...inst,logoData:logo},true);","if(!edit){panel.innerHTML=institution344({...inst,logoData:logo},true);serverPanel354();")
change("if(!inst){identity={};logo='';revision=0;", "if(!inst){pilotSite354='';identity={};logo='';revision=0;")
change('</body>\n</html>','<style id="server354">\n'+part('panel.css')+'</style>\n</body>\n</html>')
for path in ('index.html','Hospitalito_v354.html'):
    Path(path).write_text(html)
Path('version.json').write_text('{"version":354}\n')
worker=Path('service-worker.js')
worker.write_text(worker.read_text().replace('v353','v354'))
