import hashlib,json
from pathlib import Path
p=Path('v346')
raw=Path('Hospitalito_v345.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='0aaba1a3545ffe66018907fdf7dcebd1989d53a7'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new):
 global s
 l=s.index(a);r=s.index(b,l);s=s[:l]+new+s[r:]
for a in ['Hospitalito v345 ·','const CURRENT_VERSION = 345;', "window.HC_DEMO_VERSION='v345';document.title='Hospitalito · Historia Clínica Digital · v345';"]:
 sub(a,a.replace('345','346'))
sub("  function showEvoMode(free) {","  function showEvoMode(free) {\n    save346.hidden=free;free346.hidden=!free;")
sub('<!-- Viewer (solo view) -->','''<details id="previous346" class="card" style="margin-top:10px">
      <summary>Evoluciones previas <small>(${arr.length})</small></summary>
      <!-- Viewer (solo view) -->''')
block('      <!-- Lista siempre -->','    </div>\n  `;', '''      <div id="evoList" style="margin-top:8px;"></div>
      </details>
''')
sub('      evoRender();\n      document.querySelector(\'#evoList',"""      evoRenderList(pid);
      document.querySelector('#evoList""")
sub("  wrap.querySelector('.evoSplit > .card')?.append(attachments);","""  const save346=wrap.querySelector('#btnSaveEvo').parentElement,free346=wrap.querySelector('#btnSaveEvoFree').parentElement;
  save346.className='save346';free346.className='saveFree346';
  wrap.querySelector('.evoSplit > .card')?.append(attachments,save346,free346);""")
sub('style="font-size:10.5px;margin-top:3px;color:#fbd38d;">Prescripción manual','class="hint346">Prescripción manual')
sub('style="font-size:9.5px;margin-top:2px;color:#9ae6b4;font-weight:800;">${escHTML(currentProtocol.profileName','class="hint346">${escHTML(currentProtocol.profileName')
sub("   el.firstElementChild.textContent=need?", "   el.dataset.pending=String(!need);el.hidden=!need&&window.quiet346?.()===true;\n   el.firstElementChild.textContent=need?")
sub('    {group:"Sistema",id:"diagnostics"', '''    {group:"Sistema",id:"support",icon:"⚑",label:"Reportar un error",sub:"Contactar con Hospitalito"},
    {group:"Sistema",id:"diagnostics"''')
sub("['account','privacy','personalization','accessibility','logout']", "['account','privacy','personalization','accessibility','support','logout']")
sub('NAV.filter(item=>session?.role!=="admin"||item.id!=="signature");','NAV.filter(item=>(session?.role!=="admin"||item.id!=="signature")&&(session?.role!=="superadmin"||item.id!=="support"));')
sub("    if(window.seed342Account&&!['personalization','accessibility'].includes(id)){","""    if(id==='support')return window.report346(box);
    if(window.seed342Account&&!['personalization','accessibility'].includes(id)){""")
sub('    box.innerHTML=(map[id]||renderAccount)();','''    box.innerHTML=(map[id]||renderAccount)();
    if(id==='notifications')window.alerts346(box);''')
sub("window.seed342Account={leave,go,site,profile,contacts,", "window.seed342Account={leave,go,site,profile,contacts,support:args=>call('support',args),")
sub("reminders:'Avisos de turnos'}) {","reminders:'Avisos de turnos',support:'Reportar un error'}) {")
sub(" };if(section==='logout'){await logoutClient();", """ };if(section==='support'){window.report346(panel('Reportar un error','').querySelector('.hcSettingsStage'));return}
 if(section==='logout'){await logoutClient();""")
a=next(x for x in s.splitlines() if x.startswith("function decorate(){augmentLogo()"))
sub(a,a.split("if(session?.role==='enfermero'")[0]+"}\nwindow.nurse346={alarmPrefs,alarmKey,playAlarm};")
sub("for(const delay of [0,.22])","for(const delay of [0,.26,.52])")
sub("navigator.vibrate([110,100,110])","navigator.vibrate([160,100,160,100,160])")
sub("   q('[data-tools]').onclick=tools337;", """   const inbox=document.createElement('button');inbox.className='btn';inbox.type='button';inbox.textContent='Reportes de errores';inbox.onclick=window.inbox346;q('[data-tools]').parentElement.parentElement.after(inbox);
   q('[data-tools]').onclick=tools337;""")
sub(" const f=el.querySelector('form'),msg=f.querySelector('[role=status]');",""" const f=el.querySelector('form'),msg=f.querySelector('[role=status]');
 if(!scope&&!site&&session?.role==='superadmin')window.trial346(f,msg,true);""")
sub(" const issuer='Consejo de Médicos", """ if(onCreated342&&session?.role==='superadmin')window.trial346(f,status,false);
 const issuer='Consejo de Médicos""")
sub('      const a=await quickLogin(u,p),institutions=',"""      if(/^prueba\\//i.test(u))return await window.demo346(u.slice(7),p);
      const a=await quickLogin(u,p),institutions=""")
sub('  }else if(isImagenologo){\n    btn.style.display = "";','''  }else if(isImagenologo){
    btn.style.display = selectedPatientId||["escalas","historia","imagenes"].includes(t) ? "" : "none";''')
block('  const w = parseFloat(String(weightKg||"").replace(",","."));','  const hm = hcm / 100;',r'''  const parse=x=>/^\d+(?:[.,]\d{1,3})?$/.test(String(x??"").trim())?Number(String(x).replace(",",".")):NaN;
  const w=parse(weightKg),hcm=parse(heightCm);
  if(!Number.isFinite(w)||!Number.isFinite(hcm)||w<=0||w>1000||hcm<10||hcm>300)return "";
''')
sub('function bmiClass(bmiStr){','''function measureError346(w,h){
 if(String(w??"").trim()&&!calcBMI(w,100))return "Revisá el peso en kg. Usá solo números.";
 if(String(h??"").trim()&&!calcBMI(50,h))return "Revisá la talla en centímetros. Por ejemplo, para 1,70 m escribí 170.";
 return "";
}
function bmiClass(bmiStr){''')
sub('$("#in_bmiClass").textContent = bmi ? bmiClass(bmi) : "";','$("#in_bmiClass").textContent = bmi ? bmiClass(bmi) : measureError346($("#in_weightKg").value,$("#in_heightCm").value);')
sub('    const bmi = calcBMI(weightKg, heightCm);','''    const problem=measureError346(weightKg,heightCm);if(problem)return alert(problem);
    const bmi = calcBMI(weightKg, heightCm);''')
sub('  data.bmi=calcBMI(data.weightKg,data.heightCm);','''  const issue346=measureError346(data.weightKg,data.heightCm);if(issue346){alert(issue346);return false}
  data.bmi=calcBMI(data.weightKg,data.heightCm);''')
sub("     if(!confirm('Confirmá '+weightKg", """     const issue346=measureError346(weightKg,heightCm);if(issue346)throw Error(issue346);
     if(!confirm('Confirmá '+weightKg""")
sub("      evoRenderList(pid);\n      document.querySelector('#evoList", """      evoRender();
      document.getElementById('previous346').open=true;
      document.querySelector('#evoList""")
sub('</body>\n</html>','<style id="layout346">\n'+(p/'layout.css').read_text()+'</style>\n<script>\n'+(p/'support.js').read_text()+'</script>\n</body>\n</html>')
for f in ['index.html','Hospitalito_v346.html']: Path(f).write_text(s)
Path('version.json').write_text('{"version":346}\n')
w=Path('service-worker.js');w.write_text(w.read_text().replace('v345','v346'))
