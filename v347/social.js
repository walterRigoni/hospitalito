(()=>{
'use strict';
const brands={
 wa:['WhatsApp','#087e51','+54 9 351 123 4567'],tel:['Teléfono fijo','#245895','+54 351 123 4567'],mobile:['Celular','#29699a','+54 9 351 123 4567'],
 email:['Correo','#435776','nombre@dominio.com'],instagram:['Instagram','#b41c68','@usuario','instagram.com'],linkedin:['LinkedIn','#0867a3','/in/usuario','linkedin.com'],facebook:['Facebook','#1463da','usuario','facebook.com'],youtube:['YouTube','#de1821','@canal','youtube.com'],telegram:['Telegram','#0976af','@usuario','t.me'],x:['X','#141518','@usuario','x.com'],tiktok:['TikTok','#141518','@usuario','tiktok.com']
};
const E=x=>escHTML(String(x??''));
function normalize(kind,value){
 let v=String(value||'').trim();
 if(!Object.hasOwn(brands,kind)||!v||v.length>240||/[\x00-\x1f]/.test(v))return null;
 if(['wa','mobile','tel'].includes(kind)){
   if(!/^\+?[\d\s().-]+$/.test(v))return null;
   let n=v.replace(/\D/g,'');
   if(n.startsWith('00')){v='+'+n.slice(2);n=n.slice(2)}
   if(!v.startsWith('+')){
     n=n.replace(/^0/,'');
     if(n.length===10)n='54'+n;
     else if(!n.startsWith('54'))return null;
   }
   if(n.startsWith('54')){
     const ar=n.slice(2).replace(/^0/,'');
     if(!/^(?:9)?[1-9]\d{9}$/.test(ar))return null;
     n='54'+(kind!=='tel'&&ar.length===10?'9':'')+ar;
   }
   if(!/^[1-9]\d{7,14}$/.test(n))return null;
   return {value:'+'+n,href:kind==='wa'?'https://wa.me/'+n:'tel:+'+n}
 }
 if(kind==='email'){
   v=v.replace(/^mailto:/i,'').replace(/\s*@\s*/,'@');
   if(!/^[\w.+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(v)||v.includes('..'))return null;
   const [name,host]=v.split('@');v=name+'@'+host.toLowerCase();
   return {value:v,href:'mailto:'+v}
 }
 const host=brands[kind][3];
 v=v.replace(/^(?:https?:\/\/)?(?:www\.|m\.)?/i,'').split(/[?#]/)[0];
 if(v.toLowerCase().startsWith(host+'/'))v=v.slice(host.length+1);
 v=v.replace(/^\/|\/$/g,'').replace(/^@/,'');
 const split=v.split('/');
 if(split.length>2||split.some(x=>!x||x==='.'||x==='..'||!/^[\p{L}\p{N}._-]+$/u.test(x)))return null;
 if(split.length===2&&!((kind==='youtube'&&['channel','c','user'].includes(split[0]))||(kind==='linkedin'&&['in','company','school'].includes(split[0]))))return null;
 if(split.length===1){
   if(kind==='linkedin')v='in/'+v;
   if(['youtube','tiktok'].includes(kind))v='@'+v;
 }
 const href='https://'+host+'/'+v;
 return href.length<=240?{value:href,href}:null
}
function icon(kind,value=''){
 const phone='<path d="M6 4 4 6Q4 16 17 20L20 17 16 14 14 16Q9 14 8 10L10 8Z" fill="white"/>';
 const letter=x=>'<text x="12" y="18" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="17" font-weight="bold">'+x+'</text>';
 let [label,color]=brands[kind],art={
 tel:phone,mobile:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 19h2"/>',wa:'<path d="M3 21l1-5a10 10 0 1 1 4 4z"/><g transform="translate(4 4) scale(.67)">'+phone+'</g>',
 instagram:'<rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4.7"/><circle cx="18" cy="6" r=".6"/>',
 youtube:'<rect x="1" y="5" width="22" height="15" rx="4" fill="white"/><path d="m10 9 6 3.5-6 3.5z" stroke="none" fill="#de1821"/>',
 telegram:'<path d="M2 11 22 3 18 21 10 15 17 8 8 14Z" fill="white"/>',
 email:'<rect x="2" y="5" width="20" height="15" rx="2"/><path d="m2 6 10 8 10-8"/>',
 linkedin:letter('in'),x:letter('𝕏'),facebook:letter('f'),tiktok:'<path d="M14 15V3Q16 8 21 8M14 15a5 5 0 1 1-5-5" stroke-width="3"/>'
 }[kind];
 if(kind==='email'){
  const domain=value.split('@')[1]?.toLowerCase()||'';
  if(/^(gmail|googlemail)\.com$/.test(domain)){label='Gmail';color='#fff';art='<g stroke-width="4"><path d="M3 20V6" stroke="#4285f4"/><path d="M21 6V20" stroke="#34a853"/><path d="m2 6 10 7 10-7" stroke="#d93025"/><path d="M21 5v5" stroke="#fbbc04"/></g>'}
  else if(/^(hotmail|live|outlook|msn)\./.test(domain)){label=domain.startsWith('hotmail')?'Hotmail':'Outlook';color='#0965b4';art='<path d="m10 8 12 1v10H10M10 9l6 5 6-5"/><rect x="1" y="5" width="13" height="15" fill="#064892" stroke="none"/><circle cx="7" cy="12" r="4"/>'}
  else if(domain.startsWith('yahoo.')){label='Yahoo';color='#6100ad';art=letter('y!')}
 }
 return `<span class="brand347" title="${label}" style="background:${color}"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.7" stroke-linejoin="round">${art}</svg></span>`
}
function service(args){
 const seed=window.seed342Account;
 return (seed?seed.social(args):setupCall341('social',{...args,token:token343()})).then(r=>r.result)
}
function notify(s){
 document.getElementById('notice347')?.remove();
 const el=document.createElement('div');el.id='notice347';el.role='status';el.textContent=s;
 document.body.append(el);setTimeout(()=>el.remove(),5600)
}
function dialog(title,body){
 const d=document.createElement('dialog');d.className='sheet347';d.dataset.verbatim='';
 d.innerHTML=`<header><strong>${E(title)}</strong><button type="button" aria-label="Cerrar">×</button></header>${body}`;
 document.body.append(d);d.showModal();d.onclose=()=>d.remove();d.querySelector('button').onclick=()=>d.close();
 const h=d.querySelector('header');
 h.onpointerdown=e=>{
  if(e.target.closest('button'))return;
  const r=d.getBoundingClientRect(),x=e.clientX-r.x,y=e.clientY-r.y;
  h.setPointerCapture(e.pointerId);
  h.onpointermove=f=>Object.assign(d.style,{margin:'0',left:Math.max(0,Math.min(innerWidth-r.width,f.clientX-x))+'px',top:Math.max(0,Math.min(innerHeight-r.height,f.clientY-y))+'px'});
  h.onlostpointercapture=()=>h.onpointermove=null
 };
 return d
}
function editor(save){
 const d=dialog('Agregar contacto',`<form><div class="pick347"><label>Red o medio<select>${Object.entries(brands).map(([k,b])=>`<option value="${k}">${b[0]}</option>`).join('')}</select></label><label>Dirección o número<input type="text" autocomplete="off" required maxlength="240"></label></div>
 <p>Visible para los miembros activos de tus instituciones. Para números de otro país, incluí el prefijo internacional.</p><output role="status"></output>
 <footer><span></span><button class="add347" type="submit">Agregar red social</button></footer></form>`);
 const f=d.querySelector('form'),s=f.querySelector('select'),i=f.querySelector('input'),msg=f.querySelector('output'),b=f.querySelector('button');
 function refresh(){f.querySelector('footer span').innerHTML=icon(s.value,i.value);i.placeholder=brands[s.value][2];msg.textContent=''}
 s.onchange=()=>{i.value='';refresh();i.focus()};i.oninput=refresh;i.onchange=()=>{const n=normalize(s.value,i.value);if(n)i.value=n.value;refresh()};refresh();
 const id=crypto.randomUUID();
 f.onsubmit=async e=>{
   e.preventDefault();const data=normalize(s.value,i.value);
   if(!data){msg.textContent='Revisá el dato. Ejemplo: '+brands[s.value][2];return}
   f.inert=true;msg.textContent='Guardando…';
   try{await save({task:'add',kind:s.value,value:data.value,id});d.close()}catch(err){msg.textContent=err.message;f.inert=false}
 }
}
function strip(host,items,save){
 host.replaceChildren();
 if(save){const plus=document.createElement('button');plus.type='button';plus.className='plus347';plus.textContent='+';plus.setAttribute('aria-label','Agregar red social');plus.onclick=()=>editor(save);host.append(plus)}
 for(const item of items){
   const {kind,value,id}=item,n=normalize(kind,value);
   if(!n)continue;
   const label=brands[kind][0]+' · '+n.value;
   const tile=document.createElement('span');tile.className='tile347';
   tile.innerHTML=`<a aria-label="${E(label)}" title="${E(label)}" href="${E(n.href)}" rel="noopener noreferrer" ${n.href.startsWith('https:')?'target="_blank"':''}>${icon(kind,n.value)}</a>`;
   tile.firstChild.onclick=()=>{notify(label);if(host.closest('dialog'))host.closest('dialog').querySelector('output').textContent=label};
   if(save){
     const del=document.createElement('button');del.type='button';del.setAttribute('aria-label','Eliminar '+label);
     del.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>';
     del.onclick=async()=>{del.disabled=true;try{await save(item.legacy?{task:'add',kind:'hide',value:item.legacy,id:crypto.randomUUID()}:{task:'remove',id})}catch(e){del.disabled=false;notify(e.message)}};
     tile.append(del)
   }
   host.append(tile)
 }
}
function mount(list,fields){
 if(list.querySelector('.strip347'))return;
 const host=document.createElement('div');host.className='strip347';list.prepend(host);
 const empty=document.createElement('details');empty.className='complete347';empty.innerHTML='<summary>Completar perfil</summary><dl class="hc314Profile"></dl>';
 const legacy=[];
 for(const f of fields){
   const row=list.querySelector('[data-hc314-row="'+CSS.escape(f.key)+'"]');
   if(!row)continue;
   if(['phone','email'].includes(f.key)){
     if(f.value)legacy.push({kind:f.key==='phone'?'tel':'email',value:f.value,legacy:f.key});
     row.remove()
   }else if(f.type!=='photo'&&!String(f.value||'').trim()){
     if(!f.editable)row.remove();
     else {empty.lastChild.append(row)}
   }
 }
 if(empty.lastChild.childElementCount)list.append(empty);
 if(window.seed342Account&&!window.seed342Account.linked())return;
 const seed=window.seed342Account,token=token343(),site=seed?.site();
 const live=()=>host.isConnected&&seed===window.seed342Account&&site===seed?.site()&&token===token343()&&!window.hc280Locked;
 let rev=0;
 async function save(args){
  if(!live())throw Error('Volvé a abrir tu perfil.');
  const seq=++rev,res=await service(args);
  if(!live()||seq!==rev)return;
  const items=res.links;
  strip(host,[...legacy.filter(l=>!items.some(i=>i.kind==='hide'&&i.value===l.legacy)),...items],save)
 }
 strip(host,legacy,save);
 save({task:'list'}).catch(()=>{if(live())host.insertAdjacentHTML('beforeend','<small>Redes sin sincronizar</small>')})
}
async function view(m,role,site){
 const src=/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(m.photo||'')?m.photo:'';
 const d=dialog('Perfil de miembro',`<section>${src?'<img alt="" src="'+src+'">':''}<h2>${E(m.name||m.username)}</h2><p>${E([role,m.specialty,m.licenseNumber].filter(Boolean).join(' · '))}</p><div class="strip347"></div><output role="status">Consultando redes…</output></section>`);
 const msg=d.querySelector('output');
 try{const {links}=await service({task:'list',site,peer:m.username});strip(d.querySelector('.strip347'),links);msg.textContent=links.length?'':'Sin redes compartidas'}catch{msg.textContent='Redes no disponibles para esta cuenta.'}
}
window.social347={mount,view,normalize,service};
document.addEventListener('visibilitychange',()=>{if(document.hidden)document.getElementById('notice347')?.remove()});
new MutationObserver(()=>{if(window.hc280Locked||document.body.classList.contains('hc280IsLocked'))document.querySelectorAll('.sheet347').forEach(d=>d.close())}).observe(document.body,{attributes:true,attributeFilter:['class']});
})();
