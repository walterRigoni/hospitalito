function updateNutritionPrescription(pid,clinical,current,request,updateText,creating){
  const state=nutritionState(request),time=request.updatedAt;
  const rows=current.prescripciones?.infusionesContinuas;
  if(rows!=null&&!Array.isArray(rows))throw Error('Revisá las prescripciones antes de modificar la solicitud.');
  const linked=(rows||[]).filter(row=>row&&String(row.linkedModuleId??'')===String(request.id)&&!hcIsDeletedPrescriptionItem(row)&&!row.suspendedAt&&!row.finishedAt&&!['suspendida','suspended','finalizada','finalizado'].includes(row.status)&&row.nutritionStatus!=='suspended');
  if(linked.length>1||linked.some(row=>!row.id||(!row.modulePrescription&&!(row.freeTextPrescription&&/^(dieta|nutrici[oó]n)$/i.test(row.drugName))))){
    throw Error('El vínculo con Prescripciones es ambiguo. Revisá las indicaciones antes de continuar.');
  }
  let item=linked[0];
  // An old or partially synced request may have no current prescription.
  // Pausing or suspending it must never issue a new order.
  if(!item&&state!=='active')return null;
  if(!item&&!creating&&updateText)throw Error('Falta el vínculo con Prescripciones. Actualizá la historia y revisá la dieta antes de editarla.');
  hcEnsurePresArray(current);
  if(!item){
    item=hcTextPrescriptionFromModule({prefix:'Nutrición',text:nutritionText(request),linkedId:request.id});
    current.prescripciones.infusionesContinuas.unshift(item);
  }
  if(updateText){
    const text=(item.drugName||'Dieta')+': '+nutritionText(request);
    item.text=text;item.freeText=text;
  }
  item.updatedAt=time;
  item.nutritionStatus=state;
  item.active=state==='active';
  item.pendingNurseAlert=item.active;
  item.pendingNurseField=item.active?'Actualización de Nutrición':'';
  item.pendingNurseAt=item.active?time:'';
  if(item.active){item.nurseSeenAt='';item.nurseSeenByName='';}
  if(state==='suspended'){
    item.suspendedAt=time;
    item.suspendedByName=request.updatedByName;
    item.status='suspendida';
    current.prescripciones.historial.unshift({...item});
  }
  clinical[pid]=current;
  hcEnsurePrescriptionDailySnapshot(pid,clinical);
  return item;
}
function commitNutrition(pid,draft,existingId,requestedState,expected){
  if(String(pid)!==String(selectedPatientId)||getCurrentUser()?.role!=='medico')throw Error('Volvé a abrir la solicitud del paciente.');
  const {cl,cur}=hcEnsureClinicalPatient(pid),me=getCurrentUser(),now=isoNowLocalFull();
  cur.nutritionRequests||=[];
  const editing=existingId!==undefined&&existingId!==null;
  const matches=editing?cur.nutritionRequests.filter(item=>item&&String(item.id)===String(existingId)&&!item.deletedAt):[];
  const previous=matches[0];
  if(editing&&(!String(existingId).trim()||matches.length!==1||nutritionState(previous)==='suspended'||JSON.stringify(previous)!==expected))
    throw Error('La solicitud cambió o ya no está disponible. Actualizá la historia antes de continuar.');
  if(requestedState&&!previous)throw Error('Volvé a abrir la solicitud.');
  const state=requestedState||(previous?nutritionState(previous):'active');
  if(requestedState&&!({active:['paused','suspended'],paused:['active','suspended']}[nutritionState(previous)]||[]).includes(requestedState))
    throw Error('La solicitud ya cambió de estado. Actualizá la historia.');
  const request={...(previous||{id:uid('nutreq'),createdAt:now,createdBy:me.username,createdByName:me.name}),...draft,status:state,active:state==='active',updatedAt:now,updatedBy:me.username,updatedByName:me.name};
  if(state==='suspended'){request.suspendedAt=now;request.suspendedBy=me.username;}
  if(previous)cur.nutritionRequests[cur.nutritionRequests.indexOf(previous)]=request;
  else cur.nutritionRequests.push(request);
  const changed=updateNutritionPrescription(pid,cl,cur,request,!requestedState,!previous);
  setClinical(cl);
  const persisted=getClinical()[pid];
  if(!persisted?.nutritionRequests?.some(r=>r.id===request.id&&r.updatedAt===now&&r.status===state&&r.active===request.active)||
     (changed&&!persisted?.prescripciones?.infusionesContinuas?.some(r=>r.id===changed.id&&r.nutritionStatus===state&&r.updatedAt===now)))
     throw Error('No se verificó el guardado local. Revisá la solicitud antes de repetirla.');
  window.hc224MarkClinicalFieldDirty?.(pid,'nutritionRequests');
  if(changed)window.hc224MarkClinicalFieldDirty?.(pid,'prescripciones');
  hcBackendMarkLocalSavedSoon();
  hcBackendScheduleUrgentPush();
  logAction((requestedState?nutritionLabels[state]+': solicitud nutricional':previous?'editó solicitud de Nutrición':'solicitó Nutrición'),pid);
  return changed?'Guardado local en Nutrición y Prescripciones. Verificá el estado de sincronización.':'Guardado local solo en Nutrición. No había indicación vinculada disponible. Verificá Prescripciones y la sincronización.';
}
