// Legacy Hospitalito photos are JPEGs exported by canvas, without camera EXIF.
// Keep the original and change orientation losslessly in a private display copy.
const directions=[1,6,3,8];
export function orientedJPEG(src:Uint8Array,turns:number){
  if(!Number.isInteger(turns)||turns<0||turns>3)throw Error('Giro inválido.');
  if(src.length<8||src.length>5000000||src[0]!==255||src[1]!==216||src[2]!==255)
    throw Error('Se necesita una imagen JPEG para guardar el giro.');
  for(let i=2;src[i]===255&&i+4<src.length;){
    if([218,217].includes(src[i+1]))break;
    if(src[i+1]===225&&src[i+4]===69&&src[i+5]===120)throw Error('La foto ya contiene orientación de cámara.');
    const n=src[i+2]*256+src[i+3];if(n<2)throw Error('JPEG inválido.');
    i+=n+2;
  }
  const header=[255,216,255,225,0,34,69,120,105,102,0,0,77,77,0,42,0,0,0,8,0,1,1,18,0,3,0,0,0,1,0,directions[turns],0,0,0,0,0,0];
  const out=new Uint8Array(src.length+header.length-2);
  out.set(header);out.set(src.subarray(2),header.length);
  return out;
}
export async function readRotation(storage:any,path:string){
  const {data:file}=await storage.download(path+'.upright.jpg');
  if(!file)return null;
  const header=new Uint8Array(await file.slice(0,38).arrayBuffer());
  const turns=directions.indexOf(header[31]);
  return turns<0?null:{file,turns};
}
export async function saveRotation(storage:any,path:string,turns:number,base:number){
  if(!Number.isInteger(turns)||turns<0||turns>3)throw Error('Giro inválido.');
  const previous=await readRotation(storage,path);
  if(previous?.turns===turns)return;
  if((previous?.turns||0)!==base)throw Error('Volvé a abrir la foto antes de girarla.');
  const {data}=await storage.download(path);
  if(!data)throw Error('Foto no disponible.');
  const bytes=orientedJPEG(new Uint8Array(await data.arrayBuffer()),turns);
  const {error}=await storage.upload(path+'.upright.jpg',bytes,{upsert:!!previous,contentType:'image/jpeg',cacheControl:'0'});
  if(error)throw Error('No se pudo guardar el giro del DNI.');
}
