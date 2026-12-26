const {stripTypeScriptTypes}=require('node:module'),fs=require('node:fs'),assert=require('node:assert/strict'),nodeCrypto=require('node:crypto');
const hash=p=>nodeCrypto.createHash('sha256').update(p).digest('hex'),derive=(p,s)=>nodeCrypto.pbkdf2Sync(p,Buffer.from(s,'hex'),210000,32,'sha256').toString('hex');
const token=hash('fixture'),salt=hash('test').slice(0,32),pass='Personal.Test.343',u={username:'demo@test.invalid',name:'Prueba',password_hash:derive(pass,salt),password_salt:salt,active:true};
const fake={rpc:async()=>({data:true}),from(table){
 const rows=({hc_auth_sessions:[{username:u.username,token_hash:hash(token),expires_at:new Date(Date.now()+60000).toISOString()}],hc_auth_users:[u],hc_seed_sessions:[]})[table];if(!rows)throw Error(table);
 let data=rows,updates;
 function result(){if(updates)data.forEach(x=>Object.assign(x,updates));return {data:data[0]||null}}
 return {select(){return this},eq(k,v){data=data.filter(r=>r[k]===v);return this},ilike(k,v){return this.eq(k,v)},maybeSingle:result,single:result,update(fields){updates=fields;return this},then(res){res(result())}}
}};
function edge(id,extra=''){
 const code=fs.readFileSync('supabase/functions/hospitalito-'+id+'/index.ts','utf8').replace(/^import .*$/gm,'');
 let handler;
 const injected=new Function('Deno','createClient',stripTypeScriptTypes(code)+'\n'+extra)({env:{get:k=>k.endsWith('KEYS')?'{"default":"fixture"}':''},serve:h=>handler=h},()=>fake);
 return injected||handler
}
const auth=edge('auth'),lookup=edge('login','return lookup322;'),rows=edge('sync','return authorizedRows;');
async function call(action,args={},expected=true){
 const res=await auth(new Request('https://test.invalid/',{method:'POST',headers:{apikey:'fixture'},body:JSON.stringify({token,action,...args})}));
 const json=await res.json();assert.equal(json.ok,expected,action+' '+json.error);return json
}
(async()=>{
 for(const role of ['medico','cliente','admin','administrativo','bioquimico','superadmin']){
  u.default_role=role;u.is_global_admin=role==='superadmin';
  const alias='qa_'+role;
  await call('changeLoginAlias',{alias,currentPassword:'wrong'},false);
  await call('changeLoginAlias',{alias:'admin',currentPassword:pass},false);
  const answer=await call('changeLoginAlias',{alias,currentPassword:pass});
  assert.equal(answer.loginAlias,alias);assert.equal((await lookup(fake,alias)).username,u.username);
  await assert.rejects(lookup(fake,u.username));
  const next='New.password.'+role;
  await call('changePassword',{currentPassword:'wrong',newPassword:next},false);
  await call('changePassword',{currentPassword:pass,newPassword:next});
  assert.equal(u.password_hash,derive(next,u.password_salt));
  await call('changePassword',{currentPassword:next,newPassword:pass});
  if(!u.is_global_admin)for(const op of ['removeUserAccess','upsertUserAccess','updateInstitutionSettings'])await call(op,{},false)
 }
 for(const role of ['admin','administrativo'])assert.deepEqual(await rows(fake,'a',[{bucket:'inst'},{bucket:'users'},{bucket:'appointments'}],role),[{bucket:'appointments'}]);
 console.log('PASS configuración, alias, contraseña, rol personal, protección de institución')
})().catch(e=>{console.error(e);process.exitCode=1});
