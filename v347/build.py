import hashlib,json
from pathlib import Path
p=Path('v347')
raw=Path('Hospitalito_v346.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='be7f55b3a6793a94199d0172df8c354aee738346'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new):
 global s
 l=s.index(a);r=s.index(b,l);s=s[:l]+new+s[r:]
for a in ['Hospitalito v346 ·','const CURRENT_VERSION = 346;', "window.HC_DEMO_VERSION='v346';document.title='Hospitalito · Historia Clínica Digital · v346';"]:
 sub(a,a.replace('346','347'))

block("const EX_FIS_DEFAULT =", "function buildPrettyIngreso", 'const EX_FIS_DEFAULT = "";\n')
sub('EX_FIS_DEFAULT : "Normal."','EX_FIS_DEFAULT : ""')
sub('function bmiClass(bmiStr){\n  const v = parseFloat(bmiStr);','''function bmiCategory347(w,h,pid){
  const p=pid&&findPatient(pid);
  if(!p?.dob||!(Number(calcAge(p.dob))>=20)||!calcBMI(w,h))return "";
  return bmiClass(Number(String(w).replace(",","."))/(Number(String(h).replace(",","."))/100)**2);
}
function bmiClass(bmiStr){
  const v = Number(bmiStr);''')
sub('const imc = d.bmi ? `${d.bmi} (${bmiClass(d.bmi)})` : "—";','''const category=bmiCategory347(d.weightKg,d.heightCm,selectedPatientId);
  const imc = d.bmi ? d.bmi+(category?" ("+category+" · según valor sin redondear)":"") : "—";''')
sub('bmi ? bmiClass(bmi) :','bmi ? bmiCategory347($("#in_weightKg").value,$("#in_heightCm").value,pid) :')
sub('d.bmi?bmiClass(d.bmi):','d.bmi?bmiCategory347(d.weightKg,d.heightCm,pid):')
sub("function add(tool){tools.push({...tool,version:tool.version||'1'});}","""function add(tool){
  const raw=tool.calculate;
  tools.push({...tool,version:tool.version||'1',calculate(v){
    const values={...v};
    for(const f of tool.fields)if(f.type==='number'&&visible(f,values))values[f.id]=number(values,f.id,f.min,f.max,f.step===1);
    return raw.call(this,values);
  }});
 }""")
sub('if(meta.unidad === "U_h"){','if(meta.unidad === "U_h" || meta.unidad === "UI_h"){')
a=s.index('  const genericMin = Number(item?.genericProtocolMinApplied',s.index("function hcUpdateInfusionItemFromMlHour"))
b=s.index('  item.updatedAt',a)
bounds=s[a:b].replace('item.minRateMlH','limits.min').replace('item.maxRateMlH','limits.max')
s=s[:a]+s[b:]
s=s.replace('  item.doseValue = nextDose;', '''  const limits={};
'''+bounds+'''
  if(![genericMin,genericMax,limits.min,limits.max,Number(item.minRateMlH??0),Number(item.maxRateMlH??0)].every(x=>Number.isFinite(x)&&x>=0)
      ||(genericMin>0&&!limits.min)||(genericMax>0&&!limits.max))return false;
  const min=Math.max(limits.min,Number(item.minRateMlH||0));
  const max=Math.min(...[limits.max,Number(item.maxRateMlH||0),item.insulinProtocol?8:0].filter(x=>x>0));
  if(mlh<min||mlh>max)return false;
  item.minRateMlH=min;
  item.maxRateMlH=Number.isFinite(max)?max:0;
  item.doseValue = nextDose;''',1)
sub('const savedPrescriptionId = nextPrescription.id;', '''if(ivMode&&!isBolo){
          const hi=Number(nextPrescription.maxRateMlH),lo=Number(nextPrescription.minRateMlH),rate=Number(nextPrescription.rateMlH??nextPrescription.mlHour);
          if(![hi,lo,rate].every(Number.isFinite)||rate<=0||rate<lo||(hi>0&&rate>hi)||
             (!hi&&Number(genericProtocolEvalForSave?.maxDose??drug.rango?.maxima)>0))
             return alert("Revisá la velocidad y los límites de la infusión antes de guardar.");
        }
        const savedPrescriptionId = nextPrescription.id;''')
sub('!hcUpdateInfusionItemFromMlHour(item, meta, nextMlh)) return;', '!hcUpdateInfusionItemFromMlHour(item, meta, nextMlh)) return toast("No se pudo validar la velocidad o los límites de la infusión.");')
sub('if(nextMlh <= 0 || Math.abs(nextMlh - currentMlh) < 1e-9)', 'if(nextMlh <= 0 || (nextMlh-currentMlh)*direction<=0 || Math.abs(nextMlh - currentMlh) < 1e-9)')
sub('set("#pDx",guardiaOutcomeDetail(item)||item.reason||"");','set("#pDx","");')
sub('if(data.motivo||data.evolucion)evoluciones.push','if(data.evolucion?.trim()||(rerender&&data.motivo?.trim()&&!isGuardiaEpisode(record)))evoluciones.push')
sub('if($("#gArrivalAt")) $("#gArrivalAt").value=isoFromNow();','if($("#gArrivalAt")) $("#gArrivalAt").value="";')
sub('Fecha/Hora de llegada</label>', 'Llegada real · en blanco se confirma al guardar</label>')
sub('if(!data.triageLevel) return alert("Seleccioná el color de triage antes de recepcionar al paciente.");','''if(!editingGuardiaEpisodeId&&!confirm("Confirmá la llegada real: "+data.arrivalAt.replace("T"," ")+" · "+data.lastName+" · DNI "+data.dni))return;''')
sub('const event336={at:now,by:session?.username,level:data.triageLevel};','''data.triageLevel=normalizeGuardiaTriage(episode?.triageLevel||episode?.triageColor||episode?.triage||"");
  const event336={at:now,by:session?.username,level:data.triageLevel};''')
sub('if(previousTriage==="sin_clasificar"){','if(previousTriage==="sin_clasificar"&&data.triageLevel!==previousTriage){')
sub('episode.triageHistory=[event336];all.push(episode);','''for(const key of Object.keys(episode))if(/^triage(Assigned|Updated)/.test(key))delete episode[key];
    episode.triageHistory=[];all.push(episode);''')
sub('Seleccione el nivel de urgencia antes de recepcionar.','Derivá de inmediato al personal clínico para clasificar al paciente.')
sub('id="gTriageOptions"','id="gTriageOptions" style="display:none!important"')
sub('description:"Triage pendiente",rank:99','description:"Triage pendiente · avisar al equipo clínico",rank:99')
sub('<div class="ambSectionTitle">Nueva evolución de Guardia</div>','''<div class="ambSectionTitle">Nueva evolución de Guardia</div>
        ${getCurrentUser()?.role==="medico"?`<label>Clasificación clínica <select id="level347"><option value="">Seleccionar prioridad</option>${Object.values(GUARDIA_TRIAGE_LEVELS).filter(t=>t.key!=="sin_clasificar").map(t=>`<option value="${t.key}">${escHTML(t.label)}</option>`).join("")}</select></label><button type="button" class="btn" id="assign347">Registrar clasificación</button>`:""}''')
sub('$("#btnSaveGuardiaHistory")?.addEventListener','''$("#assign347")?.addEventListener("click",()=>{
    const level=$("#level347").value,me=getCurrentUser(),arr=getAppointments(),ep=arr.find(e=>e.id===item.id);
    if(me?.role!=="medico"||!ep||ep.patientId!==selectedPatientId||guardiaHasDestination(ep)||!level||normalizeGuardiaTriage(level)!==level)return toast("Revisá la atención y la prioridad.");
    const previous=guardiaTriageInfo(ep).key;
    if(previous!==triage.key||previous===level)return toast("Verificá la clasificación actual.");
    const reason=previous!=="sin_clasificar"?prompt("Motivo del cambio de prioridad"):"Primera clasificación";
    if(!reason?.trim())return;
    const at=isoNowLocalFull(),by=me.username;
    ep.triageHistory=[...(ep.triageHistory||[]),{at,by,level,previous,reason}];
    if(previous==="sin_clasificar")Object.assign(ep,{triageAssignedAt:at,triageAssignedBy:by,triageAssignedByName:me.name||by});
    Object.assign(ep,{triageLevel:level,triageUpdatedAt:at,triageUpdatedBy:by,triageUpdatedByName:me.name||by,updatedAt:at});
    setAppointments(arr);renderMedCenso();$("#assign347").disabled=true;toast("Clasificación registrada localmente. Verificá la sincronización.");
  });
  $("#btnSaveGuardiaHistory")?.addEventListener''')
sub('let moveFromBedId = null;', 'let moveFromBedId = null,origin347=null;')
sub('moveFromBedId = b.id;', 'moveFromBedId = b.id;origin347=adm.id;')
sub('  // destino libre: mover','''  const same=()=>getAdmissionByBedId(moveFromBedId)?.id===origin347 && (getAdmissionByBedId(b.id)?.id||null)===(adm?.id||null);
  const who=x=>{const p=findPatient(x.patientId);return p?buildPatientDisplayName(p)+" · DNI "+(p.dni||"sin verificar"):"Identidad sin verificar"};
  const label=id=>beds.find(x=>x.id===id)?.label||id;
  if(!same()||!confirm((adm?"INTERCAMBIO con "+who(adm):"Traslado a cama libre")+"\\\\n"+who(fromAdm)+"\\\\n"+label(moveFromBedId)+" → "+label(b.id))||!same()){
    moveFromBedId=null;renderAdmin();return toast("Movimiento cancelado. Verificá la ocupación.");
  }
  // destino libre: mover''')
sub('right.title = right.textContent;', '''if(p?.dni)right.prepend("…"+String(p.dni).slice(-4)+" · ");
      right.title = right.textContent;''')


block('/* Una fecha histórica elegida','/* Atendidos y ausentes','''let context347="",date347="";
function agenda347(){
 const today=apptTodayISO(),key=JSON.stringify([today,session?.username,session?.institutionId,typeof hc207Inst==="function"?hc207Inst():"",session?.startedAt]);
 const changed=context347!==key;
 if(changed){context347=key;date347=today}
 return changed
}
getConsultorioCensoDate=function(){agenda347();return date347};
maintainConsultorioDayRollover=function(){return agenda347()};
''')
sub('localStorage.setItem(LS.consultorioCensoDate, v);','agenda347();date347=v;')
sub('if(appt?.date) localStorage.setItem(LS.consultorioCensoDate, appt.date);','if(appt?.date){agenda347();date347=appt.date;}')
sub('Se muestran los turnos del día seleccionado.', '${getConsultorioCensoDate()===apptTodayISO()?"Hoy":"⚠ Viendo otra fecha"}')
sub('const occupied = doctorId ? arr.find(a =>','''const schedule347=doctorId?getDoctorSchedule(doctorId):null,day347=schedule347?.days?.[String(hcDateAtNoon(date).getDay())];
  const duration347=Math.max(5,Number(day347?.minutes)||30),start347=hcTimeMinutes(time);
  const occupied = doctorId ? arr.find(a =>''')
sub('String(a.time || "") === time &&\n    String(a.status || "turno")','''!isGuardiaEpisode(a) && start347<hcTimeMinutes(a.time)+(Number(a.durationMinutes)||duration347)&&hcTimeMinutes(a.time)<start347+duration347 &&
    String(a.status || "turno")''')
sub('const extra=hcV187CollectAdminExtra();','''let override347=existing?.scheduleException||null;
  if(doctorId&&(!existing||existing.date!==date||existing.time!==time||existing.doctorId!==doctorId)){
    override347=null;
    if(!day347?.active||schedule347.unavailableDates.includes(date)||start347<hcTimeMinutes(day347.start)||start347+duration347>hcTimeMinutes(day347.end)||(start347-hcTimeMinutes(day347.start))%duration347){
      const reason=prompt("Fuera de agenda. Motivo para autorizar el turno excepcional de "+duration347+" min");
      if(!reason?.trim())return HCReview.issue("apptTime","Elegí un turno disponible o justificá la excepción.");
      override347={by:me?.username,at:isoNowLocalFull(),reason:reason.trim()};
    }
  }
  const extra=hcV187CollectAdminExtra();''')
sub('...existing,...extra,patientId:patient.id,assignmentPending:!doctorId,','...existing,...extra,patientId:patient.id,assignmentPending:!doctorId,durationMinutes:duration347,scheduleException:override347,')
sub('if(!appointments.some(appt=>appt.time===time))slots.push({time});','if(!appointments.some(a=>minute<hcTimeMinutes(a.time)+(Number(a.durationMinutes)||duration)&&hcTimeMinutes(a.time)<minute+duration))slots.push({time});')
sub('const HC270_LABELS = {','''const HC270_LABELS = {
  createdBy:"Registrado por",createdByName:"Profesional",encounterType:"Tipo de atención",appointmentDate:"Fecha de atención",appointmentTime:"Hora de atención",''')
sub('const me=getCurrentUser(),date=getConsultorioCensoDate();','''if($("#medPanelTitle"))$("#medPanelTitle").textContent="Consultorios";
  const me=getCurrentUser(),date=getConsultorioCensoDate();''')
sub('escHTML(inst.line1||"Institución (configurar)")','escHTML(inst.line1&&inst.line1!=="Institución (configurar)"?inst.line1:session?.institutionName||"Institución sin membrete")')
sub('escHTML(inst.line2||"")}</div>\n    <div class="l3">${escHTML(inst.line3||"")}', 'escHTML(inst.line2==="Sede • Dirección"?"":inst.line2||"")}</div>\n    <div class="l3">${escHTML(inst.line3==="Teléfono • Email • Pie / notas"?"":inst.line3||"")}',3)
sub("${roleOpts(m?.role||'medico')}","""<option value="" ${active?'':'selected'} disabled>Elegí un rol</option>${roleOpts(active?m.role:'')}""")
block("try{for(const cb of rows){const id=cb.dataset.ai","$('#hc232AccessModal')?.remove();",'''try{
    const changes=[];
    for(const cb of rows){
      const id=cb.dataset.ai,role=cb.closest('.hcToggleRow').querySelector('select').value;
      const old=platformAdvanced.memberships?.find(x=>x.username===u&&x.institution_id===id);
      if(!cb.checked&&!old?.active||cb.checked&&old?.active&&role===old.role)continue;
      if(cb.checked&&!role)return alert('Elegí el rol para '+cb.parentNode.textContent.trim());
      changes.push({id,role:role||old.role,active:cb.checked,label:cb.parentNode.textContent.trim()});
    }
    if(!changes.length||!confirm('@'+u+'\\\\n'+changes.map(c=>c.label+' · '+(c.active?c.role:'Quitar acceso')).join('\\\\n')))return;
    for(const {id,role,active} of changes)await authReq('platformSetMembership',{token:token(),username:u,institutionId:id,role,active});
    ''')
block("${(j.census||[]).map(x=>","`;}catch(e){b.style.display",'''${Number.isInteger(j.occupied)?j.occupied+" camas ocupadas":"Censo sin confirmar"}''')
sub("const summary=[f.name.value,payload.serviceState",'''if(!c&&!confirm("Esta ficha crea un contrato e inicia el período de prueba el "+f.start.value+" por "+f.trial.value+" días. ¿Autorizar el inicio?"))return;
     const summary=[f.name.value,payload.serviceState''')
sub('label:"Cuenta y perfil",sub:"Datos personales y profesionales"','label:"Mi perfil",sub:""')
sub("n.id==='account'?{...n,sub:'Administración institucional'}:",'')
block('    if(currentSection==="account"){\n      const button=document.createElement','    document.getElementById("hcSettingsContent").scrollTop=0;', '''    setSettingsNav(currentSection!=="members"&&!narrowSettings.matches&&desktopVisible);
''')
sub('data-hc314-profile-page><h2>Perfil</h2>', 'data-hc314-profile-page>',2)
sub('''panel('Perfil','<button type="button" class="btn quick344">Menú de cuenta</button>'+window.HC314.profileRows''',"""panel('Mi perfil',window.HC314.profileRows""")
sub("el.querySelector('.quick344').onclick=()=>window.hc344Menu();",'')
sub('if(back) back.style.display = (v==="main") ? "none" : "inline-flex";','if(back) back.style.display = "inline-flex";')
sub('function accBack(){','function accBack(){\n  if(__accView==="main"){closeAccount();window.hcSettingsOpen("account");return;}')
sub("return esc(field.value || 'Sin cargar');","return esc(field.value || '');")
sub("if (!list) return;\n    const message = panel.querySelector('[data-hc314-message]');","if (!list) return;\n    window.social347?.mount(list,fields);\n    const message = panel.querySelector('[data-hc314-message]');")
sub('support:args=>call(\'support\',args),phone:',"support:args=>call('support',args),social:args=>current()?call('social',{...args,site:site()}):Promise.reject(Error('Sin vínculo.')),phone:")
sub("list.onclick=e=>{const b=e.target.closest('[data-peer]');if(b)choose(members[+b.dataset.peer])};","""list.onclick=e=>{const b=e.target.closest('[data-peer]');if(b){const m=members[+b.dataset.peer];if(e.target.closest('.av345'))return social347.view(m,role(m),site);choose(m)}};""")
sub("  loadPeople().then(()=>{\n   if(!isLive())return;", """  // No aceptar texto hasta fijar un destinatario. Respetar una elección manual durante la carga.
  form.inert=true;
  input.disabled=true;
  loadPeople().then(()=>{
   if(!isLive()||selected!==null)return;""")
sub("form.hidden=false;peer=m;selected=", "form.hidden=false;form.inert=false;input.disabled=false;peer=m;selected=")
sub("const add=q('.add345');","""const add=q('.add345');
   add.addEventListener('focusout',e=>{if(!add.contains(e.relatedTarget))setTimeout(()=>{if(!add.contains(document.activeElement))add.hidden=true},100)});
   root.addEventListener('pointerdown',e=>{if(!e.target.closest('.add345,[data-do=plus]'))add.hidden=true});""")
sub("if(opts.profile&&m.username!=='admin')return opts.profile(m);","return social347.view(m,role(m),site);")
sub("head.onclick=e=>{\n    const a=e.target","head.onclick=e=>{\n    if(m&&e.target.closest('.av345'))return social347.view(m,role(m),site);\n    const a=e.target")
sub("reply=txt.replace(",r"""const row=rows[+e.target.closest('[data-row]').dataset.row];
    const author=row?.mine?'Yo':row?.sender_name||row?.sender||peer?.name||'Mensaje';
    reply=(author+' · '+txt.replace(/^(?:›[^\\n]*\\n)+/,'')).replace(""".replace('\\\\n','\\n'))


sub("const drafts=new Map(),narrow=()=>root.clientWidth<680;", """const drafts=new Map(),narrow=()=>root.clientWidth<680;
  const seen347=new Set(),proof347=new Map();
  async function receipts347(rev,confirm){
   const ids=rows.filter(m=>m.id&&(seed?m.mine:m.sender_name==='ADMIN'&&!m.mine)).map(m=>m.id).slice(-100);
   if(!ids.length||selected!==''||!isLive())return;
   const fresh=ids.filter(k=>!seen347.has(k));
   if(!confirm&&!seed&&!fresh.length)return;
   try{
    const data=await social347.service({site,task:confirm?'confirm':seed?'status':'delivered',ids:confirm?[confirm]:ids});
    if(revision!==rev||!isLive())return;
    for(const r of data.receipts||[]){proof347.set(r.message,r);seen347.add(r.message)}
    draw(false)
   }catch{if(confirm&&isLive())status.textContent='Sin confirmación de lectura. Reintentá o usá el canal de contingencia.'}
  }
  function receipt347(m,i){
   if(selected!==''||!m.id)return '';
   const r=proof347.get(m.id);
   if(seed&&m.mine)return '<small>Enviado · '+(r?.received||0)+' entregados · '+(r?.confirmed||0)+' lecturas confirmadas</small>';
   if(!seed&&m.sender_name==='ADMIN'&&!m.mine)return r?.mine?'<small>Lectura confirmada</small>':'<button type="button" data-receipt="'+i+'">Confirmar lectura</button>';
   return ''
  }""")
sub('${E(body)}</div><footer>${icon(\\x27reply\\x27'.replace('\\x27',"'"),"""${E(body)}</div>${receipt347(m,i)}<footer>${icon('reply'""")
sub('log.onclick=async e=>{','''log.onclick=async e=>{
   const receipt=e.target.closest('[data-receipt]');if(receipt)return receipts347(revision,rows[+receipt.dataset.receipt].id);''')
sub("rows=result.messages||[];draw(post);status.textContent=''","rows=result.messages||[];draw(post);status.textContent='';if(!other)receipts347(rev)")
sub('<b>Chat general</b><small>${E(title)}</small>','<b>Chat general</b><small>Comunicados · ${E(title)}</small>')
sub('if(memberChat===selectedMember)return renderMemberChat(u);','if(memberChat===selectedMember&&session?.role!=="superadmin")return renderMemberChat(u);')
sub('if(chat){memberChat=chat.getAttribute','if(chat){if(session?.role==="superadmin")return toast("Hospitalito no participa en chats institucionales.");memberChat=chat.getAttribute')
sub('box.innerHTML=(map[id]||renderAccount)();','''box.innerHTML=(map[id]||renderAccount)();
    if(id==="members"&&session?.role==="superadmin"){
      box.querySelectorAll("[data-hcs-chat]").forEach(b=>b.remove());
      box.insertAdjacentHTML("afterbegin","<p>Hospitalito puede consultar el directorio. Los chats son exclusivos del equipo institucional.</p>")
    }''')

sub('return {remember,tabs,combine,reports,studyPicker,move,','return {remember,tabs,combine,reports,studyPicker,move,send,')
sub('tr.addEventListener("click", ()=>{\n  const all = getRegistry();','tr.addEventListener("click", async ()=>{\n  const all = getRegistry();')
block('  // destino libre: mover','tb.appendChild(tr);','''  const from=fromAdm.bedId;
  const moves=[{bucket:"registry",old:fromAdm,next:{...fromAdm,bedId:b.id}}];
  if(adm)moves.push({bucket:"registry",old:adm,next:{...adm,bedId:from}});
  moveFromBedId=null;
  $("#admHint").textContent="Esperando confirmación del movimiento…";
  try{
    await HCReview.send("bed347",moves);
    const current=getRegistry();
    for(const {old,next} of moves){
      const i=current.findIndex(x=>x.id===old.id);
      if(i<0||![HC336.stable(old),HC336.stable(next)].includes(HC336.stable(current[i])))throw Error("Censo modificado");
      current[i]=next;
    }
    if(hcBackendConfigured()){
      if(!window.hc336Cache("registry",current))throw Error("Revisá la copia local");
    }else setRegistry(current);
    renderAdmin();
    $("#admHint").textContent=hcBackendConfigured()?"Movimiento confirmado por el servidor.":"Solo en este equipo. Sin confirmación del servidor.";
  }catch{HCReview.notify("No se pudo verificar el traslado. Actualizá el censo antes de repetir.",true)}
});

''')
sub('shiftRequired=false;closeShift();refreshAccountShiftCard();','context347="";shiftRequired=false;closeShift();refreshAccountShiftCard();')
sub('function openFloatChat(type=\\x27global\\x27,peer=\\x27\\x27){'.replace('\\x27',"'"),"""function openFloatChat(type='global',peer=''){if(session?.role==='superadmin')return toast("Los chats son exclusivos del equipo institucional.");""")
sub("document.addEventListener('click',e=>{const account=e.target.closest(accountSelector);if(account){e.preventDefault();e.stopImmediatePropagation();", """let hold347=0,until347=0;
document.addEventListener('pointerdown',e=>{
 const account=e.target.closest(accountSelector);if(!account||e.pointerType==='mouse')return;
 clearTimeout(hold347);hold347=setTimeout(()=>{if(account.isConnected){openMenu(account);menuPinned=true;until347=Date.now()+1200}},520)
});
for(const type of ['pointerup','pointercancel','pointermove'])document.addEventListener(type,()=>clearTimeout(hold347));
document.addEventListener('contextmenu',e=>{if(e.target.closest(accountSelector))e.preventDefault()});
document.addEventListener('click',e=>{const account=e.target.closest(accountSelector);if(account){e.preventDefault();e.stopImmediatePropagation();
 if(Date.now()<until347){until347=0;return}""")
sub('''if(![genericMin,genericMax,limits.min,limits.max,''','''if((Number(item?.genericProtocol?.maxAdminRate)>0&&!adminBounds.max)||(Number(item?.genericProtocol?.minAdminRate)>0&&!adminBounds.min))return false;
  if(![genericMin,genericMax,limits.min,limits.max,''')
sub("if(!seed&&site)members.unshift", """if(site){
    try{
     const active=await social347.service({task:'directory',site});
     if(!isLive())return;
     if(Array.isArray(active?.pending)){
       const hidden=new Set(active.pending);
       members=members.filter(m=>!hidden.has(m.username));
       q('.tools345 small').firstChild.textContent='ACTIVOS · ';
       let pending=root.querySelector('.pending347');
       if(!pending){pending=document.createElement('small');pending.className='pending347';q('.list345').before(pending)}
       pending.textContent=hidden.size?'Activación pendiente · '+hidden.size+(seed?' · '+active.pending.join(', '):''):''
     }
    }catch{}
   }
   if(!seed&&site)members.unshift""")

sub('El titular recibirá un código para verificar su correo.', 'El titular recibirá un enlace para verificar su correo. Puede llegar en inglés.')
sub('const i=getInst(),logo=safeLogo(i.logoData)', '''const i={...getInst()};
 if(!i.line1||i.line1==="Institución (configurar)")i.line1=session?.institutionName||localStorage.getItem(LS.backendRegistryName)||"Membrete pendiente";
 if(i.line2==="Sede • Dirección")i.line2="";
 if(i.line3==="Teléfono • Email • Pie / notas")i.line3="";
 const logo=safeLogo(i.logoData)''')
sub('const selectedAppt=selectedPatientId?findConsultorioAppointmentForPatient(selectedPatientId):null;', '''if($("#medPanelTitle"))$("#medPanelTitle").textContent="Consultorios";
  const selectedAppt=selectedPatientId?findConsultorioAppointmentForPatient(selectedPatientId):null;''')
sub('function renderGuardiaMedicoUI(item){','''function renderGuardiaMedicoUI(item){
  const active347=document.querySelector("#medConsult [data-guard347]");
  const key347=JSON.stringify([session?.username,session?.institutionId,item?.patientId,item?.id]);
  const draft347=active347?.dataset.guard347===key347?{
    destination:$("#guardiaDestinationSelect")?.value||"",detail:$("#guardiaDestinationDetail")?.value||"",
    evolution:$("#amb_evolucion")?.value||"",reason:$("#amb_motivo")?.value
  }:null;''')
sub('if($("#guardiaDestinationDetail")) $("#guardiaDestinationDetail").value=guardiaOutcomeDetail(item);','''if($("#guardiaDestinationDetail")){
      $("#guardiaDestinationDetail").dataset.guard347=key347;
      $("#guardiaDestinationDetail").value=draft347?.detail??guardiaOutcomeDetail(item);
      if(draft347){
       $("#guardiaDestinationSelect").value=draft347.destination;
       $("#amb_evolucion").value=draft347.evolution;
       $("#amb_motivo").value=draft347.reason??motivoDefault;
      }
    }''')
sub('if(rerender){if(isGuardiaEpisode(record))renderGuardiaMedicoUI(record);','''if(rerender){if(isGuardiaEpisode(record)){
    if($("#amb_evolucion"))$("#amb_evolucion").value="";
    renderGuardiaMedicoUI(record);
  }''')
sub('Triage original: ${escHTML(triage.label)}', 'Clasificación: <span id="assigned347">${escHTML(triage.label)}</span>')
sub('setAppointments(arr);renderMedCenso();$("#assign347").disabled=true;', '''setAppointments(arr);renderMedCenso();if($("#assigned347"))$("#assigned347").textContent=guardiaTriageInfo(ep).label;
    if($("#assign347"))$("#assign347").disabled=true;''')

sub('$("#pAdmDate").value = isoFromNow();','$("#pAdmDate").value = "";',2)
sub('$("#pAdmDate").value=isoFromNow();','$("#pAdmDate").value="";')
sub('<label>Fecha/Hora ingreso</label>\n          <input id="pAdmDate"', '<label>Ingreso · en blanco se usa la hora de guardado</label>\n          <input id="pAdmDate"')
sub("function augmentMembersV232(){const list=", "function augmentMembersV232(){if(session?.role==='superadmin')return;const list=")
sub('Profesional de prueba<select>', 'Profesional de prueba · 30 min<select>')
sub('if(!editingGuardiaEpisodeId&&!confirm("Confirmá la llegada real:', 'if(new Date(data.arrivalAt).getTime()>Date.now())return alert("La hora de llegada no puede estar en el futuro.");\n  if(!editingGuardiaEpisodeId&&!confirm("Confirmá la llegada real:')
sub('const today=apptTodayISO(),key=JSON.stringify([today,session?.username,session?.institutionId,typeof hc207Inst==="function"?hc207Inst():"",session?.startedAt]);','''const today=apptTodayISO(),key=JSON.stringify([today,session?.username,session?.institutionId,typeof hc207Inst==="function"?hc207Inst():"",session?.startedAt]);
 if(session347!==session?.globalToken){context347="";session347=session?.globalToken}''')
sub('let context347="",date347="";','let context347="",date347="",session347;')
sub("if(button.dataset.hc323Icon||button.closest(", "if(button.id==='hc229ShiftSave'||button.dataset.hc323Icon||button.closest(")
sub('</body>\n</html>','<style id="layout347">\n'+(p/'layout.css').read_text()+'</style>\n<script>\n'+(p/'social.js').read_text()+'</script>\n</body>\n</html>')
for f in ['index.html','Hospitalito_v347.html']: Path(f).write_text(s)
Path('version.json').write_text('{"version":347}\n')
w=Path('service-worker.js');w.write_text(w.read_text().replace('v346','v347'))

