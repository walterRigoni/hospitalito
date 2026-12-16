const assert=require('node:assert/strict');
const fs=require('node:fs');
const {stripTypeScriptTypes}=require('node:module');
const src=slug=>fs.readFileSync(__dirname+'/../supabase/functions/hospitalito-'+slug,'utf8');
for(const slug of ['portal','services'])stripTypeScriptTypes(src(slug+'/index.ts'));
assert.equal(src('portal/dni333.ts'),src('services/dni333.ts'));
const {saveRotation,readRotation,orientedJPEG}=new Function(stripTypeScriptTypes(src('portal/dni333.ts')).replaceAll('export ','')+';return {saveRotation,readRotation,orientedJPEG}')();
(async()=>{
 const bytes=new Uint8Array([255,216,255,224,0,4,1,1,255,217]);
 const file=new Blob([bytes],{type:'image/jpeg'});
 const store=new Map([['p',file]]);
 const storage={async download(path){return {data:store.get(path)}},async upload(path,body,options){
   assert.equal(options.upsert,store.has(path));
   store.set(path,new Blob([body],{type:options.contentType}));return {};
 }};
 assert.equal(await readRotation(storage,'p'),null);
 for(const turns of [1,2,3,0]){
   await saveRotation(storage,'p',turns,(turns+3)%4);
   const r=await readRotation(storage,'p');
   assert.equal(r.turns,turns);
   const jpeg=new Uint8Array(await r.file.arrayBuffer());
   assert.equal(jpeg[31],[1,6,3,8][turns]);
   assert.deepEqual(jpeg.slice(38),bytes.slice(2));
   assert.equal(store.get('p'),file);
 }
 await assert.rejects(saveRotation(storage,'p',3,2));
 for(const invalid of [-1,1.2,4,null,'0'])assert.throws(()=>orientedJPEG(bytes,invalid));
 console.log('PASS private JPEG orientation, original, bounds and stale edits');
})().catch(e=>{console.error(e);process.exitCode=1;});
