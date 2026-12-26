from pathlib import Path
import hashlib
p=Path('v340')
raw=Path('Hospitalito_v339.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='ffe9f111201030db2f8c0f4e331668f1c6788239'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new):
 global s
 l=s.index(a);r=s.index(b,l);s=s[:l]+new+s[r:]
sub("Hospitalito v339 ·","Hospitalito v340 ·")
sub("const CURRENT_VERSION = 339;","const CURRENT_VERSION = 340;")
sub("window.HC_DEMO_VERSION='v339';document.title='Hospitalito · Historia Clínica Digital · v339';","window.HC_DEMO_VERSION='v340';document.title='Hospitalito · Historia Clínica Digital · v340';")
sub('function hc286IsDiet(item)',(p/'nutrition.js').read_text()+'function hc286IsDiet(item)')
sub("const nutritionState=request=>request.status==='suspended'||request.suspendedAt?'suspended':request.status==='paused'||request.active===false?'paused':'active';","const nutritionState=hc340State;")
sub('const visibleItems = isCurrentPlanView ? items.filter(it => !hcIsTerminalPrescriptionItem(it)) : items;', 'const visibleItems = isCurrentPlanView ? hc340Current(cur,items.filter(it => !hcIsTerminalPrescriptionItem(it)),isMedico) : items;')
sub('function buildPrescriptionIndicationsHTML(allItems, {historicalView = false} = {})','function buildPrescriptionIndicationsHTML(allItems, {historicalView = false,record=null} = {})')
sub('${buildPrescriptionIndicationsHTML(visibleItems, { historicalView: !isCurrentPlanView })}', '''${isCurrentPlanView?hc340Review(cur):""}
    ${buildPrescriptionIndicationsHTML(visibleItems, { historicalView: !isCurrentPlanView,record:cur })}''')
sub('      const description = hc286IsDiet(item) ? hc286DietText(item,selectedPatientId) : raw;\n      const kind = window.hc323NutritionKind(item,description);', '''      const link=historicalView?null:hc340Link(record,item);
      const description=link?.request?window.hc340NutritionText(link.request):hc286IsDiet(item)?hc286DietText(item,selectedPatientId):raw;
      const kind=link?.request?({'Vía oral':'plate','Nutrición enteral':'enteral','Nutrición parenteral':'parenteral'}[link.request.type]||window.hc323NutritionKind(item,description)):window.hc323NutritionKind(item,description);''')
sub('const status = item.nutritionStatus==="paused"?','const status = link?.state==="paused"||item.nutritionStatus==="paused"?')
sub('${item.active === false ? `<span class="hc325IndicationState">','${item.active === false||link?.state==="paused" ? `<span class="hc325IndicationState">')
sub('function nutritionText(request){','window.hc340NutritionText=nutritionText;\nfunction nutritionText(request){')
sub('      const req=it.linkedModuleId&&cur.nutritionRequests?.find(r=>String(r.id)===String(it.linkedModuleId));',"""      const link=hc340Link(cur,it);
      if(link)return link.state==='active';
      const req=it.linkedModuleId&&cur.nutritionRequests?.find(r=>String(r.id)===String(it.linkedModuleId));""")
sub('const items = hcItemsForSelectedPatient();\n    const inf =','const items = hc340Current(getClinical()?.[selectedPatientId],hcItemsForSelectedPatient());\n    const inf =')
sub('return hcNursePrescriptionTasks(items).length > 0;', 'return hcNursePrescriptionTasks(hc340Current(cur,items)).length > 0;',2)
sub('const pending = hcNursePrescriptionTasks(getClinical()?.[p.id]?.prescripciones?.infusionesContinuas || []);','const rec340=getClinical()?.[p.id]; const pending = hcNursePrescriptionTasks(hc340Current(rec340,rec340?.prescripciones?.infusionesContinuas || []));')
sub('for(const t of hcNursePrescriptionTasks(items)){const item=','for(const t of hcNursePrescriptionTasks(hc340Current(cl[pid],items))){const item=')
sub('  window.hc324MountNutrition?.(root,pid,isMedico,reqs);','''  root.insertAdjacentHTML('afterbegin',hc340Review(cur));
  window.hc324MountNutrition?.(root,pid,isMedico,reqs);''')
block('      const item = list.find(x => x.id === id && hcIsFreeTextPrescriptionItem(x));','      root.dataset.prPanelOpen = "";',"""      const item = list.find(x => String(x.id)===id && hcIsFreeTextPrescriptionItem(x));
      if(!item||String(pid)!==String(selectedPatientId))return;
      const fresh=getClinical()[pid];
      const live=fresh?.prescripciones?.infusionesContinuas?.find(x=>String(x.id)===id);
      const link=hc340Link(fresh,live);
      if(!live||hcIsDeletedPrescriptionItem(live)||hcIsTerminalPrescriptionItem(live)||
        JSON.stringify(item)!==JSON.stringify(live)||link&& !['active','paused'].includes(link.state)){
        renderPrescripciones();toast('La indicación cambió. Revisá el plan actualizado.');return;
      }
      if(link){
        const target=document.getElementById('medNutricion');
        if(!target||!window.hc340CanSwitch(target,pid,link.request.id))return;
        medTab='nutricion';renderMed();
        if(!window.hc324StartNutritionEdit?.(target,pid,link.request.id)){
          toast('La solicitud ya no está disponible para editar. Revisá su estado.');return;
        }
        target.querySelector('#nutType')?.scrollIntoView({block:'center'});
        return;
      }
""")
sub('reqs = cur.nutritionRequests.filter(x=>!x.deletedAt)', 'reqs = cur.nutritionRequests.filter(x=>x&&!x.deletedAt&&!x.deleted)')
sub('    const reqs = Array.isArray(cur.nutritionRequests) ? cur.nutritionRequests.filter(x=>!x.deletedAt) : [];','    const reqs = Array.isArray(cur.nutritionRequests) ? cur.nutritionRequests.filter(x=>x&&hc340State(x)!=="suspended") : [];')
sub('<b>${hcSafe(r.type || "Nutrición")}</b> ${r.rateMlH','<b>${hcSafe(r.type || "Nutrición")}</b> ${hc340State(r)==="paused"?" · Pausada":""} ${r.rateMlH')
sub('window.hc324StartNutritionEdit=(root,pid,id)=>{',"""window.hc340CanSwitch=(root,pid,id)=>{
  if(!root||String(pid)!==String(selectedPatientId))return false;
  if(root.hc340Dirty&&root.dataset.hc324NutritionPatient===String(pid)){
    if(root.dataset.hc324NutritionEdit===String(id)){toast('Ya estás editando esta solicitud en Nutrición.');return false}
    if(!confirm('¿Descartar los cambios sin guardar para editar otra solicitud?'))return false;
  }
  root.hc340Dirty=false;
  hc264ClearRequestDraft(root,'nut',pid);
  return true;
};
window.hc324StartNutritionEdit=(root,pid,id)=>{""")
sub('  root.dataset.hc324NutritionEdit=id;',"""  root.dataset.hc324NutritionEdit=id;
  root.hc340Original=JSON.stringify(request);
  q('.labSectionTitle',root).textContent='Editar · '+request.type;
  q('#nutType',root).disabled=true;""")
sub("  const savedEdit=root.dataset.hc324NutritionEdit;", """  const sameOwner=root.dataset.hc324NutritionPatient===String(pid)&&root.hc340Actor===actor&&root.hc340Site===site;
  if(!sameOwner){
    delete root.dataset.hc324NutritionEdit;root.hc340Dirty=false;root.hc340Original=null;
  }
  root.hc340Actor=actor;root.hc340Site=site;root.dataset.hc324NutritionPatient=String(pid);
  const savedEdit=root.dataset.hc324NutritionEdit;
  const type=q('#nutType',root);
  const mark=()=>root.hc340Dirty=true;
  for(const input of root.querySelectorAll('#nutType,#nutRate,#nutVolume,#nutNote,#nutReqTiming,#nutReqDate,#nutReqAt,[data-nut-feature],.hc306Meal input')){
    input.addEventListener('input',mark);input.addEventListener('change',mark);
  }
  type.addEventListener('change',()=>{
    if(type.disabled)return;
    const oral=type.value==='Vía oral';
    for(const check of root.querySelectorAll('[data-hc306-meal]'))check.checked=oral&&Number(check.dataset.hc306Meal)<4;
    if(oral){q('#nutRate',root).value='';}
  });
  const original=root.hc340Original;
  if(savedEdit&&original!==seen.get(savedEdit)){
    delete root.dataset.hc324NutritionEdit;root.hc340Dirty=false;
    hc264RequestDrafts.delete(hc264RequestDraftKey('nut',pid));
    save.disabled=true;cancel.hidden=false;
    cancel.textContent='Volver a cargar Nutrición';
    q('.labSectionTitle',root).textContent='La solicitud cambió. Volvé a cargarla antes de editar.';
  }""")
sub('  if(savedEdit&&!(root.dataset.hc324NutritionPatient===String(pid)&&window.hc324StartNutritionEdit(root,pid,savedEdit)))delete root.dataset.hc324NutritionEdit;',"""  if(savedEdit&&!save.disabled&&!window.hc324StartNutritionEdit(root,pid,savedEdit))delete root.dataset.hc324NutritionEdit;""")
sub("button.onclick=()=>window.hc324StartNutritionEdit(root,pid,button.dataset.nutEdit);","""button.onclick=()=>{
    if(!window.hc340CanSwitch(root,pid,button.dataset.nutEdit))return;
    if(!window.hc324StartNutritionEdit(root,pid,button.dataset.nutEdit)){renderNUT();toast('Revisá la solicitud actualizada.');return}
    type.scrollIntoView({block:'center'});
  };""")
sub('  cancel.onclick=()=>{delete root.dataset.hc324NutritionEdit;', '  cancel.onclick=()=>{root.hc340Dirty=false;delete root.dataset.hc324NutritionEdit;')
sub('      delete root.dataset.hc324NutritionEdit;\n      hc264ClearRequestDraft', '      delete root.dataset.hc324NutritionEdit;root.hc340Dirty=false;\n      hc264ClearRequestDraft')
sub('      if(root.dataset.hc324NutritionEdit===button.dataset.nutStatus)delete root.dataset.hc324NutritionEdit;',"""      if(root.dataset.hc324NutritionEdit===button.dataset.nutStatus){
        delete root.dataset.hc324NutritionEdit;root.hc340Dirty=false;hc264ClearRequestDraft(root,'nut',pid);
      }""")
sub('if(previous)cur.nutritionRequests[cur.nutritionRequests.indexOf(previous)]=request;',"""if(previous&&updateRoute(previous,request))throw Error('Para indicar otra vía, guardá una solicitud nueva.');
  if(!requestedState)request.selectionVersion340=now;
  if(previous)cur.nutritionRequests[cur.nutritionRequests.indexOf(previous)]=request;""".replace('updateRoute(previous,request)','previous.type!==request.type'))
sub("    if(!priority.value){\n        feedback.textContent=", """    if(!NUTRITION_TYPES.includes(type.value))throw Error('Verificá el tipo de nutrición.');
      if(!priority.value){
        feedback.textContent=""")
sub("const timing=priority.value==='now'?{priority:'scheduled'","""const edited=requests.find(r=>String(r.id)===root.dataset.hc324NutritionEdit);
      const timing=priority.value==='now'&&edited?.timing==='now'?{priority:edited.priority,timing:'now',scheduledDate:edited.scheduledDate,scheduledAt:edited.scheduledAt}:priority.value==='now'?{priority:'scheduled'""")
sub('  item.nutritionStatus=state;',"""  item.nutritionType=request.type;
  item.nutritionStatus=state;""")
sub('return String(hc207Inst())+"::"+String(pid)+"::"+module;',"""return JSON.stringify([hc207Inst(),session?.username,session?.role,String(pid),module]);""")
sub('        if(values.length)hc264RequestDrafts.set(previous,values);',"""        if(module==='nut'&&root.dataset.hc324NutritionEdit&&previous!==hc264RequestDraftKey(module,pid))hc264RequestDrafts.delete(previous);
        else if(values.length)hc264RequestDrafts.set(previous,values);""")
sub('if(date)date.closest(".field").hidden=!timing?.value||timing.value==="urgent";','if(date)date.closest(".field").hidden=!timing?.value||timing.value==="urgent"||timing.value==="now";')
sub("last.at.toLocaleTimeString('es-AR')","last.at.toLocaleTimeString('es-AR',{hourCycle:'h23'})")
sub('<style id="hc339-mobile">','''<style id="hc339-mobile">
.hc340Review{border:1px solid #bb7414;border-radius:8px;margin:6px 0;padding:9px;background:#fff1cc;color:#593106;overflow-wrap:anywhere}
.hc340Review p{margin:4px 0}
.hc340Review .btn{margin-top:6px}
#medNutricion #nutType:disabled{opacity:1}
#medNutricion #nutType:disabled:focus{outline:none}
#medNutricion .hc334NutStatus{overflow-wrap:anywhere}
@media(max-width:540px){
 body #appMed #medPanel #medPres .hc323NutritionRow .hc325NutritionDetails{display:grid!important;grid-template-columns:24px minmax(0,1fr)!important;row-gap:3px!important;column-gap:6px!important}
 body #appMed #medPanel #medPres .hc325NutritionDetails :is(strong,.hc325NutritionDescription,.hc325IndicationState,.hc325RxAck){grid-column:2;white-space:normal!important;overflow-wrap:break-word}
}
''')
sub('async function hc207Fetch(body,timeoutMs=12000){', (p/'wire.js').read_text()+'''
async function hc207Fetch(body,timeoutMs=12000){
  const actor340=hc279ActorKey(),scope340=hc207Inst();
  const payload340=await hc340Wire(body);
  if(body.action==="sync"&&(window.hc280Locked||actor340!==hc279ActorKey()||scope340!==hc207Inst()))throw Error("Cambió la sesión durante el envío.");
''')
sub('body:JSON.stringify(body||{}),signal:ctl.signal,cache:"no-store"','body:payload340,signal:ctl.signal,cache:"no-store"')
sub('    if(!r.ok||!j?.ok)throw new Error(j?.error||`Supabase HTTP ${r.status}`);','''    if(!r.ok||!j?.ok){
      if(body.action==="sync"&&gzip340&&/Acción no reconocida/i.test(String(j?.error)))gzip340=false;
      throw new Error(j?.error||`Supabase HTTP ${r.status}`);
    }
    if(body.action==="pull"||body.action==="sync")gzip340=j.gzip340===true;''')
# Version the RX render signature by the exact persisted clinical string. No stringification of all histories.
block('function signature(root){const cl=getClinical();','renderPrescripciones=window.renderPrescripciones=function(){',"""let raw340=null,revision340=0;
function signature(root){
 const raw=localStorage.getItem(LS.clinical);
 if(raw!==raw340){raw340=raw;revision340++}
 return JSON.stringify([actor(),session?.role,hc207Inst(),selectedPatientId,q('#medAreaFilter')?.value,root.dataset,revision340,
    selectedPatientId?findPatient(selectedPatientId):getRegistry(),localStorage.getItem(LS.pharmacyDrugs),hcCurrentMedicationPlanDate()]);
}
""")
sub('let raw340=null,revision340=0;',"""let raw340=null,revision340=0;
window.addEventListener('pagehide',()=>{raw340=null;revision340++});""")
sub('      items: hcClonePrescriptionData(liveItems)','      items: JSON.parse(liveJSON)')
sub('    const resident=()=>{const data=hc207Local("clinical")?.[pid];return data?JSON.stringify(fields.map(k=>data[k])):""};',"""    const resident=()=>localStorage.getItem(LS.clinical)||"";""")
sub('        if(pid)hc221PullPatientClinical(pid,true);\n      },90);',"""        const key=JSON.stringify([hc279ActorKey(),hc207Inst(),pid,hc221PatientFields()]);
        if(pid&&(!resident336||resident336.key!==key||resident336.raw!==localStorage.getItem(LS.clinical)||
           window.HC335?.blocked?.(pid)||Date.now()-(hc221PatientLastPull.get(key)||0)>=2000))hc221PullPatientClinical(pid,true);
      },90);""")
sub('  root.hc340Original=JSON.stringify(request);','  root.dataset.hc264DraftReset="";root.hc340Original=JSON.stringify(request);')
sub('    if(root.dataset.hc324NutritionEdit===String(id)){toast(\'Ya estás editando esta solicitud en Nutrición.\');return false}',"""    if(root.dataset.hc324NutritionEdit===String(id)){if(medTab!=='nutricion'){medTab='nutricion';renderMed()}root.querySelector('#nutType')?.scrollIntoView({block:'center'});return false}""")
sub('grid-template-columns:24px minmax(0,1fr)!important;row-gap:3px!important;column-gap:6px!important','grid-template-columns:minmax(0,1fr)!important;row-gap:3px!important;column-gap:0!important')
sub('grid-column:2;white-space:normal!important;overflow-wrap:break-word}', 'grid-column:1;white-space:normal!important;overflow-wrap:break-word}')
sub(" const site=localStorage.getItem('hc.globalAuth.currentInstitution.v180');", """ const censo=document.getElementById('hcMobileCensoBtn');
 const dock=censo?.closest('.hc321MainActions');
 const host=dock&&matchMedia('(max-width:760px)').matches&&censo.getClientRects().length?dock:document.body;
 if(b.parentNode!==host)host.appendChild(b);
 const site=localStorage.getItem('hc.globalAuth.currentInstitution.v180');""")
sub('body:has(#sync337) #note336{bottom:calc(68px + env(safe-area-inset-bottom))}',"""body:has(>#sync337) #note336{bottom:calc(68px + env(safe-area-inset-bottom))}
@media(max-width:760px){
 body .hc304Mainbar .hc321MainActions #sync337{position:static!important;flex:1 1 140px!important;min-width:0!important;max-width:100%!important;min-height:36px!important;padding:4px 6px!important;font:600 11px/1.3 system-ui!important;white-space:normal!important;background:#682b0b!important;color:white!important;-webkit-text-fill-color:white!important}
 body .hc304Mainbar .hc321MainActions #sync337[data-ok=true]{background:#075656!important}
}""")
sub('const items = hc334ActiveOrders(cur,servicePlanDate);', '''const items = hc334ActiveOrders(cur,servicePlanDate).map(item=>{
        const link=hc340Link(cur,item);
        return link?.state==='active'?{...item,text:window.hc340NutritionText(link.request)}:item;
      });''')
sub('title:"Indicación libre",\n          detail:String(it.text', 'title:hc340Diet(it)?"Nutrición":"Indicación libre",\n          detail:String(it.text')
Path('index.html').write_bytes(s.encode())
Path('Hospitalito_v340.html').write_bytes(s.encode())
