// Keep the cursor per actor, installation, patient and field set. A concurrent
// reader can join the same request, but must not receive success for other fields.
const reads339=new Map();
function hc221PullPatientClinical(pid,force=false){
  pid=String(pid||'').trim();
  if(!pid||window.hc280Locked||!hc207Connected)return Promise.resolve(false);
  const fields=hc221PatientFields(),actor=hc279ActorKey(),site=hc207Inst();
  const key=JSON.stringify([actor,site,pid,fields]);
  if(reads339.has(key))return reads339.get(key);
  const last=hc221PatientLastPull.get(key)||0;
  if(!force&&Date.now()-last<20000)return Promise.resolve(false);
  const task=read339(pid,actor,site,fields,key).finally(()=>reads339.delete(key));
  reads339.set(key,task);
  return task;
}
async function read339(pid,actor,site,fields,key){
  const same=()=>actor===hc279ActorKey()&&site===hc207Inst()&&!window.hc280Locked;
  const visible=()=>same()&&pid===String(selectedPatientId);
  hc221PatientPulling.add(key);
  const slow=setTimeout(()=>{if(visible())window.HC335?.warn(pid,false,'slow')},3000);
  try{
    const resident=()=>{const data=hc207Local("clinical")?.[pid];return data?JSON.stringify(fields.map(k=>data[k])):""};
    const now=Date.now(),prev=resident336;
    const after=prev&&prev.key===key&&prev.raw&&now-prev.full<120000&&prev.raw===resident()?prev.seq:0;
    const r=await hc221PatientReq(pid,fields,after);
    if(!same())return false;
    const rows=r.rows;
    const applied=rows.length?hc215ApplyIncoming(rows):false;
    if(rows.length&&!hc221LastApplyPersistOk)throw Error('local339');
    if(visible()&&!hc207DirtyClinical.has(pid)&&!hc279InFlight?.snapshot?.pids.has(pid)){
      resident336={key,raw:resident(),seq:hc214MaxSeq(rows,after),full:after?prev.full:now};
    }else if(visible())resident336=null;
    if(visible())window.HC336?.checkOxygen();
    if(hc221PatientLastPull.size>120)hc221PatientLastPull.clear();
    hc221PatientLastPull.set(key,Date.now());
    const recovering=visible()&&window.HC335?.blocked?.(pid);
    window.HC335?.warn(pid,true);
    if(recovering&&!hc215Syncing){
      window.HC337?.state('pendiente','warn');
      hc215ScheduleSync(150);
    }
    window.hc263AdmissionChecked ||= new Map();
    window.hc263AdmissionChecked.set(String(hc207Inst())+"::"+pid,true);
    if(applied){hc214HotUntil=Date.now()+120000;hc214RefreshUI()}
    return true;
  }catch(e){
    if(same()){
      // Leave a short gap before background polling resumes. Manual retry bypasses this.
      if(hc221PatientLastPull.size>120)hc221PatientLastPull.clear();
      hc221PatientLastPull.set(key,Date.now()-8000+Math.random()*2000);
      const kind=!navigator.onLine?'offline':/timeout|AbortError|57014|52[234]/i.test(String(e))?'timeout':e.message==='local339'?'local':'failed';
      window.HC335?.warn(pid,false,kind);
      console.warn('Actualización clínica pendiente',kind);
    }
    return false;
  }finally{clearTimeout(slow);hc221PatientPulling.delete(key)}
}
