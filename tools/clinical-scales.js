/* Cálculos clínicos locales. Datos incompletos no equivalen a cero. Sin escrituras ni red. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HospitalitoScales=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const tools=[];
 const source=(title,url)=>({title,url});
 const sources={
  nih:source('NINDS · NIH Stroke Scale, 2025','https://www.ninds.nih.gov/sites/default/files/2025-03/KnowStroke_NIHStrokeScale_March2025_508c.pdf'),
  stroke:source('AHA/ASA · ACV isquémico, 2026','https://professional.heart.org/en/science-news/2026-guideline-for-the-early-management-of-patients-with-acute-ischemic-stroke'),
  timi:source('TIMI Study Group · UA/NSTEMI','https://timi.org/calculators/timi-risk-score-calculator-for-ua-nstemi/'),
  stemi:source('TIMI Study Group · STEMI','https://timi.org/timi-risk-score-calculator-for-stemi/'),
  grace:source('AHA · GRACE clásico, tabla de ingreso','https://eguideline.guidelinecentral.com/i/589485-acute-coronary-syndromes-guidelines/5'),
  apache:source('Knaus et al. · APACHE II, 1985','https://pubmed.ncbi.nlm.nih.gov/3928249/'),
  apacheTable:source('Merck Manual · tabla APACHE II','https://www.merckmanuals.com/professional/multimedia/table/acute-physiologic-assessment-and-chronic-health-evaluation-apache-ii-scoring-system'),
  sofa:source('Singer et al. · Sepsis-3, SOFA y qSOFA','https://jamanetwork.com/journals/jama/fullarticle/2492881'),
  gcs:source('Glasgow Coma Scale · evaluación estructurada','https://www.glasgowcomascale.org/gcs-aid/'),
  curb:source('NICE NG250 · neumonía en adultos','https://www.nice.org.uk/guidance/ng250/chapter/Recommendations'),
  wells:source('NICE NG158 · Wells para TVP y TEP','https://www.nice.org.uk/guidance/ng158/chapter/Recommendations'),
  af:source('ESC · fibrilación auricular, 2024','https://academic.oup.com/eurheartj/article/45/36/3314/7738779'),
  vasc:source('ACC/AHA · fibrilación auricular, 2023','https://pmc.ncbi.nlm.nih.gov/articles/PMC11095842/'),
  bled:source('Pisters et al. · HAS-BLED, 2010','https://pubmed.ncbi.nlm.nih.gov/20299623/'),
  child:source('Merck Manual · Child–Turcotte–Pugh','https://www.merckmanuals.com/professional/hepatic-and-biliary-disorders/fibrosis-and-cirrhosis/cirrhosis'),
  vanco:source('ASHP/IDSA · monitorización de vancomicina','https://www.idsociety.org/practice-guideline/vancomycin/')
 };
 const num=(id,label,min,max,step='any',when)=>({id,label,type:'number',min,max,step,required:true,...(when?{when}:{})});
 const select=(id,label,options,when)=>({id,label,type:'select',required:true,options:options.map(([value,label])=>({value:String(value),label})),...(when?{when}:{})});
 const yes=(id,label)=>select(id,label,[[0,'No'],[1,'Sí']]);
 const visible=(f,v)=>!f.when||f.when(v);
 function number(v,id,min=-Infinity,max=Infinity,integer=false){
  const raw=String(v[id]??'').trim();if(!/^-?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(raw))throw Error('Completá el campo '+id+' con un número válido.');
  const value=Number(raw.replace(',','.'));if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value)))throw Error('Revisá el valor de '+id+'.');return value;
 }
 function validate(tool,values){
  for(const f of tool.fields){if(!visible(f,values))continue;const value=String(values[f.id]??'').trim();
   if(!value)throw Error('Falta completar: '+f.label+'.');
   if(f.type==='select'&&!f.options.some(o=>o.value===value))throw Error('Seleccioná un valor válido en '+f.label+'.');
   if(f.type==='number')number(values,f.id,f.min,f.max,f.step===1);
  }
 }
 function add(tool){
  const raw=tool.calculate;
  tools.push({...tool,version:tool.version||'1',calculate(v){
    const values={...v};
    for(const f of tool.fields)if(f.type==='number'&&visible(f,values))values[f.id]=number(values,f.id,f.min,f.max,f.step===1);
    return raw.call(this,values);
  }});
 }
 const total=(parts,max,note,extra=[])=>({score:parts.reduce((n,p)=>n+p[1],0),max,parts,note,extra});
 const sum=(v,ids)=>ids.reduce((n,id)=>n+Number(v[id]),0);
 const band=(value,rows)=>{for(const [limit,points] of rows)if(value<limit)return points;throw Error('Tabla de puntuación incompleta.');};
 function calculate(id,values){const tool=tools.find(t=>t.id===id);if(!tool)throw Error('Escala no disponible.');validate(tool,values);return tool.calculate(values);}
 const motorArm=[[0,'Sin descenso en 10 s'],[1,'Desciende, sin tocar apoyo'],[2,'Cae antes de 10 s; esfuerzo contra gravedad'],[3,'Sin esfuerzo contra gravedad'],[4,'Sin movimiento'],['UN','No evaluable: amputación o fusión articular']];
 const motorLeg=[[0,'Sin descenso en 5 s'],[1,'Desciende, sin tocar apoyo'],[2,'Cae antes de 5 s; esfuerzo contra gravedad'],[3,'Sin esfuerzo contra gravedad'],[4,'Sin movimiento'],['UN','No evaluable: amputación o fusión articular']];
 const nihFields=[
  select('loc','1a · Conciencia',[[0,'Alerta'],[1,'Somnoliento, responde a estímulo leve'],[2,'Requiere estímulos repetidos o dolor'],[3,'Coma; respuestas reflejas o ausentes']]),
  select('questions','1b · Mes y edad',[[0,'Ambas respuestas correctas'],[1,'Una correcta'],[2,'Ninguna correcta']]),
  select('commands','1c · Dos órdenes',[[0,'Cumple ambas'],[1,'Cumple una'],[2,'No cumple ninguna']]),
  select('gaze','2 · Mirada horizontal',[[0,'Normal'],[1,'Paresia parcial'],[2,'Desviación forzada o paresia total']]),
  select('vision','3 · Campos visuales',[[0,'Sin defecto'],[1,'Hemianopsia parcial'],[2,'Hemianopsia completa'],[3,'Hemianopsia bilateral / ceguera cortical']]),
  select('face','4 · Paresia facial',[[0,'Normal'],[1,'Leve asimetría'],[2,'Paresia inferior marcada'],[3,'Parálisis completa de uno o ambos lados']]),
  select('armL','5a · Brazo izquierdo',motorArm),select('armR','5b · Brazo derecho',motorArm),select('legL','6a · Pierna izquierda',motorLeg),select('legR','6b · Pierna derecha',motorLeg),
  select('ataxia','7 · Ataxia de extremidades',[[0,'Ausente'],[1,'En una extremidad'],[2,'En dos extremidades'],['UN','No evaluable: amputación o fusión articular']]),
  select('sensation','8 · Sensibilidad',[[0,'Normal'],[1,'Pérdida leve o moderada'],[2,'Pérdida grave o total']]),
  select('language','9 · Lenguaje',[[0,'Sin afasia'],[1,'Afasia leve o moderada'],[2,'Afasia grave'],[3,'Mutismo / afasia global']]),
  select('dysarthria','10 · Disartria',[[0,'Ausente'],[1,'Leve o moderada'],[2,'Grave / anartria'],['UN','No evaluable: intubación u otra barrera física']]),
  select('neglect','11 · Extinción / inatención',[[0,'Ausente'],[1,'En una modalidad'],[2,'Profunda o en más de una modalidad']])
 ];
 add({id:'nihss',title:'NIHSS',category:'Neurología',population:'Evaluación profesional de ACV; aplicar el examen oficial en orden.',fields:nihFields,sources:[sources.nih,source('NIHSS · formulario oficial disponible en AHA','https://cpr.heart.org/-/media/Data-Import/downloadables/5/2/3/NIH-Stroke-Scale-UCM_490144.pdf'),sources.stroke],description:'15 componentes; total 0–42. Usá las instrucciones oficiales para las maniobras y los casos especiales.',calculate(v){
  if(nihFields.some(f=>v[f.id]==='UN'))throw Error('Hay componentes no evaluables (UN). Documentá el motivo y los componentes; no se informa un total NIHSS completo ni se reemplaza UN por cero.');
  return total(nihFields.map(f=>[f.label,Number(v[f.id])]),42,'NIHSS cuantifica el déficit; no determina por sí solo la indicación de trombólisis.',[['Trombólisis','Requiere evaluación urgente de tiempo de inicio/última vez sano, déficit discapacitante, neuroimagen, presión, glucemia, anticoagulantes y contraindicaciones. Un NIHSS bajo no excluye un déficit discapacitante. Consultar protocolo de ACV y guía AHA/ASA 2026.']]);
 }});
 const timiUA=[yes('age65','Edad ≥65 años'),yes('risk3','Al menos 3 factores coronarios: HTA, diabetes, dislipidemia, tabaquismo actual o antecedente familiar'),yes('cad','Estenosis coronaria conocida ≥50%'),yes('asa','Aspirina en los últimos 7 días'),yes('angina','Al menos 2 episodios anginosos en 24 h'),yes('st','Desviación del ST ≥0,5 mm'),yes('markers','Marcadores cardíacos elevados')];
 add({id:'timi-ua',title:'TIMI · angina inestable / NSTEMI',category:'Cardiología',population:'Adultos con síndrome coronario agudo sin elevación del ST.',fields:timiUA,sources:[sources.timi],calculate:v=>total(timiUA.map(f=>[f.label,Number(v[f.id])]),7,'Puntaje TIMI para UA/NSTEMI; no usar esta versión para STEMI.')});
 const timiST=[num('age','Edad (años)',18,120,1),yes('history','Diabetes, hipertensión o angina previa'),num('sbp','Presión sistólica (mmHg)',20,300),num('hr','Frecuencia cardíaca (/min)',10,300),yes('killip','Killip II–IV'),num('weight','Peso (kg)',20,350),yes('anterior','ST anterior elevado o bloqueo de rama izquierda'),yes('delay','Tiempo a tratamiento >4 h')];
 add({id:'timi-stemi',title:'TIMI · STEMI',category:'Cardiología',population:'Adultos con infarto con elevación del ST; modelo original.',fields:timiST,sources:[sources.stemi],calculate:v=>total([['Edad',Number(v.age)>=75?3:Number(v.age)>=65?2:0],['Antecedentes',Number(v.history)],['PAS <100',Number(v.sbp)<100?3:0],['FC >100',Number(v.hr)>100?2:0],['Killip II–IV',2*Number(v.killip)],['Peso <67',Number(v.weight)<67?1:0],['Anterior / BRI',Number(v.anterior)],['Demora >4 h',Number(v.delay)]],14,'Versión STEMI original. No reemplaza la estrategia urgente de reperfusión ni la evaluación actual del paciente.')});
 const graceFields=[num('age','Edad (años)',18,120,1),num('hr','Frecuencia cardíaca (/min)',10,300),num('sbp','Presión sistólica (mmHg)',20,300),num('creatinine','Creatinina (mg/dL)',0.01,30),select('killip','Clase Killip',[[0,'I · sin insuficiencia cardíaca'],[20,'II · estertores / tercer ruido'],[39,'III · edema pulmonar'],[59,'IV · shock cardiogénico']]),yes('arrest','Paro cardíaco al ingreso'),yes('st','Desviación del ST'),yes('markers','Marcadores cardíacos elevados')];
 add({id:'grace',title:'GRACE clásico · puntos al ingreso',category:'Cardiología',population:'Adultos con síndrome coronario agudo; tabla clásica, no GRACE 2.0.',fields:graceFields,sources:[sources.grace],calculate(v){
  const result=total([['Edad',band(Number(v.age),[[30,0],[40,8],[50,25],[60,41],[70,58],[80,75],[90,91],[Infinity,100]])],['Frecuencia',band(Number(v.hr),[[50,0],[70,3],[90,9],[110,15],[150,24],[200,38],[Infinity,46]])],['PAS',band(Number(v.sbp),[[80,58],[100,53],[120,43],[140,34],[160,24],[200,10],[Infinity,0]])],['Creatinina',band(Number(v.creatinine),[[0.4,1],[0.8,4],[1.2,7],[1.6,10],[2,13],[4,21],[Infinity,28]])],['Killip',Number(v.killip)],['Paro',39*Number(v.arrest)],['ST',28*Number(v.st)],['Marcadores',14*Number(v.markers)]],372,'Tabla de puntos del GRACE clásico. No equivale a una probabilidad continua de GRACE 2.0.');
  result.extra.push(['Estratificación clásica en SCASEST',result.score<=108?'Bajo (≤108)':result.score<=140?'Intermedio (109–140)':'Alto (>140)']);return result;
 }});
 const gcsFields=[select('eye','Apertura ocular',[[4,'Espontánea'],[3,'A la voz'],[2,'A la presión'],[1,'Ausente'],['NT','No evaluable']]),select('verbal','Respuesta verbal',[[5,'Orientada'],[4,'Confusa'],[3,'Palabras'],[2,'Sonidos'],[1,'Ausente'],['NT','No evaluable, p. ej. intubación']]),select('motor','Respuesta motora',[[6,'Obedece órdenes'],[5,'Localiza'],[4,'Flexión normal / retirada'],[3,'Flexión anormal'],[2,'Extensión'],[1,'Ausente'],['NT','No evaluable']])];
 add({id:'gcs',title:'Glasgow · GCS',category:'Neurología',population:'Escala de adulto. Registrar interferencias como sedación o intubación.',fields:gcsFields,sources:[sources.gcs],calculate(v){if(gcsFields.some(f=>v[f.id]==='NT'))throw Error('Componente no evaluable (NT): registrar E, V y M por separado; no informar un total completo.');return total(gcsFields.map(f=>[f.label,Number(v[f.id])]),15,'Reportar componentes además del total. La evaluación seriada y las interferencias deben registrarse.');}});
 const apacheFields=[num('age','Edad (años)',18,120,1),num('temp','Temperatura central (°C)',20,45),num('map','Presión arterial media (mmHg)',10,250),num('hr','Frecuencia cardíaca (/min)',0,300),num('rr','Frecuencia respiratoria (/min)',0,100),num('fio2','FiO₂ (fracción: 0,21 a 1)',0.21,1),num('pao2','PaO₂ (mmHg), si FiO₂ <0,50',0,800,'any',v=>Number(v.fio2)<0.5),num('gradient','Gradiente A–a O₂ (mmHg), si FiO₂ ≥0,50',0,800,'any',v=>Number(v.fio2)>=0.5),select('acid','Medición ácido-base',[['ph','pH arterial disponible'],['bicarbonate','Sin gasometría arterial: bicarbonato venoso']]),num('ph','pH arterial',6,8.5,'any',v=>v.acid==='ph'),num('bicarbonate','Bicarbonato venoso (mEq/L)',0,100,'any',v=>v.acid==='bicarbonate'),num('sodium','Sodio (mEq/L)',70,250),num('potassium','Potasio (mEq/L)',0.5,15),num('creatinine','Creatinina (mg/dL)',0.01,30),yes('aki','Insuficiencia renal aguda (duplica puntos de creatinina)'),num('hct','Hematocrito (%)',1,80),num('wbc','Leucocitos (miles/µL; p. ej. 12,5)',0,200),num('gcs','Glasgow evaluable, sin efecto de sedación (3–15)',3,15,1),select('chronic','Enfermedad orgánica grave o inmunocompromiso previos',[[0,'Ausentes'],[2,'Presentes: posoperatorio electivo'],[5,'Presentes: no operado o cirugía urgente']])];
 function apache(v){
  const n=id=>Number(v[id]);
  const physiology=[
   ['Temperatura',band(n('temp'),[[30,4],[32,3],[34,2],[36,1],[38.5,0],[39,1],[41,3],[Infinity,4]])],
   ['PAM',band(n('map'),[[50,4],[70,2],[110,0],[130,2],[160,3],[Infinity,4]])],
   ['FC',band(n('hr'),[[40,4],[55,3],[70,2],[110,0],[140,2],[180,3],[Infinity,4]])],
   ['FR',band(n('rr'),[[6,4],[10,2],[12,1],[25,0],[35,1],[50,3],[Infinity,4]])],
   ['Oxigenación',n('fio2')>=0.5?band(n('gradient'),[[200,0],[350,2],[500,3],[Infinity,4]]):(n('pao2')<55?4:n('pao2')<=60?3:n('pao2')<=70?1:0)],
   ['Ácido-base',v.acid==='ph'?band(n('ph'),[[7.15,4],[7.25,3],[7.33,2],[7.5,0],[7.6,1],[7.7,3],[Infinity,4]]):band(n('bicarbonate'),[[15,4],[18,3],[22,2],[32,0],[41,1],[52,3],[Infinity,4]])],
   ['Sodio',band(n('sodium'),[[111,4],[120,3],[130,2],[150,0],[155,1],[160,2],[180,3],[Infinity,4]])],
   ['Potasio',band(n('potassium'),[[2.5,4],[3,2],[3.5,1],[5.5,0],[6,1],[7,3],[Infinity,4]])],
   ['Creatinina',band(n('creatinine'),[[0.6,2],[1.5,0],[2,2],[3.5,3],[Infinity,4]])*(n('aki')?2:1)],
   ['Hematocrito',band(n('hct'),[[20,4],[30,2],[46,0],[50,1],[60,2],[Infinity,4]])],
   ['Leucocitos',band(n('wbc'),[[1,4],[3,2],[15,0],[20,1],[40,2],[Infinity,4]])],['Glasgow',15-n('gcs')]
  ];
  return total([...physiology,['Edad',band(n('age'),[[45,0],[55,2],[65,3],[75,5],[Infinity,6]])],['Salud crónica',n('chronic')]],71,'APACHE II: seleccionar para cada variable el valor que otorgue más puntos en las primeras 24 h de UCI. No es una probabilidad individual de mortalidad; no informa porcentaje sin el modelo diagnóstico correspondiente.');
 }
 add({id:'apache-ii',title:'APACHE II',category:'Cuidados críticos',population:'Adultos en UCI; no aplicar a pediatría. Ver definiciones de salud crónica en la fuente.',fields:apacheFields,sources:[sources.apache,sources.apacheTable],calculate:apache});
 const sofaFields=[num('pf','PaO₂ / FiO₂ (mmHg)',0,1000),yes('support','Soporte respiratorio'),num('platelets','Plaquetas (miles/µL)',0,2000),num('bilirubin','Bilirrubina total (mg/dL)',0,100),select('cv','Peor condición cardiovascular (vasoactivos en µg/kg/min)',[[0,'PAM ≥70; sin vasoactivos'],[1,'PAM <70; sin vasoactivos'],[2,'Dopamina ≤5 o dobutamina a cualquier dosis'],[3,'Dopamina >5 a 15; adrenalina o noradrenalina ≤0,1'],[4,'Dopamina >15; adrenalina o noradrenalina >0,1']]),num('gcs','Glasgow (3–15)',3,15,1),num('creatinine','Creatinina (mg/dL)',0,30),num('urine','Diuresis de 24 h (mL)',0,20000)];
 add({id:'sofa',title:'SOFA · versión clásica',category:'Cuidados críticos',population:'Adultos; evaluación por órganos. Seleccionar el peor criterio cardiovascular.',fields:sofaFields,sources:[sources.sofa],calculate(v){const n=id=>Number(v[id]);return total([['Respiratorio',n('pf')<100&&n('support')?4:n('pf')<200&&n('support')?3:n('pf')<300?2:n('pf')<400?1:0],['Coagulación',band(n('platelets'),[[20,4],[50,3],[100,2],[150,1],[Infinity,0]])],['Hepático',band(n('bilirubin'),[[1.2,0],[2,1],[6,2],[12,3],[Infinity,4]])],['Cardiovascular',n('cv')],['Neurológico',band(n('gcs'),[[6,4],[10,3],[13,2],[15,1],[Infinity,0]])],['Renal',Math.max(band(n('creatinine'),[[1.2,0],[2,1],[3.5,2],[5,3],[Infinity,4]]),n('urine')<200?4:n('urine')<500?3:0)]],24,'SOFA clásico. Interpretar cambios respecto del basal; un total aislado no diagnostica ni descarta sepsis.');}});
 const qsofa=[num('rr','Frecuencia respiratoria (/min)',0,100),num('sbp','Presión sistólica (mmHg)',20,300),yes('mental','Alteración del estado mental')];
 add({id:'qsofa',title:'qSOFA',category:'Cuidados críticos',population:'Adultos con sospecha de infección; herramienta pronóstica, no prueba diagnóstica.',fields:qsofa,sources:[sources.sofa],calculate(v){const r=total([['FR ≥22',Number(v.rr)>=22?1:0],['PAS ≤100',Number(v.sbp)<=100?1:0],['Alteración mental',Number(v.mental)]],3,'Un puntaje bajo no excluye sepsis ni debe demorar su atención.');r.extra.push(['Interpretación',r.score>=2?'Mayor riesgo: valorar disfunción orgánica y evaluación urgente.':'Menos de 2 criterios; continuar evaluación según sospecha clínica.']);return r;}});
 function curbFields(withUrea){return[num('age','Edad (años)',18,120,1),yes('confusion','Confusión nueva / desorientación'),...(withUrea?[num('urea','Urea sérica (mmol/L; no BUN en mg/dL)',0,100)]:[]),num('rr','Frecuencia respiratoria (/min)',0,100),num('sbp','Presión sistólica (mmHg)',20,300),num('dbp','Presión diastólica (mmHg)',10,200)];}
 for(const withUrea of [true,false])add({id:withUrea?'curb65':'crb65',title:withUrea?'CURB-65':'CRB-65',category:'Neumonología',population:withUrea?'Adultos con neumonía adquirida en la comunidad, ámbito hospitalario.':'Adultos con neumonía adquirida en la comunidad, sin urea disponible.',fields:curbFields(withUrea),sources:[sources.curb],calculate(v){if(Number(v.dbp)>Number(v.sbp))throw Error('Revisá la presión arterial: diastólica mayor que sistólica.');const parts=[['Confusión',Number(v.confusion)],...(withUrea?[['Urea >7 mmol/L',Number(v.urea)>7?1:0]]:[]),['FR ≥30',Number(v.rr)>=30?1:0],['PAS <90 o PAD ≤60',Number(v.sbp)<90||Number(v.dbp)<=60?1:0],['Edad ≥65',Number(v.age)>=65?1:0]];const r=total(parts,withUrea?5:4,'Interpretar con comorbilidades, fragilidad, oxigenación y juicio clínico. No decide por sí solo el sitio de atención.');r.extra.push(['Estrato',withUrea?(r.score<=1?'Bajo':r.score===2?'Intermedio':'Alto'):(r.score===0?'Bajo':r.score<=2?'Intermedio':'Alto')]);return r;}});
 const afFields=[num('age','Edad (años)',18,120,1),yes('hf','Insuficiencia cardíaca'),yes('htn','Hipertensión'),yes('diabetes','Diabetes'),yes('stroke','ACV / AIT / embolia arterial previos'),yes('vascular','Enfermedad vascular')];
 for(const female of [false,true])add({id:female?'cha2ds2-vasc':'cha2ds2-va',title:female?'CHA₂DS₂-VASc':'CHA₂DS₂-VA · ESC 2024',category:'Cardiología',population:'Adultos con fibrilación auricular. La versión VA no puntúa sexo.',fields:[...afFields,...(female?[yes('female','Sexo femenino (componente de la versión VASc)')]:[])],sources:[female?sources.vasc:sources.af],calculate:v=>total([['Edad',Number(v.age)>=75?2:Number(v.age)>=65?1:0],['IC',Number(v.hf)],['HTA',Number(v.htn)],['Diabetes',Number(v.diabetes)],['ACV/AIT/embolia',2*Number(v.stroke)],['Vascular',Number(v.vascular)],...(female?[['Sexo femenino',Number(v.female)]]:[])],female?9:8,'La elección de anticoagulación requiere contexto, contraindicaciones y decisión médica. La guía ESC 2024 utiliza CHA₂DS₂-VA; no sumar nuevamente los dos intervalos de edad.')});
 const bledFields=[yes('htn','PAS >160 mmHg / hipertensión no controlada'),yes('renal','Diálisis, trasplante renal o creatinina ≥2,26 mg/dL'),yes('liver','Cirrosis o alteración hepática definida por la escala'),yes('stroke','ACV previo'),yes('bleeding','Sangrado mayor previo o predisposición'),yes('inr','INR lábil / tiempo en rango <60%'),yes('elder','Edad >65 años'),yes('drugs','Antiagregantes o AINE concomitantes'),yes('alcohol','Consumo de alcohol ≥8 unidades/semana')];
 add({id:'has-bled',title:'HAS-BLED',category:'Cardiología',population:'Adultos con FA; renal y hepático puntúan por separado, al igual que fármacos y alcohol.',fields:bledFields,sources:[sources.bled],description:'Alteración hepática: hepatopatía crónica o bilirrubina >2× límite superior junto con AST/ALT/fosfatasa alcalina >3× límite superior.',calculate(v){const r=total(bledFields.map(f=>[f.label,Number(v[f.id])]),9,'Identificar y corregir factores modificables. Un puntaje alto no es, por sí solo, razón para negar anticoagulación.');r.extra.push(['Revisión',r.score>=3?'≥3: mayor riesgo de sangrado; revisión y seguimiento estrecho.':'<3: mantener evaluación individual y seguimiento.']);return r;}});
 const peFields=[yes('dvt','Signos clínicos de TVP'),yes('alternative','TEP más probable que otro diagnóstico'),yes('tachy','Frecuencia cardíaca >100/min'),yes('immobile','Inmovilización >3 días o cirugía en 4 semanas'),yes('previous','TVP o TEP previos'),yes('hemoptysis','Hemoptisis'),yes('cancer','Cáncer en tratamiento, últimos 6 meses o paliativo')];
 add({id:'wells-pe',title:'Wells · TEP (2 niveles)',category:'Trombosis',population:'Adultos con sospecha de TEP. No aplicar en embarazo sin vía específica.',fields:peFields,sources:[sources.wells],calculate(v){const weights=[3,3,1.5,1.5,1.5,1,1];const r=total(peFields.map((f,i)=>[f.label,Number(v[f.id])*weights[i]]),12.5,'Probabilidad clínica, no confirmación ni descarte. Continuar algoritmo diagnóstico con pruebas según contexto.');r.extra.push(['Clasificación',r.score>4?'TEP probable (>4)':'TEP improbable (≤4); no equivale a descartado.']);return r;}});
 const dvtFields=[yes('cancer','Cáncer activo / tratado en 6 meses / paliativo'),yes('paralysis','Parálisis, paresia o yeso reciente de miembro inferior'),yes('bedrest','Reposo ≥3 días o cirugía mayor en 12 semanas con anestesia general/regional'),yes('tender','Dolor localizado sobre sistema venoso profundo'),yes('whole','Tumefacción de toda la pierna'),yes('calf','Pantorrilla ≥3 cm más grande (medir 10 cm bajo tuberosidad tibial)'),yes('edema','Edema con fóvea limitado a pierna sintomática'),yes('veins','Venas colaterales superficiales no varicosas'),yes('previous','TVP documentada previa'),yes('alternative','Otro diagnóstico al menos tan probable como TVP')];
 add({id:'wells-dvt',title:'Wells · TVP (2 niveles)',category:'Trombosis',population:'Adultos con sospecha de TVP; no embarazo.',fields:dvtFields,sources:[sources.wells],calculate(v){const r=total(dvtFields.map((f,i)=>[f.label,Number(v[f.id])*(i===9?-2:1)]),9,'El resultado puede ser −2. Continuar el algoritmo diagnóstico; no confirma ni descarta TVP.');r.extra.push(['Clasificación',r.score>=2?'TVP probable (≥2)':'TVP improbable (<2); no equivale a descartada.']);return r;}});
 const childFields=[num('bilirubin','Bilirrubina total (mg/dL)',0,100),num('albumin','Albúmina (g/dL)',0.1,8),num('inr','INR (sin interferencia de anticoagulación)',0.5,20),select('ascites','Ascitis',[[1,'Ausente'],[2,'Leve / controlada'],[3,'Moderada o grave / refractaria']]),select('encephalopathy','Encefalopatía',[[1,'Ausente'],[2,'Grado I–II'],[3,'Grado III–IV']])];
 add({id:'child-pugh',title:'Child–Pugh · cirrosis',category:'Hepatología',population:'Cirrosis, variante estándar de bilirrubina; no variante colestásica.',fields:childFields,sources:[sources.child],calculate(v){const r=total([['Bilirrubina',Number(v.bilirubin)<2?1:Number(v.bilirubin)<=3?2:3],['Albúmina',Number(v.albumin)>3.5?1:Number(v.albumin)>=2.8?2:3],['INR',Number(v.inr)<1.7?1:Number(v.inr)<=2.3?2:3],['Ascitis',Number(v.ascites)],['Encefalopatía',Number(v.encephalopathy)]],15,'Interpretar con etiología y contexto; no utilizar INR alterado por anticoagulantes como reflejo aislado de función hepática.');r.extra.push(['Clase',r.score<=6?'A (5–6)':r.score<=9?'B (7–9)':'C (10–15)']);return r;}});
 function vancoReview(lab){
  const rows=Array.isArray(lab?.resultRows)?lab.resultRows:[];
  const row=rows.find(r=>/vancom|vancocin|vancocinem/i.test(String(r.key||'')+' '+String(r.label||'')));
  if(!row)return null;
  const raw=String(row.value??'').trim(),value=Number(raw.replace(',','.')),unit=String(row.unit||'').trim();
  const valid=/^\d+(?:[.,]\d+)?$/.test(raw)&&Number.isFinite(value)&&value>=0&&value<=1000&&/^(mg\/l|[µμu]g\/ml)$/i.test(unit);
  const meta=lab.vancomycinTdm||{},canonicalMeta=Object.fromEntries(Object.keys(meta).sort().map(key=>[key,meta[key]]));
  return{value:valid?value:null,display:raw+' '+unit,valid,labId:String(lab.id||''),at:String(lab.editedAt||lab.reportedAt||''),meta,key:[lab.id,lab.editedAt||lab.reportedAt,raw,unit,JSON.stringify(canonicalMeta)].join('|')};
 }
 function vancoAuc({currentDailyDose,measuredAuc,targetAuc,stable,method}){
  const v={currentDailyDose,measuredAuc,targetAuc};const dose=number(v,'currentDailyDose',1,12000),auc=number(v,'measuredAuc',1,5000),target=number(v,'targetAuc',400,600);
  if(stable!=='yes')throw Error('El cálculo proporcional requiere adulto con función renal y farmacocinética estables; no usar en lesión renal aguda, diálisis ni pediatría.');
  if(!['bayesian','two-level'].includes(method))throw Error('Ingresá AUC24 calculada por método farmacocinético validado. Un nivel aislado no es una AUC.');
  return{proposedDailyDose:dose*target/auc,note:'Estimación proporcional en mg/día para revisión profesional, no orden ni esquema de administración. Revisar dosis por toma, intervalo, función renal, MIC, tiempos y protocolo institucional. El objetivo AUC24 400–600 mg·h/L se refiere a infecciones graves por MRSA con MIC asumida de 1 mg/L.'};
 }
 return Object.freeze({list:()=>tools.slice(),calculate,validate,visible,sources,vancoReview,vancoAuc,band});
});
