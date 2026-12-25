from pathlib import Path
import re,hashlib
p=Path('v338')
raw=Path('Hospitalito_v337.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='7db5a13468fe722123fbb1c2dc11fd776f65dc4c'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new,start=0):
 global s
 l=s.index(a,start);r=s.index(b,l)
 s=s[:l]+new+s[r:]
sub("Hospitalito v337 ·","Hospitalito v338 ·")
sub("const CURRENT_VERSION = 337;","const CURRENT_VERSION = 338;")
sub("window.HC_DEMO_VERSION='v337';document.title='Hospitalito · Historia Clínica Digital · v337';","window.HC_DEMO_VERSION='v338';document.title='Hospitalito · Historia Clínica Digital · v338';")
# Same LZW codes, including dictionary reset and full UTF-8. Avoid building long strings for lookups.
block('  let dict=new Map(),next=256,w=String.fromCharCode(input[0]),codes=[];', '  let packed="HC263LZW:";', '''  let next=256,w=input[0],codes=[];
  const keys=new Uint32Array(65536),values=new Uint16Array(65536);
  for(let i=1;i<input.length;i++){
    const c=input[i],pair=(w<<8)+c+1;
    let slot=Math.imul(pair,2654435761)>>>16;
    while(keys[slot] && keys[slot]!==pair)slot=(slot+1)&65535;
    if(keys[slot]){w=values[slot];continue}
    codes.push(w);
    if(next<32767){keys[slot]=pair;values[slot]=next++}
    else {codes.push(32767);keys.fill(0);next=256}
    w=c;
  }
  codes.push(w);
''')
sub('const r=setClinicalBase.call(this,cl);for(const [pid,cur]of Object.entries(cl||{})){const saved=getClinical()[pid];','const r=setClinicalBase.call(this,cl);const verified338=getClinical();for(const [pid,cur]of Object.entries(cl||{})){const saved=verified338[pid];')
sub('if(hcEnsurePrescriptionDailySnapshot(pid, cl2)) prescriptionStateChanged = true;', '''// No daily snapshot is needed just for viewing an empty plan. Preserve explicit removals.
  if((cur.prescripciones?.infusionesContinuas?.length || cur.prescripciones?.dailySnapshots?.[hcCurrentMedicationPlanDate()]) &&
     hcEnsurePrescriptionDailySnapshot(pid, cl2)) prescriptionStateChanged = true;''')
sub('const rows = beds.filter(b => filt === "TODO" || svc(b) === filt).map(b => {','''const people338=new Map();
    for(const x of getPatients())if(!people338.has(x.id))people338.set(x.id,x);
    const rows = beds.filter(b => filt === "TODO" || svc(b) === filt).map(b => {''')
sub('return { bed: b, patient: admission ? findPatient(admission.patientId) : null };','return { bed: b, patient: admission ? people338.get(admission.patientId) : null };')
sub('function hcDoctorPatientIdFromCensoItem(item){','''function hc338BedMap(){
  const m=new Map();
  for(const a of getRegistry())if(a&&a.active!==false&&!m.has(String(a.bedId||"")))m.set(String(a.bedId||""),a);
  return m
}
function hcDoctorPatientIdFromCensoItem(item,byBed){''')
sub('const admission = (typeof getRegistry === "function" ? getRegistry() : [])','const admission = byBed ? byBed.get(String(item.dataset.bedId)) : (typeof getRegistry === "function" ? getRegistry() : [])')
sub('function hcDoctorDecorateCensoAlerts(){','''function hcDoctorDecorateCensoAlerts(){
  if(window.hc338Rendering)return;''')
sub('  items.forEach(item=>{\n    if(item.classList.contains("empty")) return;\n    const patientId = hcDoctorPatientIdFromCensoItem(item);','''  const byBed=hc338BedMap(),ctx=window.hc338ReadAlerts?.();
  items.forEach(item=>{
    if(item.classList.contains("empty")) return;
    const patientId = hcDoctorPatientIdFromCensoItem(item,byBed);''')
sub('const unread = hcDoctorGetUnreadModules(patientId);\n    if(!unread.length)', 'const unread = hcDoctorGetUnreadModules(patientId,ctx);\n    if(!unread.length)')
sub('hcDoctorGetUnreadModules=function(pid,context=null){','window.hc338ReadAlerts=alertContext;\nhcDoctorGetUnreadModules=function(pid,context=null){')
sub('const filtered=context?{...ctx,activity:', 'const filtered=context && ctx!==contextCache?.value?{...ctx,activity:')
sub('function decorateVanco(){','''function decorateVanco(){
  if(window.hc338Rendering)return;
  const byBed=hc338BedMap();''')
sub("hcDoctorPatientIdFromCensoItem(el):'';el.classList.toggle('hc288VancoUnread'", "hcDoctorPatientIdFromCensoItem(el,byBed):'';el.classList.toggle('hc288VancoUnread'")
sub('const result = hcV168BaseRenderMed.apply(this, arguments);\n    hcDoctorRefreshAlertsUI();','''let result;
    window.hc338Rendering=(window.hc338Rendering||0)+1;
    try{result=hcV168BaseRenderMed.apply(this, arguments)}
    finally{if(!--window.hc338Rendering)hcDoctorRefreshAlertsUI()}
''')
sub('const r=baseHeader.apply(this,arguments);hcDoctorRefreshAlertsUI();return r;', 'const r=baseHeader.apply(this,arguments);if(!window.hc338Rendering)hcDoctorRefreshAlertsUI();return r;')
sub('function v219PendingImageRequests(pid){','function v219PendingImageRequests(pid,snapshot){')
sub('const cl=(typeof getClinical==="function" ? getClinical() : {}) || {};\n      const rows=cl?.[pid]?.imageRequests;', 'const cl=snapshot || getClinical() || {};\n      const rows=cl?.[pid]?.imageRequests;')
sub('const admByBed=new Map();\n    reg.forEach(a=>{ if(a && a.active!==false && a.bedId)', 'const admByBed=new Map(), snapshot=getClinical();\n    reg.forEach(a=>{ if(a && a.active!==false && a.bedId)')
sub('v219PendingImageRequests(adm.patientId).length','v219PendingImageRequests(adm.patientId,snapshot).length')
sub('const rows=v219PendingImageRows();\n    const cards=Array.from(root.querySelectorAll(".imgPendingList .moduleListItem"));','''const cards=Array.from(root.querySelectorAll(".imgPendingList .moduleListItem"));
    if(cards.every(el=>el.dataset.imgRequestId))return;
    const rows=v219PendingImageRows();''')
sub('      v219DecorateImageTab();\n      v219DecorateImageCensus();\n      return r;', '      if(!window.hc338Rendering){v219DecorateImageTab();v219DecorateImageCensus();}\n      return r;')
sub('function getPatientBedInfo(pid){','''function hc338Locations(){
  const beds=new Map(),byPatient=new Map();
  for(const b of getBeds())if(!beds.has(b.id))beds.set(b.id,b);
  for(const a of getRegistry())if(a.active!==false&&!byPatient.has(a.patientId))byPatient.set(a.patientId,beds.get(a.bedId));
  return pid=>{const bed=byPatient.get(pid);return {area:bed?.area||"—",cama:bed?.label||"—"}}
}
function getPatientBedInfo(pid){''')
for start in ['// BIOQUÍMICO - VISTA GENERAL','// MICROBIÓLOGO - VISTA GENERAL','function renderIMG(){','if(!pid && allowGlobalView){']:
 i=s.index(start,s.index('function renderLAB(){'))
 k=s.index('getPatientBedInfo(p.id)',i)
 assert k-i<1300,(start,k-i)
 j=s.rfind('\n',0,s.index(('getPatients().forEach' if 'IMG' in start else 'allPatients.forEach' if 'allowGlobalView' in start else 'patients.forEach'),i))
 s=s[:j]+'\n    const location338=hc338Locations();'+s[j:k]+'location338(p.id)'+s[k+len('getPatientBedInfo(p.id)'):]
for svc in ['Lab','Micro']:
 sub('\nrender'+svc+'GeneralResultsList();','\nlet resultsReady338=false;')
sub('const isReq = tab === "req";\n    btnLabTabReq','const isReq = tab === "req";\n    if(!isReq&&!resultsReady338){renderLabGeneralResultsList();resultsReady338=true}\n    btnLabTabReq')
sub('$("#btnMicroTabRes")?.addEventListener("click", ()=>{','$("#btnMicroTabRes")?.addEventListener("click", ()=>{\n      if(!resultsReady338){renderMicroGeneralResultsList();resultsReady338=true}')
block('  function resetBurst(){','  /* v222 centra', '''  let resetFrame338=0,resetTimer338;
  function resetBurst(){
    if(!isPortraitMobile()||resetFrame338)return;
    resetFrame338=requestAnimationFrame(()=>{resetFrame338=0;resetClinicalHorizontalOrigin()});
    clearTimeout(resetTimer338);
    resetTimer338=setTimeout(resetClinicalHorizontalOrigin,80);
  }

''',s.index('id="hc-v227-mobile-x-origin-script"'))
sub('function hc263UnpackJSON(raw){','''// Decoder produces only JSON data. Clone containers, share immutable primitive values.
function hc338CloneJSON(value){
  if(!value||typeof value!=="object")return value;
  if(Array.isArray(value))return value.map(hc338CloneJSON);
  const out={...value};
  for(const key of Object.keys(out))if(out[key]&&typeof out[key]==="object")out[key]=hc338CloneJSON(out[key]);
  return out;
}
function hc263UnpackJSON(raw){''')
sub('return hc264Clone(hc264DecodedCache.data);','return hc338CloneJSON(hc264DecodedCache.data);')
sub('  return hc264Clone(data);','  return hc338CloneJSON(data);')
sub('setTimeout(hcDoctorRefreshAlertsUI, 0);\n}, true);','// renderMed refreshes alerts after marking this module read.\n}, true);')
sub('try{decorateIngreso();decorateEvo();}', 'try{if(medTab==="ingreso")decorateIngreso();if(medTab==="evolucion")decorateEvo();}')
sub('function renderLAB(){',(p/'queue.js').read_text()+'\nfunction renderLAB(){')
sub('</body>\n</html>\n','<style id="queue338">'+(p/'queue.css').read_text()+'</style>\n</body>\n</html>\n',1)
for module in ['LAB','MIC','IMG']:
 sub('function render'+module+'(){','function render'+module+'(){\n  window.hc338Schedule?.();')
block('        pendingBoxBioPatient.innerHTML = pendingRequests.map','    const resBoxBioPatient', '''        pendingBoxBioPatient.innerHTML = pendingRequests.map(r=>hc338Row('lab',r,pid)).join("");
      }
    }

''')
sub('          $("#btnLabGeneralBio")?.addEventListener("click", ()=>{\n  selectedPatientId = null;\n  renderPatientHeader();\n  renderLAB();\n});','')
sub('    const pendingBoxBioPatient = $("#labPendingListBioPatient");','''    $("#btnLabGeneralBio")?.addEventListener("click", ()=>{selectedPatientId=null;renderMed()});
    const pendingBoxBioPatient = $("#labPendingListBioPatient");''')
block('    list.innerHTML = pending.map(x=>{','function renderLabGeneralResultsList()', '''    list.innerHTML = pending.map(x=>hc338Row('lab',x.request,x.patient.id,buildPatientDisplayName(x.patient),x)).join("");
  }
}
''',s.index('const list = $("#labGlobalList")'))
block('      reqList.innerHTML = pending.length ? pending.map(x=>',' : `<div class="muted"', '''      reqList.innerHTML = pending.length ? pending.map(x=>hc338Row('micro',x.request,x.patient.id,buildPatientDisplayName(x.patient),x,x.inProcess)).join("")''',s.index('const reqList = $("#microGlobalReqList")'))
block('      reqList.innerHTML = requests.length ? requests.map(r=>',' : `<div class="muted"', '''      reqList.innerHTML = requests.length ? requests.map(r=>hc338Row('micro',r,pid,'',null,getMicroRequestProcessInfo(cur,r.id).inProcess)).join("")''',s.index('const reqList = $("#microPatientReqList")'))
block('rows.map(x=>`<div class="moduleListItem imgRequestCard',' : `<div class="muted"',"""rows.map(x=>hc338Row('img',x.r,x.p.id,buildPatientDisplayName(x.p),x.info)).join("")""")
block('pending.map(r=>`<div class="moduleListItem imgRequestCard',' : `<div class="muted"',"""pending.map(r=>hc338Row('img',r,pid)).join("")""")
# Require an explicit time on newly scheduled orders. Never infer the start of a shift.
sub('wrap.style.display = sel.value === "fechaHora" ? "" : "none";','wrap.style.display = sel.value !== "urgente" ? "" : "none";')
sub('const scheduledAt = priority === "fechaHora" ?', 'const scheduledAt = priority !== "urgente" ?')
sub('if(priority === "fechaHora" && !scheduledAt)', 'if(priority !== "urgente" && !scheduledAt)')
for code,label in [('manana','mañana'),('tarde','tarde'),('noche','noche')]:
 a='if(req.priority === "'+code+'") return "Programado • Turno '+label+'"'
 sub(a,a+' + (req.scheduledAt?" · "+dmyhmFromISODateTime(req.scheduledAt):"")')
sub('if(req.priority === "programado") return "Programado";','if(req.priority === "programado") return "Programado"+(req.scheduledAt?" · "+dmyhmFromISODateTime(req.scheduledAt):"");')
sub('            <select id="microPriority">','            <select id="microPriority" aria-controls="microWhen">')
i=s.index('</select>',s.index('<select id="microPriority"'))+9
s=s[:i]+'''<div class="field" id="microWhen"><label for="microAt">Fecha y hora programada</label><input id="microAt" type="datetime-local"></div>'''+s[i:]
sub('  $("#btnSaveMicroReq")?.addEventListener("click", ()=>{','''  $("#microPriority")?.addEventListener("change",()=>{$("#microWhen").style.display=$("#microPriority").value==="urgente"?"none":""});
  $("#btnSaveMicroReq")?.addEventListener("click", ()=>{''')
sub('  const priority = ($("#microPriority")?.value || "programado").trim();','''  const priority = ($("#microPriority")?.value || "programado").trim();
  const scheduledAt=priority==="programado"?$("#microAt").value:"";
  if(priority==="programado"&&!scheduledAt)return alert("Indicá fecha y hora para la muestra.");''')
sub('id: uid("microreq"),','id: uid("microreq"),scheduledAt,')
sub('$("#imgReqDateField").style.display=["morning","afternoon","night"].includes(timing)?"":"none";','$("#imgReqDateField").style.display="none";')
sub('$("#imgReqDateTimeField").style.display=timing==="custom"?"":"none";','$("#imgReqDateTimeField").style.display=timing&&timing!=="urgent"?"":"none";')
block('    const scheduledDate=["morning","afternoon","night"].includes(timing)?', '    const req = { id:uid("imgreq")','''    const scheduledAt=timing==="urgent"?"":($("#imgReqScheduledAt")?.value||"");
    const scheduledDate=scheduledAt.slice(0,10);
    if(timing!=="urgent"&&!scheduledAt)return alert("Elegí fecha y hora para el estudio programado.");
''')

sub('  btnLabTabReq?.addEventListener("click", ()=> setLabBioTab("req"));','''  if(window.__hcV203LabBioTab==='res')setLabBioTab("res");
  btnLabTabReq?.addEventListener("click", ()=> setLabBioTab("req"));''')
sub('if(node.nodeType===Node.ELEMENT_NODE){\n         scan(node);','''if(node.nodeType===Node.ELEMENT_NODE){
         if(node.classList.contains('q338')||node.classList.contains('censoItem')&&!node.querySelector('button, textarea'))continue;
         scan(node);''')
sub("const obs=new MutationObserver(scheduleDecorate);\nobs.observe(document.body,{childList:true,subtree:true});",'const obs=new MutationObserver(records=>{\n  if(medTab!==\'ingreso\'&&medTab!==\'evolucion\')return;\n  if(records.some(r=>r.target.closest?.(\'#medIngreso,#medEvol\')&&!r.target.closest?.(\'[id^="hc278"]\')))scheduleDecorate();\n});\nobs.observe(document.body,{childList:true,subtree:true});')
for service,title in [('lab','Laboratorio'),('micro','Microbiología')]:
 label=service.capitalize()
 start=s.index('id="'+service+'PrintAreaFilter"')
 k=s.rindex('<div class="panelTitle">'+title+'</div>',0,start)
 j=s.index('<div class="labTopTabs">',start)
 select=s[s.index('<select id=',k):s.index('</select>',start)+9].replace('<select ','<select aria-label="Servicio a imprimir" ')
 s=s[:k]+f'''<div class="qFilters">{select}
 <button type="button" class="btn small" id="btnPrint{label}ReqByArea" data-hc320-icon="print" aria-label="Imprimir por servicio" title="Imprimir por servicio"><span>Por servicio</span></button>
 <button type="button" class="btn small" id="btnPrint{label}ReqGeneral" data-hc320-icon="print" aria-label="Imprimir todas" title="Imprimir todas"><span>Todas</span></button></div>
 '''+s[j:]
sub('<div class="labSectionTitle">Solicitudes</div>\n        <div id="labGlobalList">','<div id="labGlobalList">')
sub('<div class="labSectionTitle">Solicitudes</div>\n          <div id="microGlobalReqList">','<div id="microGlobalReqList">')
sub('<div class="panelTitle" style="margin-top:12px;">Catálogo de estudios</div>', '<details class="qCatalog"><summary>Catálogo de estudios</summary>')
sub('${escHTML(catalog.join(", "))}</div></div>', '${escHTML(catalog.join(", "))}</div></details></div>')
sub('if(!r.completed){\n        pending.push({','if(!r.completed&&!r.deletedAt){\n        pending.push({')
sub('const pendingRequests = (cur.labRequests || [])\n      .filter(r => !r.completed)', 'const pendingRequests = (cur.labRequests || [])\n      .filter(r => !r.completed&&!r.deletedAt)')
sub('if(proc.definitive) return; // si ya es definitivo','if(proc.definitive||r.deletedAt||r.completed) return; // si ya es definitivo')
sub('return !proc.definitive; // las definitivas','return !proc.definitive&&!r.deletedAt&&!r.completed; // las definitivas')
Path('index.html').write_bytes(s.encode())
Path('Hospitalito_v338.html').write_bytes(s.encode())
