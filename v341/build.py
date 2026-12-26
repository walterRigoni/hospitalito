from pathlib import Path
import hashlib
p=Path('v341')
raw=Path('Hospitalito_v340.html').read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='00949367bdf8cfae0ddfea1f0229583b4ff00068'
s=raw.decode()
def sub(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def block(a,b,new):
 global s
 l=s.index(a);r=s.index(b,l);s=s[:l]+new+s[r:]
sub("Hospitalito v340 ·","Hospitalito v341 ·")
sub("const CURRENT_VERSION = 340;","const CURRENT_VERSION = 341;")
sub("window.HC_DEMO_VERSION='v340';document.title='Hospitalito · Historia Clínica Digital · v340';","window.HC_DEMO_VERSION='v341';document.title='Hospitalito · Historia Clínica Digital · v341';")
a='async function hc337Owner(username,password){'
sub(a,(p/'admin.js').read_text()+'\n'+a)
sub('if($("#loginUser").value.trim().toLowerCase()==="admin"){hc337Admin();return}', 'if($("#loginUser").value.trim().toLowerCase()==="admin"){await admin341($("#loginPass").value);return}')
sub("if(String(username).trim().toLowerCase()==='admin'){hc337Admin();return;}","if(String(username).trim().toLowerCase()==='admin'){return admin341(password);}")
sub('id="device336" class="btn">Administrar este equipo','id="device336" class="btn">Acceso de administrador personal')
sub("try{await req('createInstitution',{token:token(),id:String($('#hc231NewInstId')", "try{await setupCall341('create',{token:token(),id:String($('#hc231NewInstId')")
sub('Guardá la clave inicial antes de crear la institución.','Si la dejás vacía se genera al crear la institución. Para consultarla, abrí su ficha.')
sub('Copiá y entregá la clave de forma segura antes de crear la institución. No se puede recuperar después.','Clave generada. Podrás consultarla en la ficha tras confirmar tu contraseña.')
sub('placeholder="Escribir o generar"','minlength="10" maxlength="160" placeholder="Automática o manual (mínimo 10)"')
a="const form=q('form'),f=form.elements,status=q('[role=status]');"
sub(a,a+"""
   if(inst&&id){
    const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='Ver clave inicial';
    b.onclick=()=>{if(valid())reveal341(id)};form.querySelector('fieldset').append(b);
   }""")
sub('const idleMinutes=()=>{const raw=localStorage.getItem(idleKey())','const idleMinutes=()=>{if(phone341())return 0;const raw=localStorage.getItem(idleKey())')
sub("if(!locked&&Number(localStorage.getItem('hc306.clientIdle.'","if(!phone341()&&!locked&&Number(localStorage.getItem('hc306.clientIdle.'")
a="document.querySelectorAll('#initial341,#cameras341').forEach(d=>{d.close();d.remove()});"
sub('window.hc280Locked=true;lockedUser=', 'window.hc280Locked=true;'+a+'lockedUser=')
sub('window.HC337.leave();const pendingKey=',a+'window.HC337.leave();const pendingKey=')
a='<button class="btn small" id="monRefresh"'
sub(a,'<button class="btn small" id="monCameras" type="button">Cámaras</button>'+a)
a='$("#monRefresh")?.addEventListener("click",renderMonitoring);'
sub(a,'$("#monCameras")?.addEventListener("click",cameras341);'+a)
a=' const protectedWord=/'
sub(a,r""" for(const term of 'abdómenes acentuación ácido ácidos acción activación agitación albúmina alergología alteración ambulatoria analgésico analgésica antibióticas anticoagulación antipirético aplicación autorización bacteriología balón bioquímicos broncoaspiración cardíacos catéteres cefálica células cirugía clínicas coagulación colocación complicación configuración conexión contracción corrección débito decúbito desaturación deshidratación desorientación día diámetros disfunción diurética documentación dosificación ecocardiograma educación elevación embolización emisión endoscópica endovenosa espontánea espontáneo espontáneamente exámenes farmacológico fiebrícula fibrilación fisiológica fisiológico fórmula fórmulas frecuencia gástrica gástrico generación gestión glucémicos gramática hemático hemoglobínico hídrica hiperglucémico hipertensiva hipotérmica hipótesis institución intervención invasión isquémica isquémico lactancia lesión localización máquinas máximo máxima mecánico médicos metodología métodos microbiología mínima mínimo modificación módulo náusea neumonías número números ósea óptimo ortográfico otorrinolaringología oxigenoterapia oxígeno parálisis patología pediátrica petición posición postquirúrgico prescripción presión programación prótesis próxima próximo púrpura punción radiografía radiografías radiología reacción recepción récord recuperación reevaluación régimen región respiración reanimación reintubación repercusión resolución restricción retención rotación sábado selección séptica sesión situación síndrome síntoma síntomas suspensión técnica técnicas teléfono terapéuticas torácica torácico transfusión transmisión tráquea trombólisis última último últimos vómitos'.split(' ')){
  const k=term.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(k!==term)words.set(k,term);
 }
"""+a)
sub("||!/^[a-záéíóúüñA-ZÁÉÍÓÚÜÑ][a-záéíóúüñ]*$/u.test(w)", "||!/^(?:[a-záéíóúüñA-ZÁÉÍÓÚÜÑ][a-záéíóúüñ]*|VIA|DIA|[A-ZÁÉÍÓÚÜÑ]{4,})$/u.test(w)")
sub("oral|venosa|central|perif[eé]rica|a[eé]rea)","oral|venosa|central|perif[eé]rica|a[eé]rea|enteral|parenteral|intravenosa|subcut[aá]nea|intramuscular)")
sub("let value=correction||w;","let value=correction||w;if(correction&&w===w.toLocaleUpperCase('es'))value=correction.toLocaleUpperCase('es');")
sub("try{await setupCall341('create',","const submit=$('#hc231CreateInst');if(submit.disabled)return;submit.disabled=true;try{const result=await setupCall341('create',")
sub("""$('#hc231PlatformMsg').textContent='Institución creada correctamente.';await loadPlatform();}catch(e){$('#hc231PlatformMsg').textContent=e.message||e}""","""const info=$('#hc231PlatformMsg');info.textContent='Institución creada. ';const b=document.createElement('button');b.className='btn';b.textContent='Ver clave inicial';b.type='button';b.onclick=()=>reveal341(result.id);info.append(b);await loadPlatform();}catch(e){$('#hc231PlatformMsg').textContent=e.message||e}finally{submit.disabled=false}""")
a='<button class="hcSettingsBtn primary" data-inst-save="${esc(x.id)}">'
sub(a,'<button class="hcSettingsBtn" type="button" data-initial341="${esc(x.id)}">Ver clave inicial</button>'+a)
a="const isave=e.target.closest('[data-inst-save]');"
sub(a,"const initial=e.target.closest('[data-initial341]');if(initial){reveal341(initial.dataset.initial341);return}"+a)
a="q('#hc280IdleMinutes').onchange=e=>"
sub(a,"if(phone341()){q('#hc280IdleMinutes').disabled=true;q('#hc280IdleMinutes').title='El bloqueo automático por inactividad está desactivado en celulares.';}"+a)
sub('</body>\n</html>', '<style id="surfaces341">\n'+(p/'theme.css').read_text()+'</style>\n</body>\n</html>')
for path in ('Hospitalito_v341.html','index.html'):Path(path).write_bytes(s.encode())
