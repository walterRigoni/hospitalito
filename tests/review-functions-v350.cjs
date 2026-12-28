const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
let count=0;
for(const [,attr,script] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(/application\/(?:ld\+)?json|src=/.test(attr))continue;
 new vm.Script(script);count++;
}
assert(html.includes('Hospitalito v350 · Historia Clínica Digital'));
assert(html.includes(">Ingresar</h3>") && !html.includes(">Ingresar a Hospitalito</h3>"));
const controls={},date='2026-12-20',sample={dateLocal:date,startTime:'20:00',endDate:'2026-12-21',endTime:'08:00',crossesMidnight:true,role:'qa',user:'qa'};
const shifts=[{...sample,id:'abc',name:'=Equipo A'},{...sample,id:'xyz',name:'Equipo B'},{...sample,id:'old',dateLocal:'2026-12-19',name:'Equipo A'}];
const $=k=>controls[k]??={value:''};$('#hc229AccountingSearch').value='equipo a';
const id=x=>x;let csv;
const ctx=vm.createContext({$,norm:x=>x.toLowerCase(),localDate:()=>date,shiftRows:()=>shifts,shiftLabel:()=>'',esc:id,window:{HC313:{date:id,time:id}},confirm:msg=>msg.includes('1 jornadas'),URL:{createObjectURL:b=>{csv=b;return 'blob:sample'}},Blob,document:{createElement:()=>({click(){},remove(){}}),body:{appendChild(){}}},setTimeout:()=>{}});
vm.runInContext(html.slice(html.indexOf('  function shiftFilter336()'),html.indexOf('  function refreshAccountShiftCard()')),ctx);
ctx.renderAccounting();ctx.exportAccounting();
const table=$('#hc229AccountingBody').innerHTML;
assert(table.includes('Equipo A')&&!table.includes('Equipo B')&&table.split('<tr>').length===2);
assert.equal($('#hc229AccountingDate').value,date);
assert(html.includes('!directory.cancellationPolicy?.trim()'));assert(html.includes("if(p.trialAvailable===true)return ''"));
csv.text().then(s=>{assert(s.includes('"abc"')&&!s.includes('xyz')&&!s.includes('old')&&s.includes("’=Equipo".replace('’',"'"))&&s.includes('2026-12-21 08:00'));console.log('PASS',count,'inline scripts · CSV IDs, period, safe text, overnight · trial guards present')});
