from pathlib import Path
from hashlib import sha1
b=Path('Hospitalito_v356.html').read_bytes()
assert sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='3348f62c3b59855e0caf85797cd98565a152991b'
html=b.decode()
for text in ['Hospitalito v356 ·','const CURRENT_VERSION = 356;', "window.HC_DEMO_VERSION='v356'","Historia Clínica Digital · v356'"]:
 assert html.count(text)==1
 html=html.replace(text,text.replace('356','357'))
old='Ensayo con dos servidores · v356'
assert html.count(old)==1
html=html.replace(old,'Ensayo con dos servidores · v357').replace('paquete de ensayo v356','paquete de ensayo v357').replace('En el ensayo, la sede confirma cada cambio.', 'En v357, el administrador asigna una cama y un equipo por internación ficticia. El servidor de la sede confirma cada cambio.')
for f in ['index.html','Hospitalito_v357.html']:Path(f).write_text(html)
Path('version.json').write_text('{"version":357}\n')
worker=Path('service-worker.js')
worker.write_text(worker.read_text().replace('v356','v357'))
