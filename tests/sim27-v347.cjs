const {chromium}=require('playwright'),assert=require('node:assert/strict'),fixture=require('./fixture-v338.cjs'),fs=require('fs');
(async()=>{
 const html=fs.readFileSync('index.html','utf8');
 const b=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
 try{
  const {page:p,errors}=await fixture(b,'index.html','medico',4,5,390);
  p.setDefaultTimeout(4800);
  assert.match(await p.locator('#hc229ShiftSave').textContent(),/Guardar jornada/);
  const clinical=await p.evaluate(src=>{
   const update=Function(src+';return hcUpdateInfusionItemFromMlHour')();
   let pairs=[];
   for(const unidad of ['UI_h','U_h']){
     const item={volumeMl:50,weightKg:70,totalAmount:50,totalAmountUnit:'UI',rateMlH:6,maxRateMlH:8,insulinProtocol:true};
     const meta={unidad,rango:{maxima:8,minima:0}};
     for(const n of [7,8,9,7,8]){
      const allowed=update(item,meta,n);
      pairs.push([allowed,item.rateMlH,item.maxRateMlH]);
     }
     const prev=JSON.stringify(item);
     if(update(item,{...meta,unidad:'unknown'},7)||prev!==JSON.stringify(item))throw Error('invalid conversion');
   }
   const patients=getPatients();patients[0].dob='2015-03-02';patients[1].dob='1980-01-01';setPatients(patients);
   const age=[bmiCategory347(50,145,'p1'),bmiCategory347('80,9',180,'p2')];
   selectedPatientId="p1";window.hc263AdmissionChecked=new Map([[hc207Inst()+"::p1",true]]);renderIngresoUI();const today=apptTodayISO();
   localStorage.setItem(LS.consultorioCensoDate,'1999-01-01');
   const dates=[getConsultorioCensoDate()];
   date347='1999-01-01';dates.push(getConsultorioCensoDate());
   session.institutionId='second';dates.push(getConsultorioCensoDate());session.institutionId='inst';
   const checks=[social347.normalize('wa','+54 351123 4567')?.href,social347.normalize('instagram','https://instagram.com/demotest/?igsh=1')?.href,social347.normalize('email','Demo @GMAIL.COM')?.href,social347.normalize('instagram','javascript:alert(1)')];
   return {pairs,age,dates,today,checks,ef:document.getElementById('in_ef')?.value};
  },html.slice(html.indexOf('function hcProtocolRateBounds('),html.indexOf('function hcProtocolMinAdminMinutes('))+html.slice(html.indexOf('function formatDoseValue('),html.indexOf('function hcDateTimeLocalFromDateObj(')));
  assert.equal(clinical.ef,'');assert.deepEqual(clinical.age,['','Normal']);assert.deepEqual(clinical.dates,[clinical.today,'1999-01-01',clinical.today]);
  assert.deepEqual(clinical.checks,['https://wa.me/5493511234567','https://instagram.com/demotest','mailto:Demo@gmail.com',null]);
  const loop=[[true,7,8],[true,8,8],[false,8,8],[true,7,8],[true,8,8]];
  assert.deepEqual(clinical.pairs,[...loop,...loop]);
  console.log('PASS dosage, unsupported conversion, BMI, date, exam, normalization');
  await p.evaluate(()=>{
    const rows=[];
    setupCall341=async(op,data)=>{
      if(op!=='social')return {ok:true,messages:[]};
      if(data.task==='add')rows.push(data);
      if(data.task==='remove')rows.splice(rows.findIndex(x=>x.id===data.id),1);
      return {ok:true,result:{links:rows,pending:[]}}
    };
    window.hcSettingsOpen('account');
  });
  const plus=p.locator('.plus347');
  for(const [k,value] of [['wa','+54 351123 4567'],['wa','+54 351 1234568'],['email','demo@gmail.com']]){
    await plus.click();await p.selectOption('.sheet347 select',k);await p.fill('.sheet347 input',value);
    await p.locator('.sheet347 input').blur();
    if(k==='email')await p.screenshot({path:'/tmp/red347.png'});
    await p.click('button.add347');await p.waitForSelector('.sheet347',{state:'detached'});
  }
  assert.equal(await p.locator('.strip347 a[href*="wa.me"]').count(),2);
  await p.locator('.tile347 a[href^="mailto:"]').first().evaluate(a=>{a.addEventListener('click',e=>e.preventDefault());a.click()});
  await p.getByText(/Correo · demo@gmail.com/).first().waitFor();
  await p.locator('.tile347 button').first().click();
  await p.evaluate(()=>hcSettingsOpen('account'));
  await p.waitForSelector('.strip347 a[href*="wa.me"]');
  assert.equal(await p.locator('.strip347 a[href*="wa.me"]').count(),1);
  await p.click('#hcsOpenClassicAccount');await p.click('#btnAccBack');
  await p.waitForSelector('#hcSettingsModal.show .plus347');
  await p.evaluate(()=>hcSettingsOpen('members'));
  await p.waitForSelector('.talk345');assert.equal(await p.locator('#hcSettingsMenuBtn').getAttribute('aria-expanded'),'false');
  await p.locator('[data-peer] .av345').first().click();
  await p.waitForSelector('.sheet347 section');assert.equal(await p.locator('.sheet347 .tile347 button').count(),0);
  await p.click('.sheet347 header button');
  await p.click('[data-do=plus]');await p.fill('.add345 input','dummy');await p.click('.find345 input');await p.waitForSelector('.add345',{state:'hidden'});
  await p.click('#hcSettingsMenuBtn');assert.equal(await p.locator('#hcSettingsMenuBtn').getAttribute('aria-expanded'),'true');
  assert.deepEqual(errors,[]);
  console.log('PASS mobile profile, two WhatsApps, email notice, removal, classic back, members');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
