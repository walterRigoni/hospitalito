"""Hospitalito v355. Build from the verified v354 document."""
from hashlib import sha1
from pathlib import Path
raw=Path('Hospitalito_v354.html').read_bytes()
assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=="984db5a7543fa1a011b5147c193ddb2d4d9f11e7"
html=raw.decode()
def part(file):
    return Path('v355',file).read_text()
def change(a,b):
    global html
    assert html.count(a)==1,a
    html=html.replace(a,b)
def section(a,b,s):
    change(html[html.index(a):html.index(b,html.index(a))],s)
for text in ['Hospitalito v354 ·','const CURRENT_VERSION = 354;', "window.HC_DEMO_VERSION='v354'","Historia Clínica Digital · v354'"]:
    change(text,text.replace('354','355'))
change(Path("v354/panel.js").read_text(),part("panel.js"))
change('</body>\n</html>','<style id="mode355">\n'+part("panel.css")+'</style>\n</body>\n</html>')
for path in ('index.html','Hospitalito_v355.html'):
    Path(path).write_text(html)
Path('version.json').write_text('{"version":355}\n')
worker=Path('service-worker.js')
worker.write_text(worker.read_text().replace('v354','v355'))
