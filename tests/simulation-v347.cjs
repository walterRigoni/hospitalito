// Only loaded inside the ephemeral PGlite schema, never a remote DB.
const assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{stripTypeScriptTypes}=require('node:module');
module.exports=async({pg,wa,wb,token,run,support,key})=>{
 await pg.exec('alter table hc_auth_users add column email text,add column verified_email text;create table hc_direct_messages(sender_username text,recipient_username text,institution_id text,body text,attachment jsonb)');
 const db={
  rpc:async name=>{assert.equal(name,'hc322_register_limit');return {data:true}},
  from(table){
   assert(/^hc_[a-z_]+$/.test(table));
   const params=[],where=[],bind=x=>{params.push(x);return '$'+params.length};
   let select='*',insert,del=false,one=false;
   return {
    select(s){if(s.includes('hc_auth_institutions('))select='*,(select to_jsonb(i) from hc_auth_institutions i where i.id=institution_id) as hc_auth_institutions';return this},
    delete(){del=true;return this},insert(d){insert=d;return this},
    or(s){const tax=s.split(',')[0].split('.').at(-1);where.push("(username="+bind(tax)+" or profile->>'cuil'="+bind(tax)+")");return this},
    eq(k,v){where.push(k+'='+bind(v));return this},lt(k,v){where.push(k+'<'+bind(v));return this},
    ilike(k,v){where.push(k+' ilike '+bind(v));return this},
    maybeSingle(){one=true;return this},single(){one=true;return this},limit(){return this},
    then(resolve,reject){
     const sql=insert?'insert into '+table+'('+Object.keys(insert)+') values('+Object.values(insert).map(bind)+') returning *':
      (del?'delete':'select '+select)+' from '+table+(where.length?' where '+where.join(' and '):'');
     pg.query(sql,params).then(({rows})=>resolve({data:one?rows[0]:rows})).catch(reject)
    }
   }
  }
 };
 function edge(name){
  let handle;const src=readFileSync('supabase/functions/hospitalito-'+name+'/index.ts','utf8').replace(/^import .*$/gm,'');
  new Function('Deno','createClient','verifiedEmail','fetch',stripTypeScriptTypes(src))({env:{get:k=>k.endsWith('KEYS')?'{"default":"fixture"}':'q'.repeat(64)},serve:h=>handle=h},()=>db,async(c,email)=>({email}),()=>{throw Error('Network disabled')});
  return async(action,args,ok=true)=>{
    const res=await handle(new Request('https://test.invalid',{method:'POST',body:JSON.stringify({action,...args}),headers:{apikey:'fixture'}}));
    const j=await res.json();assert.equal(j.ok,ok,action+' '+(j.error||''));return j
  }
 }
 const auth=edge('auth'),chat=edge('collab');
 const staff=[],roles=['medico','enfermero','bioquimico','microbiologo','farmaceutico','imagenologo','nutricionista','hemoterapia','kinesiologo','administrativo','contabilidad','observador','admin'];
 let serial=50000000;
 function docs(){
  for(;;){
   const dni=String(++serial),base='20'+dni;
   const check=(11-[5,4,3,2,7,6,5,4,3,2].reduce((s,w,i)=>s+w*Number(base[i]),0)%11)%11;
   if(check<10)return {dni,cuil:base+check};
  }
 }
 for(const site of [wa,wb]){
  const team=[];staff.push(team);
  for(const role of roles)for(let i=0;i<2;i++){
   const self=i===1&&roles.indexOf(role)<9,{dni,cuil}=docs(),alias='sim'+site.site+role+i,username=self?alias+'@test.invalid':alias;
   const password=key(),name='Ensayo '+alias;
   if(self){
     await auth('registerProfessional',{professional:{name,dni,cuil,email:username,role,password,professionalTitle:role,licenseNumber:dni,licenseIssuer:'Pruebas',specialty:'Ensayo',verificationEntity:'Ficticia',verificationWebsite:'https://prueba.invalid/',signature:'data:image/jpeg;base64,/9j/2Q==',confirmed:true}});
     assert.equal((await run('people-search',{...site,query:username})).match.joined,false);
     await run('people-link',{...site,username,query:username,role});
   }else{
     const result=await run('people-create',{...site,username,query:dni,name,dni,cuil,role});
     await run('activate',{username,cuil,code:result.code,password});
   }
   const a=await auth('authenticateUser',{username,password});
   assert.deepEqual(a.institutions.map(x=>[x.id,x.role]),[[site.site,role]]);
   team.push({username,token:a.token,institutionId:site.site});
  }
  console.log('Alta y autenticación',site.site,team.length);
  const body='Corte eléctrico simulado '+site.site;
  await run('workspace-send',{...site,id:crypto.randomUUID(),body});
  await Promise.all(team.map(async u=>{
    const j=await run('phone',{task:'feed',site:site.site,token:u.token,peer:''});assert(j.messages.some(x=>x.body===body));
    assert(!j.messages.some(x=>x.body.includes('simulado')&&x.body!==body));
  }));
  await support('send',{token:team[0].token,area:'Interfaz',body:'Prueba de aviso '+site.site,id:crypto.randomUUID()});
  await support('send',{...site,area:'Funcionamiento',body:'Prueba de administración',id:crypto.randomUUID()});
  await support('list',{...site},403);await support('list',{token:team[0].token},403);
 }
 assert.equal((await support('list',{token})).result.items.length,4);
 const log=[];
 for(let i=1;i<=6;i++)await Promise.all(staff.flatMap(team=>team.map(async(u,j)=>{
   const peerKey=i===6?'seed:'+u.institutionId:'user:'+team[(j+i)%team.length].username;
   const start=performance.now();
   await chat('sendDirect',{...u,peerKey,body:'Coordinación ficticia '+i});log.push(performance.now()-start)
 })));
 assert.equal((await pg.query('select count(*) from hc_direct_messages')).rows[0].count,260);
 for(const [i,team] of staff.entries()){
  await chat('sendDirect',{...team[0],peerKey:'user:'+staff[1-i][0].username,body:'No entregar'},false);
  await chat('sendGlobal',{...team[0],institutionId:staff[1-i][0].institutionId,body:'No entregar'},false);
  for(const u of team)assert((await run('workspace-messages',{...(i?wb:wa),peer:u.username})).messages.some(x=>x.body==='Coordinación ficticia 6'));
 }
 log.sort((a,b)=>a-b);console.log('Mensajes',log.length,'lotes de 52, percentiles locales ms',...[.5,.95,.99].map(t=>Math.round(log[Math.ceil(log.length*t)-1])));
 const trials=[];
 for(let i=0;i<16;i++){
   const alias='caso'+i,password='x',fields={role:i<4?'medico':'cliente',email:alias+'@test.invalid'};
   const created=await support('create',{token,alias,password,fields});assert(/^\d+$/.test(created.result.doc));
   const login=await support('login',{alias,password});assert.equal(login.account.name,alias);trials.push(login.trial);
 }
 for(let i=4;i<16;i++){
   const trial=trials[i],alias='caso'+(i%4),slot=new Date(Date.now()+i*3600000).toISOString();
   const id=(await support('book',{trial,alias,slot})).result.agenda[0].id;
   assert((await support('book',{trial:trials[4+(i-3)%12],alias,slot})).result.conflict);
   assert((await support('book',{trial,alias:'caso'+((i+1)%4),slot})).result.conflict);
   await support('accept',{trial:trials[(i+1)%4],id},403);
   await support('accept',{trial:trials[i%4],id});
   const agenda=(await support('agenda',{trial})).result.agenda;assert.equal(agenda.length,1);assert(agenda[0].accepted);
 }
 for(let i=0;i<108;i++){
   const slot=new Date(Date.now()+(i+100)*3600000).toISOString();
   assert.equal((await support('book',{trial:trials[4],alias:'caso0',slot})).result.agenda.length,i+2);
 }
 assert.equal((await support('agenda',{trial:trials[4]})).result.agenda.length,109);
 console.log('PASS 109 turnos recuperados y 12 choques del cliente con otro profesional');
 console.log('PASS 12 turnos, 12 conflictos y 12 rechazos por profesional incorrecto');
};
