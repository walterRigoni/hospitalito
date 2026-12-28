"""Genera la v350 desde la versión publicada anterior."""
from hashlib import sha1
from pathlib import Path
raw = Path("Hospitalito_v349.html").read_bytes()
assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest() == '3da63e48b31e68e8ffd3ff8a8eb3fed057ee5cbf'
html = raw.decode()
for old, new in [
    ('>Ingresar a Hospitalito</h3>', '>Ingresar</h3>'),
    ('Hospitalito v349 ·', 'Hospitalito v350 ·'),
    ('const CURRENT_VERSION = 349;', 'const CURRENT_VERSION = 350;'),
    ("window.HC_DEMO_VERSION='v349'", "window.HC_DEMO_VERSION='v350'"),
    ("Historia Clínica Digital · v349'", "Historia Clínica Digital · v350'"),
]:
    assert html.count(old) == 1, old
    html = html.replace(old, new)
for path in ('index.html', 'Hospitalito_v350.html'):
    Path(path).write_text(html)
Path('version.json').write_text('{"version":350}\n')
worker = Path('service-worker.js')
worker.write_text(worker.read_text().replace('v349','v350'))
