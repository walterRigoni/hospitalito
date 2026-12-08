export function emailAddress(value:unknown){
  const email=String(value??'').trim().toLowerCase();
  if(email.length>100||!/^[a-z0-9][a-z0-9_.+-]{0,63}@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)){
    throw Error('Ingresá un correo electrónico válido.');
  }
  return email;
}

export async function verifiedEmail(c:any,rawEmail:unknown,rawProof:unknown){
  const email=emailAddress(rawEmail);
  const proof=String(rawProof??'');
  if(proof.length>6000||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(proof)){
    throw Error('Abrí el enlace del correo para confirmar la dirección.');
  }
  const {data,error}=await c.auth.getUser(proof);
  const user=data?.user;
  if(error||!user?.email_confirmed_at||String(user.email||'').toLowerCase()!==email){
    throw Error('El enlace no coincide con este correo o ya venció.');
  }
  const tokenPart=proof.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  const claims=JSON.parse(atob(tokenPart));
  const authenticatedByEmail=Array.isArray(claims.amr)&&claims.amr.some((entry:any)=>
    ['otp','magiclink','email'].includes(entry.method)&&Math.abs(Date.now()/1000-Number(entry.timestamp))<=1800
  );
  if(!authenticatedByEmail||!/^[-a-f0-9]{36}$/i.test(claims.session_id||'')){
    throw Error('Pedí un enlace nuevo y usalo dentro de los siguientes 30 minutos.');
  }
  return {email,sessionId:String(claims.session_id)};
}
