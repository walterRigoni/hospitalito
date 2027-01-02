(()=>{
 // Aislado en un marco opaco y sin red. Nada del ensayo se escribe en el navegador.
 for(const k of ['localStorage','sessionStorage']){
  const store=new Map();
  Object.defineProperty(window,k,{value:{
   getItem:x=>store.get(String(x))??null,setItem:(x,v)=>store.set(String(x),String(v)),
   removeItem:x=>store.delete(String(x)),clear:()=>store.clear(),key:i=>[...store.keys()][i]??null,get length(){return store.size}
  }})
 }
 window.fetch=async()=>new Response('{"ok":false}',{status:503,headers:{'content-type':'application/json'}});
})();
