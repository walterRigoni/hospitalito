import {isDeepStrictEqual} from 'node:util';
// Sólo un registro nuevo de una dosis reglada por operación local. Las infusiones requieren otro circuito.
const json=JSON.stringify;
function scheduled(order,at,now){
 if(!order||!order.id||order.type!=='medicacion'||order.active!==true||order.deleted||order.deletedAt||order.pendingNurseAlert||
    order.suspendedAt||order.finishedAt||order.freeTextPrescription||order.bolo||order.nonContinuous||
    (order.status&&!['activa','active','activo'].includes(order.status)))return false;
 const anchor=String(order.medicationScheduleStartAt||order.firstDoseAt||order.scheduleStartAt||order.startedAt||order.startAt||'').slice(0,16);
 const end=order.medicationScheduleEndAt||order.scheduleEndAt;
 if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(at)||!Number.isFinite(Date.parse(at))||!Number.isFinite(Date.parse(anchor))||
   at<anchor||Date.parse(at)>now||end&&!(Date.parse(end)>now))return false;
 const freq=order.regularidad;
 if(freq==='dosis_unica')return anchor===at;
 const hours=({cada_2h:2,cada_4h:4,cada_6h:6,cada_8h:8,cada_12h:12,cada_18h:18,cada_24h:24,cada_48h:48,cada_72h:72,semanal:168})[freq];
 if(!Number.isFinite(hours))return false;
 if(order.scheduleTimes?.length){
  if(!Array.isArray(order.scheduleTimes))return false;
  const fixed=order.scheduleTimes.map(t=>t==='24:00'?'00:00':t).sort();
  const mins=fixed.map(t=>Number(t.slice(0,2))*60+Number(t.slice(-2)));
  return fixed.includes(at.slice(-5))&&fixed.length===24/hours&&mins.every((v,i)=>i===0||v-mins[i-1]===hours*60)
 }
 return (Date.parse(at)-Date.parse(anchor))%(hours*3600000)===0
}
export function dose(before,next,user,now){
 const copy=structuredClone(before),items=copy?.infusionesContinuas;
 if(!Array.isArray(items)||!Array.isArray(next?.infusionesContinuas))return false;
 let count=0;
 for(const [i,item] of items.entries()){
  const n=next.infusionesContinuas[i];
  if(json(item)===json(n))continue;
  if(!n||!Array.isArray(n.administrationRecords)||items.filter(it=>it.id===item.id).length!==1)return false;
  const rec=n.administrationRecords.at(-1);
  if(!rec||!scheduled(item,rec.scheduledAt,now)||rec.slotKey!==item.id+'|'+rec.scheduledAt||
    rec.byId!==user||rec.byName!=='Prueba '+user||typeof rec.patientSupplied!=='boolean'||rec.billable!==!rec.patientSupplied||
    typeof rec.observation!=='string'||typeof rec.id!=='string'||!rec.id||!Number.isFinite(Date.parse(rec.administeredAt))||
    Math.abs(Date.parse(rec.administeredAt)-now)>300000||Math.abs(Date.parse(n.updatedAt)-now)>300000||!Number.isFinite(Date.parse(n.updatedAt))||
    Object.keys(rec).sort().join()!=='administeredAt,billable,byId,byName,id,observation,patientSupplied,scheduledAt,slotKey')return false;
  item.administrationRecords??=[];
  if(!Array.isArray(item.administrationRecords)||item.administrationRecords.some(x=>x.id===rec.id||x.slotKey===rec.slotKey))return false;
  item.patientSupplied=rec.patientSupplied;item.billable=rec.billable;
  item.administrationRecords.push(rec);item.updatedAt=n.updatedAt;count++
 }
 if(count!==1||!next.dailySnapshots)return false;
 copy.dailySnapshots??={};
 const days=Object.keys(next.dailySnapshots).filter(k=>json(copy.dailySnapshots[k])!==json(next.dailySnapshots[k]));
 if(days.length!==1||!/^\d{4}-\d\d-\d\d$/.test(days[0]))return false;
 const k=days[0],day=next.dailySnapshots[k];
 if(!Number.isFinite(Date.parse(day?.savedAt))||Math.abs(Date.parse(day.savedAt)-now)>300000)return false;
 copy.dailySnapshots[k]={planDate:k,savedAt:day.savedAt,items};return isDeepStrictEqual(copy,next)
}
export function keepAdministrations(previous,next){
 if(!Array.isArray(next?.infusionesContinuas))return false;
 const rows=next.infusionesContinuas;
 if(new Set(rows.map(x=>x.id)).size!==rows.length||!rows.every(x=>x.id))return false;
 const old=previous?.infusionesContinuas||[];
 // No se puede quitar un día existente ni inventar administraciones en el historial.
 for(const k of Object.keys(previous?.dailySnapshots||{}))if(!Object.hasOwn(next.dailySnapshots||{},k))return false;
 for(const [k,snap] of Object.entries(next.dailySnapshots||{})){
  if(isDeepStrictEqual(previous?.dailySnapshots?.[k],snap))continue;
  if(!/^\d{4}-\d\d-\d\d$/.test(k)||snap?.planDate!==k||!isDeepStrictEqual(snap.items,rows))return false
 }
 return [...new Set([...old,...rows].map(x=>x.id))].every(id=>
  json(old.find(x=>x.id===id)?.administrationRecords??[])===json(rows.find(x=>x.id===id)?.administrationRecords??[]))
}
