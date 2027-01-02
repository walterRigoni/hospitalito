// Cada decisión administrativa comparte la secuencia de las decisiones clínicas.
const check=(v,status=409)=>{if(!v)throw Object.assign(Error('Operación rechazada'),{status})};
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x);
export function episodes({db,one,all,run,role,clock,audit,cloud,status}){
 db.exec(`CREATE TABLE IF NOT EXISTS people(patient text primary key not null,hc integer not null unique);
 CREATE TABLE IF NOT EXISTS episodes(chart text primary key,number integer unique,admitted integer,bed text,ended integer,
 patient text not null references people(patient),previous text unique references episodes(chart));
 CREATE UNIQUE INDEX IF NOT EXISTS one_open_episode ON episodes(patient) WHERE ended IS NULL;
 CREATE UNIQUE INDEX IF NOT EXISTS one_first_episode ON episodes(patient) WHERE previous IS NULL;
 CREATE INDEX IF NOT EXISTS person_history ON episodes(patient,number);
 CREATE UNIQUE INDEX IF NOT EXISTS bed_unique ON episodes(bed) WHERE ended IS NULL;
 CREATE TABLE IF NOT EXISTS assignments(chart text,user text,PRIMARY KEY(chart,user));
 CREATE TABLE IF NOT EXISTS files(chart text,id text primary key,kind text,author text,at integer,bytes BLOB,digest text);
 CREATE INDEX IF NOT EXISTS chart_files ON files(chart);
 CREATE TRIGGER IF NOT EXISTS audit_immutable BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT,'append only');END;
 CREATE TRIGGER IF NOT EXISTS audit_no_remove BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT,'append only');END;
 CREATE TRIGGER IF NOT EXISTS events_immutable BEFORE UPDATE ON decisions BEGIN SELECT RAISE(ABORT,'append only');END;
 CREATE TRIGGER IF NOT EXISTS events_no_remove BEFORE DELETE ON decisions BEGIN SELECT RAISE(ABORT,'append only');END;`);
 function get(chart){return one('select e.chart,e.number,e.admitted,e.bed,e.ended,p.hc,c.rev from episodes e join people p on p.patient=e.patient join charts c on c.id=e.chart where e.chart=?',chart)}
 function permits(user,chart,edit=false){
  return !!(role(user)&&role(user)!=='admin'&&one('select 1 from assignments where user=? and chart=?',user,chart)&&(!edit||!get(chart)?.ended))
 }
 function roster(user){
  check(role(user),403);
  const admin=role(user)==='admin';
  if(cloud&&!status().online)return [];
  return all('select e.chart,e.number,e.admitted,e.bed,e.ended,p.hc,c.rev from episodes e join people p on p.patient=e.patient join charts c on e.chart=c.id '+(admin?'':'join assignments a on a.chart=e.chart and a.user=? ')+'order by e.ended is not null,e.number desc',...admin?[]:[user])
    .map(e=>admin?{...e,team:all('select user from assignments where chart=? order by user',e.chart).map(x=>x.user)}:e)
 }
 const beds=Array.from({length:30},(_,i)=>['UTI','UCO','UCE'][Math.floor(i/10)]+'-'+(i%10+1));
 function apply(d){
  const {op,user,bed,team}=d.patch;
  check(d.source==='local'&&role(d.user)==='admin'&&d.role==='admin'&&d.result==='ok'&&uuid(d.id)&&Number.isSafeInteger(d.at),403);
  check(['admit','readmit','discharge','transfer','assign','disable'].includes(op),400);
  if(op==='disable'){
   check(user!==d.user&&role(user)&&d.chart==='staff'&&d.base===0,403);
   run('update users set active=0 where name=?',user);
   run('delete from assignments where user=?',user);
   audit(d.user,'disable',user);return
  }
  const c=d.chart;
  let e=get(c);
  if(op==='admit'||op==='readmit'){
   check(!e&&c===d.id&&d.base===0);
   const number=one('select coalesce(max(number),0)+1 n from episodes').n;
   let patient,previous=null;
   if(op==='readmit'){
    previous=d.patch.previous;
    check(uuid(previous)&&Number.isSafeInteger(d.patch.hc),400);
    const prior=one('select e.ended,e.patient,p.hc from episodes e join people p using(patient) where chart=?',previous);
    check(prior?.ended&&prior.ended<=d.at&&prior.hc===d.patch.hc);
    patient=prior.patient;
    check(!one('select 1 from episodes where patient=? and (ended is null or previous=?)',patient,previous))
   }else{
    check(uuid(d.patient)&&d.patient!==c,400);
    patient=d.patient;
    run('insert into people values(?,?)',patient,one('select coalesce(max(hc),0)+1 n from people').n)
   }
   run("insert into charts values(?,0,'{}')",c);
   run('insert into episodes values(?,?,?,NULL,NULL,?,?)',c,number,d.at,patient,previous);
   e=get(c)
  }
  check(e&&!e.ended&&e.rev===d.base&&d.rev===d.base+1);
  if(['admit','readmit','transfer'].includes(op)){
   check(beds.includes(bed)&&bed!==e.bed&&!one('select 1 from episodes where bed=? and ended is null',bed));
   run('update episodes set bed=? where chart=?',bed,c)
  }
  if(op==='discharge'){check(d.at>=e.admitted);run('update episodes set ended=? where chart=?',d.at,c)}
  if(['assign','admit','readmit'].includes(op)){
   check(Array.isArray(team)&&team.length>0&&team.length<=100&&team.length===new Set(team).size&&team.every(n=>typeof n==='string'&&role(n)&&role(n)!=='admin'),400);
   run('delete from assignments where chart=?',c);
   for(const u of team)run('insert into assignments values(?,?)',c,u)
  }
  run('update charts set rev=? where id=?',d.rev,c);audit(d.user,op,c)
 }
 function log(user){
  check(role(user)==='admin',403);
  return all('select at,actor,action,ref from audit order by rowid desc limit 60')
 }
 return {apply,permits,roster,get,beds,log}
}
