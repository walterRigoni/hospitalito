const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const source=html.slice(html.indexOf('  const unavailable =',html.indexOf('id="hc-v311-ui"')),html.indexOf('  const fonts=window.hc333Families;',html.indexOf('id="hc-v311-ui"')));
const url='https://example.test/hospitalito-login',eu=url+'?forceFunctionRegion=eu-central-1',fallback='https://example.test/hospitalito-auth';
function mock(answers,onLine=true){
 const calls=[],window={};
 vm.runInNewContext(source+';window.run=signIn',{window,URL,AbortSignal,navigator:{onLine},setTimeout:fn=>fn(),fetch:async u=>{calls.push(u);return answers.shift()()}});
 return {calls,run:()=>window.run(eu,fallback,'public-test',{username:'qa',password:'test'})};
}
(async()=>{
 const ok=()=>Response.json({ok:true,user:{username:'qa'},token:'test'});
 const fail=code=>()=>Response.json({ok:false},{status:code});
 const direct=mock([ok]);await direct.run();assert.deepEqual(direct.calls,[url]);
 for(const code of [401,403,402,429,500,503,522,524]){const u=mock([fail(code)]);await assert.rejects(u.run());assert.deepEqual(u.calls,[url])}
 const slow=mock([()=>{throw Object.assign(Error(),{name:'TimeoutError'})},ok]);await assert.rejects(slow.run(),/tiempo/);await slow.run();assert.deepEqual(slow.calls,[url,url]);
 const many=mock([ok]);await Promise.all(Array.from({length:20},many.run));assert.deepEqual(many.calls,[url]);
 const offline=mock([],false);await assert.rejects(offline.run(),/sin conexión/);assert.equal(offline.calls.length,0);
 const bad=mock([()=>Response.json({ok:false,error:'Usuario o contraseña incorrectos.'},{status:400})]);await assert.rejects(bad.run(),/incorrectos/);assert.equal(bad.calls.length,1);
 console.log('PASS autenticación canónica, 20 llamadas concurrentes, offline, credenciales, límite, 5xx, timeout y recuperación');
})().catch(err=>{console.error(err);process.exitCode=1});
