"""Genera la v351 desde la versión publicada anterior."""
from hashlib import sha1
from pathlib import Path
raw = Path("Hospitalito_v350.html").read_bytes()
assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest() == '4272afa219598f455270e801c770db08291f913d'
html = raw.decode()
phrase = Path("Hospitalito_v346.html").read_text().split("const EX_FIS_DEFAULT =",1)[1].split(chr(96),2)[1]
assert len(phrase.splitlines()) == 5
for old, new in [
    ('const EX_FIS_DEFAULT = "";', 'const EX_FIS_DEFAULT = "";\nconst EVO_EXAM_351 = '+repr(phrase)+';'),
    ('evoRenderEditor(null);     // nuevo vacío','evoRenderEditor(null);'),
    ('<textarea id="evo_ef"></textarea>', """<textarea id="evo_ef" rows="7"></textarea>
            <div id="evoReview351" hidden>
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="evoConfirm351" autocomplete="off" style="width:auto;flex:none">
                Revisé el examen físico y confirmo que corresponde a esta evolución.
              </label>
            </div>"""),
    ('if(ef) ef.value = (recOrNull?.data?.ef || (typeof EX_FIS_DEFAULT!=="undefined" ? EX_FIS_DEFAULT : ""));', r"""ef.value = recOrNull === null ? EVO_EXAM_351 : (recOrNull?.data?.ef ?? "");
  const review = wrap.querySelector("#evoReview351");
  const checkExam = wrap.querySelector("#evoConfirm351");
  const normalizeExam = s => s.toLowerCase().replace(/\s+/g, " ").trim();
  const suggestions = EVO_EXAM_351.split("\n").map(line => normalizeExam(line.slice(line.indexOf(":")+1,-1)));
  function needsExamReview(){
    const value = normalizeExam(ef.value);
    return evoUIState === "new" && suggestions.some(line => value.includes(line));
  }
  function updateExamReview(){
    checkExam.checked = false;
    review.hidden = !needsExamReview();
  }
  ef.addEventListener("input", updateExamReview);
  ef.addEventListener("restoreExam", updateExamReview);
  updateExamReview();"""),
    ('if($("#chk_hemo_Estable")?.checked&&$("#chk_hemo_Inestable")?.checked)', """if(needsExamReview() && !checkExam.checked){
      review.hidden = false;
      return HCReview.issue("evoConfirm351","Revisá y confirmá el examen físico antes de guardar.");
    }
    if($("#chk_hemo_Estable")?.checked&&$("#chk_hemo_Inestable")?.checked)"""),
    ("const controls={};root.querySelectorAll('input,textarea,select')", "const controls={};root.querySelectorAll('input:not(#evoConfirm351),textarea,select')"),
    ("root.querySelectorAll('input,textarea,select').forEach((field,index)=>{", "root.querySelectorAll('input:not(#evoConfirm351),textarea,select').forEach((field,index)=>{"),
    ("if(d.attachments){ window.__evoAttach", """root.querySelector('#evo_ef')?.dispatchEvent(new Event('restoreExam'));
 if(d.attachments){ window.__evoAttach"""),
    ('Hospitalito v350 ·', 'Hospitalito v351 ·'),
    ('const CURRENT_VERSION = 350;', 'const CURRENT_VERSION = 351;'),
    ("window.HC_DEMO_VERSION='v350'", "window.HC_DEMO_VERSION='v351'"),
    ("Historia Clínica Digital · v350'", "Historia Clínica Digital · v351'"),
]:
    assert html.count(old) == 1, old
    html = html.replace(old, new)
for path in ('index.html', 'Hospitalito_v351.html'):
    Path(path).write_text(html)
Path('version.json').write_text('{"version":351}\n')
worker = Path('service-worker.js')
worker.write_text(worker.read_text().replace('v350','v351'))
