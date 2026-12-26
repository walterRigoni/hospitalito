const {spawnSync}=require("node:child_process");
const suites=['clinical-v336', 'flows-v336', 'clinical-v335', 'guard-v336', 'roles-v336', 'audit-v336', 'account-alerts-v332', 'layout-v336', 'clinical-v334', 'history', 'clinical-sync', 'work-shift-close', 'protocols', 'prescription-flow', 'access-v311', 'access-v337', 'clinical-scales', 'formats-v313', 'finance', 'doctor-alerts', 'telemedicine-logic', 'service-permissions', 'transactions-v336', 'imaging-portals', 'editor-v333', 'portal-approval-v334', 'portal-identity', 'geolocation', 'telemedicine-private-logic', 'settings-v331', 'review-functions-v343', 'scope-v343', 'print-v336','orders-v338','queues-v338','storage-v338','mobile-v343','sql-v339','nutrition-v339','sync-v339','nutrition-v340','wire-v340','credentials-v343','setup-v343','ui-v343','contrast-v341'];
let errors=[];
for(const suite of suites){
 console.log("»",suite);
 const res=spawnSync(process.execPath,["tests/"+suite+".cjs"],{cwd:__dirname,stdio:"inherit",timeout:240000});
 if(res.status!==0)errors.push(suite);
}
console.log(suites.length-errors.length,"de",suites.length,"verificaciones correctas",errors);
if(errors.length) process.exitCode=1;
