from pathlib import Path
import hashlib
p=Path("v339")
raw=Path("Hospitalito_v338.html").read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='88bccf44d6ef8ebe9166e152a760a144bb1e8c06'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new):
 global s
 l=s.index(a);r=s.index(b,l);s=s[:l]+new+s[r:]
sub("Hospitalito v338 ·","Hospitalito v339 ·")
sub("const CURRENT_VERSION = 338;","const CURRENT_VERSION = 339;")
sub("window.HC_DEMO_VERSION='v338';document.title='Hospitalito · Historia Clínica Digital · v338';","window.HC_DEMO_VERSION='v339';document.title='Hospitalito · Historia Clínica Digital · v339';")
block('function updateNutritionPrescription(', 'window.hc324StartNutritionEdit=', (p/'nutrition.js').read_text())
sub('window.hc324MountNutrition?.(root,pid,isMedico);','window.hc324MountNutrition?.(root,pid,isMedico,reqs);')
sub('window.hc324MountNutrition=(root,pid,canEdit)=>{','''window.hc324MountNutrition=(root,pid,canEdit,requests)=>{
  const seen=new Map(requests.map(r=>[String(r.id),JSON.stringify(r)]));
  const actor=session?.username,site=hc207Inst();
  const assertContext=()=>{
    if(window.hc280Locked||actor!==session?.username||site!==hc207Inst()||pid!==selectedPatientId||!root.isConnected)
      throw Error('Cambió la sesión o el paciente. Volvé a abrir Nutrición.');
    if(window.HC335?.blocked?.(pid))throw Error('Historia sin actualizar. Usá Reintentar antes de modificar una dieta.');
  };''')
sub("      commitNutrition(pid,{},button.dataset.nutStatus,next);","""      assertContext();
      const result=commitNutrition(pid,{},button.dataset.nutStatus,next,seen.get(button.dataset.nutStatus));""")
sub("      renderNUT();\n    }catch(error){toast(error.message);}","""      renderNUT();
      const box=q('.hc334NutStatus',root);if(box)box.textContent=result;
    }catch(error){feedback.textContent=error.message;toast(error.message);}""")
sub('      commitNutrition(pid,draft,root.dataset.hc324NutritionEdit);',"""      assertContext();
      const result=commitNutrition(pid,draft,root.dataset.hc324NutritionEdit,null,seen.get(root.dataset.hc324NutritionEdit));""")
sub("if(message)message.textContent='Solicitud guardada. Ya figura en Prescripciones.';","if(message)message.textContent=result;")
sub(".find(r=>r.id===savedEdit)?.timing==='now'", ".find(r=>String(r.id)===String(savedEdit))?.timing==='now'")
sub('const req=it.linkedModuleId&&cur.nutritionRequests?.find(r=>r.id===it.linkedModuleId);','const req=it.linkedModuleId&&cur.nutritionRequests?.find(r=>String(r.id)===String(it.linkedModuleId));')
sub('const status = item.active === false ? "Inactiva" : "Vigente";','const status = item.nutritionStatus==="paused"?"Pausada":item.nutritionStatus==="suspended"?"Suspendida":item.active === false ? "Inactiva" : "Vigente";')
block('async function hc221PullPatientClinical(pid,force=false){','try{window.hc221PullPatientClinical=',(p/'read.js').read_text())
sub("if(!res.ok||!j?.ok)throw new Error(j?.error||`Supabase clínico HTTP ${res.status}`);","""if(!res.ok||!j?.ok)throw new Error(j?.error||`Supabase clínico HTTP ${res.status}`);
    if(!Array.isArray(j.rows)||String(j.patientId)!==String(pid)||j.rows.some(row=>{
      const [id,field]=hc207ParseRID(row?.record_id);
      return row?.bucket!=='clinical'||String(row.institution_id)!==String(inst)||id!==String(pid)||!fields.includes(field);
    }))throw Error('Respuesta clínica sin validar.');""")
sub('const timer=setTimeout(()=>ctl.abort(),alternate?14500:9000);','const timer=setTimeout(()=>ctl.abort(),15000);')
sub('const res=await fetch(alternate?HC221_PATIENT_SYNC_URL.split(\'?\')[0]:HC221_PATIENT_SYNC_URL,','const res=await fetch(alternate?HC221_PATIENT_SYNC_URL:HC221_PATIENT_SYNC_URL.split(\'?\')[0],')
sub('if(!/AbortError|Failed to fetch|PGRST00|52[234]|50[0234]|timeout|statement timeout|sesión de sincronización|respuesta clínica dirigida inválida/i.test(String(err)))throw err;',"""if(!navigator.onLine||/statement timeout|57014|429/i.test(String(err))||
          !/Failed to fetch|PGRST00|52[234]|50[0234]|sesión de sincronización|respuesta clínica dirigida inválida/i.test(String(err)))throw err;""")
sub('body:JSON.stringify({institutionId:hc207InstitutionId,syncToken:token,patientId:pid,fields,after})','body:JSON.stringify({institutionId:inst,syncToken:token,patientId:pid,fields,after})')
sub('if(clinical){\n    const cacheClinical=', 'if(clinical&&changed){\n    const cacheClinical=')
sub('return !!(hc207DirtyClinical.has(pid)&&set?.has(field)) ||','return !!(hc207DirtyClinical.has(pid)&&set?.has(field)) || (parallelRead&&!!hc279InFlight?.snapshot?.fieldMap.get(pid)?.has(field)) ||')
sub('function hc215IncomingConflictsWithFreshLocal(r){','function hc215IncomingConflictsWithFreshLocal(r,parallelRead){')
sub('function hc215ApplyIncoming(rows){','function hc215ApplyIncoming(rows,parallelRead=true){')
sub('const freshLocal=hc215IncomingConflictsWithFreshLocal(r);','const freshLocal=hc215IncomingConflictsWithFreshLocal(r,parallelRead);')
sub('if(hc215ApplyIncoming(rows))applied=true;','if(hc215ApplyIncoming(rows,false))applied=true;')
sub('const fields=new Set(["prescripciones","ingresoFull","ingresosPrev","clinicalMedia","signosVitales","balances","balanceDetalles"]);','const fields=new Set(["prescripciones","nutritionRequests","ingresoFull","ingresosPrev","clinicalMedia","signosVitales","balances","balanceDetalles"]);')
sub('let changed=false,failed=false;\n    for(let i=0;i<ids.length;i+=2){','''let changed=false,failed=false;
    const retryOnly=hc339WarmMisses?.scope===JSON.stringify([warmActor,warmInst])?hc339WarmMisses.missing:null;
    const missing=new Set();
    const work=retryOnly?ids.filter(pid=>retryOnly.has(pid)):ids;
    for(let i=0;i<work.length;i+=2){''')
sub('const batch=ids.slice(i,i+2);','const batch=work.slice(i,i+2);')
sub('try{return await hc221PatientReq(pid,fields);}catch(e){console.warn("v276 warm patient",pid,e);return null;}','''try{
          if(String(selectedPatientId)===pid&&fields.every(f=>hc221PatientFields().includes(f))){
            const running=reads339.get(JSON.stringify([warmActor,warmInst,pid,hc221PatientFields()]));
            if(running)return (await running)?{rows:[]}:null;
          }
          return await hc221PatientReq(pid,fields);
        }catch(e){return null;}''')
sub('if(results.every(x=>!x)){failed=true;break}\n      results.forEach(r=>{\n        if(!r){failed=true;return;}', '''if(results.every(x=>!x)){failed=true;work.slice(i).forEach(pid=>missing.add(pid));break}
      results.forEach((r,j)=>{
        if(!r){missing.add(batch[j]);failed=true;return;}''')
sub('if(rows.length&&!hc221LastApplyPersistOk)failed=true;', 'if(rows.length&&!hc221LastApplyPersistOk){failed=true;missing.add(batch[j]);}')
sub('    hc229ClinicalPending=failed;', '''    hc339WarmMisses=failed?{scope:JSON.stringify([warmActor,warmInst]),missing}:null;
    hc229ClinicalPending=failed;''')
sub('async function hc229WarmActiveClinical(){','let hc339WarmMisses=null;\nasync function hc229WarmActiveClinical(){')
sub('if(coreOnly){\n      setTimeout(()=>{try{hc229WarmActiveClinical();','if(coreOnly){\n      hc339WarmMisses=null;hc229ClinicalPending=true;\n      setTimeout(()=>{try{hc229WarmActiveClinical();')
sub('hc229WarmRetryTimer=setTimeout(()=>hc229WarmActiveClinical(),10000);','hc229WarmRetryTimer=setTimeout(()=>hc229WarmActiveClinical(),18000+Math.random()*3000);',2)
sub("b.onclick=()=>window.hc215SyncCycle?.(false);","b.onclick=()=>window.hc339RetryBoth?.();")
sub('window.hc207Inst=hc207Inst;window.hc335Retry=()=>hc215SyncCycle(false);','''window.hc207Inst=hc207Inst;window.hc335Retry=()=>hc215SyncCycle(false);
  let retry339;
  window.hc339RetryBoth=()=>{
    if(retry339)return retry339;
    const actor=hc279ActorKey(),inst=hc207Inst(),pid=String(selectedPatientId||"");
    retry339=(async()=>{
      if(window.hc280Locked||!session||!navigator.onLine)return false;
      if(!hc207Connected){if(!hc207Booting)await hc207Connect(inst);}
      else await hc215SyncCycle(false);
      if(!hc207Connected||actor!==hc279ActorKey()||inst!==hc207Inst()||window.hc280Locked)return false;
      if(hc229ClinicalPending&&!hc229Warming&&hc339WarmMisses){
        clearTimeout(hc229WarmRetryTimer);setTimeout(()=>{if(actor===hc279ActorKey()&&inst===hc207Inst())hc229WarmActiveClinical()},300);
      }
      if(pid&&pid===String(selectedPatientId))return hc221PullPatientClinical(pid,true);
      return !hc281CarePending();
    })().finally(()=>{retry339=null});
    return retry339;
  };''')
sub("try{await window.hc335Retry();if(selectedPatientId)await hc221PullPatientClinical(selectedPatientId,true)}","try{await window.hc339RetryBoth()}")
sub('let actor,failed=false,pending=new Set();\n HC335.warn=(pid,clear=false)=>{','''let actor,failed=false,pending=new Map();
 HC335.blocked=pid=>actor===scope339()&&pending.has(String(pid));
 const scope339=()=>String(session?.username)+'|'+hc207Inst()+'|'+String(session?.role)+'|'+String(localStorage.getItem(LS.globalAuthToken)||'').slice(-12);
 HC335.warn=(pid,clear=false,reason='failed')=>{''')
sub("const who=String(session?.username)+'|'+hc207Inst();","const who=scope339();")
sub('clear?pending.delete(String(pid)):pending.add(String(pid));','clear?pending.delete(String(pid)):pending.set(String(pid),reason);')
sub("el.firstElementChild.textContent=need?'No se pudo actualizar esta historia. Verificá los datos antes de indicar.':'Sincronización pendiente. Los datos pueden estar desactualizados en este u otros equipos.';", """const label={slow:'Actualizando la historia…',offline:'Sin conexión. Historia sin verificar.',timeout:'El servidor tardó demasiado en actualizar esta historia.',local:'El equipo no pudo guardar la actualización.'};
   el.firstElementChild.textContent=need?(label[pending.get(String(selectedPatientId))]||'No se pudo actualizar esta historia.')+' Verificá los datos antes de indicar.':'Sincronización pendiente. Los datos pueden estar desactualizados en este u otros equipos.';""")
sub("const ok=!!ack&&navigator.onLine;", """const needs=!!window.HC335?.blocked?.(typeof selectedPatientId!=='undefined'?selectedPatientId:'');
 const ok=!!ack&&navigator.onLine&&!needs;""")
sub("if(ack&&navigator.onLine)last={at:new Date(),site};","if(ack&&navigator.onLine&&!window.HC335?.blocked?.(typeof selectedPatientId!=='undefined'?selectedPatientId:''))last={at:new Date(),site};")
sub("?'Sin conexión':ok?'En línea':/sin enviar", "?'Sin conexión':needs?'Historia sin verificar':ok?'En línea':/sin enviar")
sub('const need=pending.has(String(selectedPatientId));',"""const need=pending.has(String(selectedPatientId));
   if(need&&document.getElementById('sync337')?.dataset.ok==='true')window.HC337.state('pendiente','warn');""")
sub('if(!hc281CarePending())window.HC335?.warn(null,true);','''if(!hc281CarePending()&&!hasMore&&!hc229ClinicalPending)window.HC335?.warn(null,true);''')
sub("const r=await hc207Req(\"sync\",{afterSeq:hc214LastServerSeq,rows:first?outgoing:[],limit:120,lane:\"care\"});",'''const r=await hc207Req("sync",{afterSeq:hc214LastServerSeq,rows:first?outgoing:[],limit:120,lane:"care"});
      if(!Array.isArray(r.rows))throw Error("Falta la respuesta de sincronización.");''')
sub('</body>\n</html>\n','''<style id="hc339-mobile">
body:has(#sync337) #note336{bottom:calc(68px + env(safe-area-inset-bottom))}
@media(max-width:640px){
 #sync335{display:flex;align-items:center;gap:8px;line-height:1.35}
 #sync335 .btn{flex:none}
 #sync337{max-width:calc(100vw - 12px);bottom:calc(5px + env(safe-area-inset-bottom));white-space:normal;line-height:1.3;min-height:34px}
 #medNutricion{padding-bottom:calc(70px + env(safe-area-inset-bottom))}
 #medNutricion .hc324NutritionActions[open]{flex:1 0 100%;min-width:0}
 #medNutricion .hc324NutritionActions[open] summary{float:right;margin-left:4px}
 #medNutricion .hc324Actions{gap:4px}
 #medNutricion .hc324Actions .btn{flex:1 0 auto;padding:5px 6px!important;margin:0}
}
</style>
</body>
</html>
''')
Path("index.html").write_bytes(s.encode())
Path("Hospitalito_v339.html").write_bytes(s.encode())
