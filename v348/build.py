"""Build v348 from the verified published HTML, leaving v347 intact."""
from pathlib import Path
from hashlib import sha1
raw=Path('Hospitalito_v347.html').read_bytes()
assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='3ab5839461450ca628e537633055c02d4db40ce9'
s=raw.decode()
def edit(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
for a in ['Hospitalito v347 ·','const CURRENT_VERSION = 347;', "window.HC_DEMO_VERSION='v347';document.title='Hospitalito · Historia Clínica Digital · v347';"]:
    edit(a,a.replace('347','348'))
# Explicit sizes avoid compounding a parent label's large-text setting.
edit('body.hcUiLargeText :where(.btn,.tab,input,select,textarea,label,th,td,.muted,.censoItem){font-size:calc(1em + 1px) !important;}',
'''body.hcUiLargeText :where(.btn,.tab,input,select,textarea,label,th,td,.muted,.censoItem){font-size:max(15px,.9375rem) !important;}
body.hcUiLargeText :where(.btn.small,.muted,th,td){font-size:max(14px,.875rem) !important;}''')
edit('if(p?.dni)right.prepend("…"+String(p.dni).slice(-4)+" · ");',
'''if(p?.dni){
        const suffix=String(p.dni).slice(-4);
        const doc=document.createElement("small");
        doc.textContent="···"+suffix;
        doc.setAttribute("aria-label","DNI terminado en "+suffix);
        doc.title="Últimos dígitos del DNI";
        left.appendChild(doc);
      }''')
edit('placeholder="DNI o apellido y nombre"','placeholder="DNI o nombre"')
edit('<section class="labResultGroup"><div class="labResultGroupTitle">','''<section class="labResultGroup"><div class="labResultGroupTitle${group.rows.length===1&&group.name===group.rows[0].label?" duplicate348":""}">''')
edit('</body>\n</html>', '<style id="layout348" media="screen">\n'+Path('v348/layout.css').read_text()+'</style>\n</body>\n</html>')
for f in ['index.html','Hospitalito_v348.html']:Path(f).write_text(s)
Path('version.json').write_text('{"version":348}\n')
w=Path('service-worker.js')
w.write_text(w.read_text().replace('v347','v348'))
