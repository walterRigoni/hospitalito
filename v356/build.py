from pathlib import Path
from hashlib import sha1
b=Path('Hospitalito_v355.html').read_bytes()
assert sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='8e6f258f15250bfa90f438b7d1e9442ab228bd98'
html=b.decode()
for text in ['Hospitalito v355 ·','const CURRENT_VERSION = 355;', "window.HC_DEMO_VERSION='v355'","Historia Clínica Digital · v355'"]:
 assert html.count(text)==1
 html=html.replace(text,text.replace('355','356'))
old='host.prepend(group);'
assert html.count(old)==1
html=html.replace(old,"""const guide=document.createElement('details');
   guide.style.marginTop='12px';
   guide.innerHTML='<summary>Ensayo con dos servidores · v356</summary><p>Para practicar con los formularios de Hospitalito, Sistemas debe iniciar el paquete de ensayo v356 en una red aislada. Usá únicamente las direcciones y cuentas ficticias que genere el paquete.</p><p>En el ensayo, la sede confirma cada cambio. Las propuestas remotas quedan pendientes hasta que la sede las procesa. Si hay diferencias, revisalas antes de volver a indicar.</p><p>El selector de esta pantalla controla el ensayo anterior de cuatro frases. No habilita historias reales sin conexión.</p>';
   group.append(guide);
   host.prepend(group);""")
for f in ['index.html','Hospitalito_v356.html']:Path(f).write_text(html)
Path('version.json').write_text('{"version":356}\n')
worker=Path('service-worker.js')
worker.write_text(worker.read_text().replace('v355','v356'))
