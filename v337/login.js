  let pending337=null;
  async function signIn(url, fallback, key, credentials) {
    if(!navigator.onLine)throw accessFailure(false,offline);
    if(String(credentials.username).toLowerCase().trim()==='admin')throw accessFailure(false,'Abrí Vincular institución.');
    const canonical=new URL(url);
    canonical.searchParams.delete('forceFunctionRegion');
    if(!canonical.pathname.endsWith('/hospitalito-login')||canonical.protocol!=='https:')throw accessFailure(false);
    if(pending337){
      if(pending337.user!==credentials.username||pending337.input.password!==credentials.password)throw accessFailure(false,'Ya hay un ingreso en curso.');
      return pending337.request
    }
    const request=(async()=>{
      try{
        const start=window.performance?.now();
        const response=await fetch(canonical.href,{method:'POST',headers:{'Content-Type':'application/json',apikey:key},cache:'no-store',credentials:'omit',redirect:'error',body:JSON.stringify({username:credentials.username,password:credentials.password,action:'authenticateUser'}),signal:AbortSignal.timeout(7000)});
        const read=window.performance?.now();
        window.HC337?.measure('login-headers',start);
        const session=await accessResponse(response,'authenticateUser');
        window.HC337?.measure('login-read',read,session.requestId);
        if(typeof session.token!=='string'||!session.token||!session.user?.username)throw accessFailure(false);
        window.HC335?.sound('login');return session
      }catch(e){
        if(e.name==='TimeoutError')throw accessFailure(false,accessTimeout);
        if(typeof e.noRetry==='boolean')throw accessFailure(false,e.message);
        throw accessFailure(false,navigator.onLine?unavailable:offline)
      }
    })();
    pending337={user:credentials.username,input:credentials,request};
    try{return await request}finally{pending337=null}
  }

