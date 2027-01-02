const {spawnSync}=require("node:child_process");
const suites=['identity-v358','control-v358','ward-v358','tls-v358','cutover-v358','vault-v358'];
let errors=[];
for(const suite of suites){
 console.log("»",suite);
 const res=spawnSync(process.execPath,["tests/"+suite+".cjs"],{cwd:__dirname,stdio:"inherit",timeout:240000});
 if(res.status!==0)errors.push(suite);
}
console.log(suites.length-errors.length,"de",suites.length,"verificaciones correctas",errors);
if(errors.length) process.exitCode=1;
