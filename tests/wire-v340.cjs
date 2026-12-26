// Node 24. Intercept the Deno handler in memory. No external requests or credentials.
const fs=require('node:fs'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module');
const src=fs.readFileSync('supabase/functions/hospitalito-care/index.ts','utf8').replace(/^import .*?;/,'');
const wire=fs.readFileSync('v340/wire.js','utf8');
const app=fs.readFileSync('index.html','utf8');assert(app.includes(wire));
const encode=new Function('cap','body',wire+';gzip340=cap;return hc340Wire(body)');
let handler,role='medico',site='A',access='rw',writes=[];
const db={
 rpc:async()=>({data:access}),
 from(table){
  const filter={};return {
    select(){return this},eq(k,v){filter[k]=v;return this},gt(){return this},not(){return this},order(){return this},
    async limit(){return {data:[]}},
    async maybeSingle(){
     if(table==='hc_sync_sessions')return {data:{institution_id:site,username:'QA',role,expires_at:'2099-01-01',last_seen_at:new Date().toISOString()}};
     return {data:null}
    },
    insert(r){writes.push(r);return this}
  }}
};
const merge=new Function('Deno','createClient',stripTypeScriptTypes(src)+';return mergeClinical340')({env:{get:k=>k.endsWith('KEYS')?'{"default":"dummy"}':''},serve:f=>handler=f},()=>db);
const call=async data=>(await handler(new Request('https://test.invalid/',{method:'POST',headers:{apikey:'dummy'},body:JSON.stringify(data)}))).json();
(async()=>{
 const base={institutionId:'A',action:'sync',syncToken:'synthetic',lane:'care',afterSeq:2};
 const list=Array.from({length:13000},(_,i)=>({id:'qa'+i,note:'Prueba ñ á '.repeat(33),value:i%101}));
 const body={...base,rows:[{bucket:'clinical',record_id:'p1::prescripciones',payload:{value:{infusionesContinuas:list}},writer:'ignore',institution_id:'B'}]};
 const plain=await encode(false,body),encoded=await encode(true,body),z=JSON.parse(encoded);
 assert.equal(z.action,'sync340');assert(!z.rows);assert.equal(plain,JSON.stringify(body));assert.equal(JSON.parse(await encode(true,{...base,rows:[{}]})).action,'sync');
 assert.equal((await call({...base,rows:[]})).gzip340,true);
 assert.equal((await call({...z,institutionId:'B'})).ok,false);
 role='observador';assert.equal((await call(z)).ok,false);role='medico';access='ro';assert.equal((await call(z)).ok,false);
 access='rw';role='imagenologo';assert.equal((await call(z)).ok,false);role='medico';
 for(const invalid of [{rowBytes:1},{rowBytes:z.rowBytes+1},{rowBytes:12582913},{compressedRows:'zzz'},{rows:[]}]){
  assert.equal((await call({...z,...invalid})).ok,false);
 }
 assert.equal(writes.length,0);
 const result=await call(z);
 assert.equal(result.ok,true,result.error);assert.equal(writes.length,1);
 assert.deepEqual(writes[0].payload,body.rows[0].payload);assert.equal(writes[0].institution_id,'A');assert.equal(writes[0].writer,'QA');
 assert.equal(result.acknowledged[0].record_id,body.rows[0].record_id);
 const a={id:'one',features:['A','B'],meals:[{name:'one'},{name:'two'}],updatedAt:'2026-10-11'},b={...a,features:['A'],meals:[],updatedAt:'2026-10-12',selectionVersion340:'2026-10-12'};
 const updated=merge({value:[a,{id:'two'}]},{value:[b]},'p1::nutritionRequests');
 assert.deepEqual(updated.value,[b,{id:'two'}]);
 const stale=merge(updated,{value:[{...a,selectionVersion340:'2026-10-11'}]},'p1::nutritionRequests');
 assert.deepEqual(stale.value[0].meals,[]);
 console.log('PASS validated transport and selections',Buffer.byteLength(plain),Buffer.byteLength(encoded));
})()
