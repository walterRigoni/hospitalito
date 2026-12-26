// Negotiate only for this page. No credentials or clinical content in the capability flag.
let gzip340=false;
async function hc340Wire(body){
  if(!gzip340||body.action!=='sync'||!body.rows?.length||typeof CompressionStream!=='function')return JSON.stringify(body);
  const json=JSON.stringify(body.rows);
  const plain=()=>JSON.stringify(body);
  if(json.length<65536||json.length>12582912)return plain();
  try{
    const source=new Blob([json]);
    if(source.size>12582912)return plain();
    const bytes=new Uint8Array(await new Response(source.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    if(bytes.length>3000000||bytes.length*1.5>=source.size)return plain();
    let binary='';
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return JSON.stringify({...body,action:'sync340',rows:undefined,compressedRows:btoa(binary),rowBytes:source.size});
  }catch{return plain()}
}
