const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module');
const source=fs.readFileSync('supabase/functions/hospitalito-portal/index.ts','utf8');
const html=fs.readFileSync('index.html','utf8');
const token=value=>require('node:crypto').createHash('sha256').update(value).digest('hex');
const functionCode=source.slice(source.indexOf('function reportContent('),source.indexOf('Deno.serve('));
const staff={username:'doctor',role:'medico',institutionId:'site'},patient={role:'cliente',username:'user'};
const site={id:'site',data_institution_id:'data'},link={patient_id:'p',status:'verified',institution_id:'site',username:'user'};
const lab={id:'lab1',reportedAt:'2026-12-17',reportedBy:'doctor',prettyText:'Informe de prueba'};
const image={id:'img1',reportedAt:'2026-12-17',reportedBy:'doctor',report:'Informe de prueba',files:[{dataUrl:'data:image/png;base64,YWJj',name:'test.png'}]};
const rows={hc_portal_verifications:[link],hc_state:[lab,image].map((item,i)=>({record_id:'p::'+(i?'imageResults':'labResults'),institution_id:'data',bucket:'clinical',deleted:false,payload:{value:[item]}})),hc_clinical_report_permissions:[]};
const db={rpc:()=>Promise.resolve({data:'rw'}),from(name){
 let matches=rows[name]||[];
 return {select(){return this},eq(k,v){matches=matches.filter(r=>r[k]===v);return this},match(filter){for(const [k,v] of Object.entries(filter))this.eq(k,v);return this},
 in(k,values){matches=matches.filter(r=>values.includes(r[k]));return this},not(){return this},order(){return this},limit(){return this},maybeSingle(){return {data:matches[0]}},
 upsert(entry){const r=matches.find(v=>v.result_id===entry.result_id);if(r)Object.assign(r,entry);else matches.push(entry);return {}},
 then(resolve){resolve({data:matches})}};
}};
const ctx=vm.createContext({text:v=>String(v),verified:async()=>link,hash:token,ok:r=>r.data,response:v=>v,client:a=>assert.equal(a.role,'cliente'),audit:()=>{},institution:()=>site,STUDY_TABLE:'studies',STUDY_COLUMNS:'*',stateValue:()=>[],publicOrder:()=>{}});
vm.runInContext(stripTypeScriptTypes(functionCode),ctx);
const browser=vm.createContext({});
vm.runInContext(html.slice(html.indexOf('function reportContent(item,field)'),html.indexOf('function authorized(r,field)')),browser);
(async()=>{
 const list=async()=>(await ctx.clientData(db,patient)).results;
 const change=(item,field,published,actor=staff,digest=token(JSON.stringify(browser.reportContent(item,field))))=>ctx.reportAction(db,actor,'site',{action:'changeReportVisibility',id:item.id,patientId:'p',field,digest,published});
 const attachment=()=>ctx.reportAction(db,patient,'site',{action:'publishedClinicalFile',id:image.id,field:'imageResults',index:0});
 assert.equal((await list()).length,0);
 await assert.rejects(attachment);
 await assert.rejects(change(lab,'labResults',true,{...staff,username:'other'}));
 await assert.rejects(change(lab,'labResults',true,{...staff,role:'enfermero'}));
 await assert.rejects(change(lab,'labResults',true,staff,'old'));
 await change(lab,'labResults',true);assert.equal((await list())[0].id,'lab1');
 lab.prettyText='Edición privada';assert.equal((await list()).length,0);
 await change(image,'imageResults',true);assert.equal((await attachment()).data,image.files[0].dataUrl);
 assert.equal((await list())[0].files[0],'test.png');
 link.patient_id='other';await assert.rejects(attachment);assert.equal((await list()).length,0);link.patient_id='p';
 await change(image,'imageResults',false);await assert.rejects(attachment);assert.equal((await list()).length,0);
 console.log('PASS private by default, author, revision, patient isolation, attachment and withdrawal');
})().catch(e=>{console.error(e);process.exitCode=1});
