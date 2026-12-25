const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function codec(file){
 const html=fs.readFileSync(file,'utf8'),part=html.slice(html.indexOf('function hc263PackJSON('),html.indexOf('function loadJSON(key, fallback)'));
 const ctx={TextEncoder,TextDecoder,hc264Clone:structuredClone,hc264DecodedCache:null,hc264EncodedCache:null};
 vm.runInNewContext(part,ctx);return ctx
}
const legacy=codec('Hospitalito_v337.html'),current=codec('index.html');
let state=37;const bytes=Array.from({length:260000},()=>{state=Math.imul(state,1664525)+1013904223|0;return String.fromCharCode(32+((state>>>16)%95))}).join('');
for(const data of [null,{},[true,1,"áé ñ 🏥"],JSON.parse('{"__proto__":{"item":1},"children":[{"text":"ñ"}]}'),{p:{notes:bytes}}, {p:'a'.repeat(1500000)}]){
 const a=legacy.hc263PackJSON(data),b=current.hc263PackJSON(data);
 assert.equal(a,b);
 for(const c of [legacy,current]){
  c.hc264DecodedCache=null;
  const copy=c.hc263UnpackJSON(b);
  assert.equal(JSON.stringify(copy),JSON.stringify(data));
  if(copy?.children)copy.children[0].text='cambio';
  assert.equal(JSON.stringify(c.hc263UnpackJSON(b)),JSON.stringify(data));
 }
}
console.log('PASS v338 · compresión idéntica, reinicio de diccionario, UTF-8 y copias independientes')
