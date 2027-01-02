const {spawnSync}=require("node:child_process");
const suites=['tls-v357','cutover-v357','vault-v357','ward-v357','replica-v356','hybrid-v355','bridge-v354','revalidate-v353','authority-v353','egress-v353','calls-v352','exam-v351','hybrid-v349','layout-v348','sim27-v347','portal-v346','controls-v346','phone-v345','reopen-v344','clinical-v336', 'flows-v336', 'clinical-v335', 'guard-v336', 'roles-v336', 'audit-v336', 'account-alerts-v349','first-v344','assisted-v344', 'layout-v336', 'clinical-v334', 'history', 'clinical-sync', 'work-shift-close', 'protocols', 'prescription-flow', 'access-v311','access-v335', 'access-v337', 'clinical-scales', 'formats-v313', 'finance', 'doctor-alerts', 'telemedicine-logic', 'service-permissions', 'transactions-v347','telemedicine-private-login','portal-registration', 'imaging-portals', 'editor-v333', 'portal-approval-v334', 'portal-identity', 'geolocation', 'telemedicine-private-logic', 'settings-v352', 'review-functions-v357', 'scope-v357', 'print-v336','orders-v338','queues-v338','storage-v338','mobile-v344','sql-v339','nutrition-v339','sync-v339','nutrition-v340','wire-v340','credentials-v343','setup-v347','ui-v345','contrast-v341'];
let errors=[];
for(const suite of suites){
 console.log("»",suite);
 const res=spawnSync(process.execPath,["tests/"+suite+".cjs"],{cwd:__dirname,stdio:"inherit",timeout:240000});
 if(res.status!==0)errors.push(suite);
}
console.log(suites.length-errors.length,"de",suites.length,"verificaciones correctas",errors);
if(errors.length) process.exitCode=1;
