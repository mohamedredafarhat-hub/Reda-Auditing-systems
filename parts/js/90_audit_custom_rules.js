/* ===== custom audit rules: plain-language criterion -> rule (by Claude) -> findings table ===== */
let CRULES=[],CRC=null;try{CRULES=JSON.parse(localStorage.getItem('audit_rules')||'[]')}catch(e){}
const saveCR=()=>{try{localStorage.setItem('audit_rules',JSON.stringify(CRULES))}catch(e){}};
const CR_M=['actual','vs_budget','vs_last_year','vs_previous_month','vs_avg6'],CR_S=['amount_diff','pct_diff','actual_amount','pct_of_revenue'];
function cleanRule(r){
  if(!r||typeof r!=='object')return {error:A2('الرد ليس قاعدة صالحة.','The reply is not a valid rule.')};
  const o={name:String(r.name||'Custom rule').slice(0,60),kind:['expense','revenue','all'].includes(r.kind)?r.kind:'all',dept:Array.isArray(r.dept)?r.dept.map(String).slice(0,8):[],account_contains:Array.isArray(r.account_contains)?r.account_contains.map(String).slice(0,8):[],
    measure:CR_M.includes(r.measure)?r.measure:'actual',stat:CR_S.includes(r.stat)?r.stat:'actual_amount',op:r.op==='<'?'<':'>',value:Number(r.value),granularity:r.granularity==='month'?'month':'period',min_amount:Math.abs(Number(r.min_amount))||0};
  if(!isFinite(o.value))return {error:A2('القاعدة بدون قيمة حدّية رقمية.','The rule has no numeric threshold.')};
  if((o.stat==='amount_diff'||o.stat==='pct_diff')&&o.measure==='actual')return {error:A2('المقارنة تحتاج مرجعًا (الميزانية أو العام الماضي…).','A comparison needs a reference (budget, last year…).')};
  return {rule:o}}
function crRows(P){
  const out=[];
  CRULES.forEach(cr=>{const r=cr.rule,mine=[];
    const pool=ents().filter(e=>(r.kind==='all'||(r.kind==='revenue'?e.g==='Revenue':OPX.includes(e.g)))
      &&(!r.dept.length||r.dept.some(d=>{const a=nA(e.dept),b=nA(d);return a.includes(b)||b.includes(a)}))
      &&(!r.account_contains.length||r.account_contains.some(t=>{const n=nA(e.name),q=nA(t);return n.includes(q)||q.split(' ').every(w=>w.length<3||n.split(/[ &]+/).some(x=>x===w||dice(x,w)>=0.8))})));
    const base=P.cur.filter(i=>M[i]);const units=r.granularity==='month'?base.map(i=>[i]):(base.length?[base]:[]);
    pool.forEach(e=>units.forEach(ix=>{
      let a=sumEnt(e,ix,0),ref=null,basis='';
      if(r.measure==='vs_budget'){const ib=ix.filter(i=>BM[i]);if(!ib.length)return;a=sumEnt(e,ib,0);ref=sumEnt(e,ib,1);basis='الميزانية'}
      else if(r.measure==='vs_last_year'){const il=ix.filter(i=>M[i-12]);if(!il.length)return;a=sumEnt(e,il,0);ref=sumEnt(e,il.map(i=>i-12),0);basis='العام الماضي'}
      else if(r.measure==='vs_previous_month'){const n=ix.length,pw=Array.from({length:n},(_,k)=>ix[0]-n+k);if(!pw.every(i=>M[i]))return;ref=sumEnt(e,pw,0);basis='الفترة السابقة'}
      else if(r.measure==='vs_avg6'){const pw=Array.from({length:6},(_,k)=>ix[0]-6+k).filter(i=>M[i]);if(pw.length<4)return;ref=sumEnt(e,pw,0)/pw.length*ix.length;basis='متوسط ستة شهور سابقة'}
      let v=null,pct=null;
      if(r.stat==='actual_amount')v=a;
      else if(r.stat==='pct_of_revenue'){const rv=sm(ix,'Revenue');v=rv?a/rv*100:null;pct=v;basis='نسبة من إيراد الفندق'}
      else if(r.stat==='amount_diff')v=a-ref;
      else v=ref?(a-ref)/Math.abs(ref)*100:null;
      if(v==null||Math.abs(a)<r.min_amount)return;
      if(!(r.op==='>'?v>r.value:v<r.value))return;
      mine.push({t:'cr',lbl:r.name,dept:e.dept,acct:e.name,m:ix.length>1?lab(ix[0])+' – '+lab(ix[ix.length-1]):lab(ix[0]),act:a,ref:r.stat==='pct_of_revenue'?null:ref,basis,ui:0,diff:ref!=null&&r.stat!=='pct_of_revenue'?a-ref:null,pct:r.stat==='pct_of_revenue'?pct:(ref!=null?dl(a,ref):null),key:Math.abs(v)})}));
    mine.sort((x,y)=>y.key-x.key);out.push(...mine.slice(0,25))});
  return out}
function crList(){
  const box=$('#cr-rules');box.innerHTML='';if(!CRULES.length)return;
  const h=document.createElement('div');h.className='t';h.textContent=A2('القواعد المخصصة المفعّلة','Active custom rules')+' ('+CRULES.length+')';box.appendChild(h);
  CRULES.forEach(c=>{const d=document.createElement('div');d.className='cr-item';
    d.innerHTML='<div class="cr-t"><b><bdi></bdi></b><div class="mut"><bdi class="ex"></bdi></div><div class="mut"><bdi class="tx"></bdi></div></div><button type="button" class="icon-btn" style="padding:2px 8px">✕</button>';
    d.querySelector('b bdi').textContent=c.rule.name;d.querySelector('.ex').textContent=c.explain||'';d.querySelector('.tx').textContent='“'+c.text+'”';
    d.querySelector('button').addEventListener('click',()=>{CRULES=CRULES.filter(x=>x!==c);saveCR();crList();anomalies(periods())});box.appendChild(d)})}
function crLang(){$('#cr-q').placeholder=A2('مثال: نبّهني لأي بند رواتب في الغرف يزيد عن الميزانية بأكثر من 15% وبفارق فوق 20 ألف','Example: flag any Rooms payroll item that is more than 15% over budget by at least 20 thousand');
  $('#cr-copy').textContent='📋 '+A2('نسخ الطلب','Copy prompt');$('#cr-prompt-note').textContent=A2('الصق هذا الطلب في المحادثة التي بنينا فيها اللوحة ليُنفَّذ التعديل بشكل دائم.','Paste this prompt in the chat where we built the dashboard to make the change permanent.');crList()}
const setCrBusy=b=>{$('#cr-apply .cr-l').style.display=b?'none':'';$('#cr-apply .cr-s').style.display=b?'':'none'};
async function crApply(){
  const q=$('#cr-q').value.trim(),st=$('#cr-status');if(!q)return;
  if(CRC){CRC.abort();return}
  if(!SAMPLE){st.textContent=A2('تحويل النص إلى قاعدة يحتاج Claude وهو متاح في الصفحة المنشورة فقط. استخدم زر تجهيز طلب تعديل الكود.','Turning text into a rule needs Claude, which is available on the hosted page only. Use the Prepare prompt button instead.');return}
  CRC=new AbortController();setCrBusy(true);st.textContent=A2('Claude يحوّل النص إلى قاعدة…','Claude is turning your text into a rule…');
  try{const depts=[...new Set(ents().map(e=>e.dept))],names=[...new Set(ents().map(e=>e.name))].slice(0,320);
    const prompt=`You convert an internal auditor's plain-language criterion for a hotel P&L review into ONE JSON object. Output ONLY the JSON: no prose, no code fences.
Schema: {"rule":{"name":"max 6 words, in the auditor's language","kind":"expense|revenue|all","dept":["department names; [] for all"],"account_contains":["words from account names; [] for all"],"measure":"actual|vs_budget|vs_last_year|vs_previous_month|vs_avg6","stat":"amount_diff|pct_diff|actual_amount|pct_of_revenue","op":">|<","value":0,"granularity":"period|month","min_amount":0},"explain":"one sentence restating the rule, in the auditor's language"}
Meaning: the rule is evaluated for every account (accounts with the same name in one department are merged) over the dashboard's selected period (granularity period) or for each month of it (granularity month). measure picks the reference: vs_budget = budget for the same months; vs_last_year = the same months a year earlier; vs_previous_month = the immediately preceding period of equal length; vs_avg6 = average of the previous six months; actual = no reference. stat: amount_diff = actual minus reference in EGP; pct_diff = (actual - reference) / |reference| * 100; actual_amount = actual in EGP; pct_of_revenue = actual / hotel revenue of the same months * 100. A finding is raised when stat op value (percentages as plain numbers, e.g. 15 for 15%). min_amount ignores accounts whose |actual| is below it (EGP; 20 thousand = 20000). Expense = operating expense accounts; revenue = revenue outlets. Use granularity month only if the auditor talks about months individually.
If the criterion cannot be expressed with these fields (several conditions combined, trends across several months, ratios between two accounts, data we do not have), return {"unsupported":true,"reason":"short reason in the auditor's language"}.
Departments: ${JSON.stringify(depts)}
Account names: ${JSON.stringify(names)}
Auditor's text: ${q}`;
    const {text}=await SAMPLE(prompt,{signal:CRC.signal,modelTier:'default'});
    const m=String(text).match(/\{[\s\S]*\}/);let j=null;try{j=m?JSON.parse(m[0]):null}catch(e){}
    if(!j){st.textContent=A2('لم أستطع قراءة رد Claude كقاعدة. أعد الصياغة أو استخدم زر تجهيز طلب تعديل الكود.','Could not read Claude’s reply as a rule. Rephrase it or use the Prepare prompt button.')}
    else if(j.unsupported){st.textContent=A2('لا يمكن التعبير عن هذا المعيار بالقواعد المتاحة: ','This criterion cannot be expressed with the available rule fields: ')+String(j.reason||'')+' '+A2('اضغط جهّز طلب تعديل الكود لتنفيذه بشكل دائم.','Press Prepare prompt to have it implemented permanently.')}
    else{const c=cleanRule(j.rule||j);
      if(c.error){st.textContent=c.error}
      else{CRULES.push({text:q,explain:String(j.explain||'').slice(0,300),rule:c.rule});saveCR();crList();anomalies(periods());
        const n=crRows(periods()).filter(x=>x.lbl===c.rule.name).length;st.textContent=A2('تم تطبيق القاعدة على جدول الملاحظات أدناه. عدد البنود الظاهرة: ','The rule was applied to the findings table below. Items found: ')+n+(n?'':A2(' — لا توجد بنود تطابق هذه القاعدة في الفترة المحددة حاليًا، جرّب تغيير الفترة.',' — no items match this rule in the current period; try another period.'));$('#cr-q').value=''}}}
  catch(e){const k=e&&e.code;st.textContent=k==='cancelled'?A2('تم الإيقاف.','Stopped.'):(k==='not_granted'?A2('لم يتم السماح لهذه الصفحة باستخدام Claude.','This page was not allowed to use Claude.'):A2('تعذر الحصول على رد من Claude.','Could not get a reply from Claude.'))}
  finally{CRC=null;setCrBusy(false)}}
async function crPromptBuild(){
  const q=$('#cr-q').value.trim(),out=$('#cr-prompt-out'),ta=$('#cr-prompt-ta'),st=$('#cr-status');if(!q)return;
  const base=`You maintain a single-file HTML dashboard (hotel_pl_dashboard.html) that I built with you for the audit team of a hotel-owning company. Add the following criterion to the Audit Report page:

"${q}"

Context:
- The findings table is built by the function anomalies(P) in the page script. Each finding is created with add(type, dept, account, monthLabel, actual, reference, basisLabel, isUiLabel); finding types live in the object T and in the #an-type dropdown. Custom plain-language rules are already supported through crRows(P) for single-account conditions.
- Data structures: ACC and BACC (account-level actual and budget by month index), M and BM (group totals by month index), DR and BDR (department revenue), IDX (sorted month indexes), ents() (accounts merged by department|name), sumEnt(e, monthIndexes, isBudget), kp(), sm(), periods().cur (selected months).
- Gross profit = revenue minus operating expenses (Cost, Payroll, P.T & others, Other Expensess); net profit = gross profit minus NonOp. HR and Cafeteria (Alloc) are excluded.
- Do not change the existing calculation or parsing code. Every Arabic UI string needs an entry in the EN dictionary so English mode stays fully translated. Keep the numbers unchanged: Jan–Oct 2026 revenue 167,494,882.00 and gross profit 83,759,927.20.

Please: (1) restate the criterion precisely and list your assumptions, (2) implement it, (3) test it on the data and show a few resulting findings, (4) publish to the same artifact link.`;
  ta.value=base;out.style.display='';
  if(SAMPLE){st.textContent=A2('Claude يصيغ طلبًا أدق…','Claude is drafting a sharper prompt…');
    try{const r=await SAMPLE('Rewrite the following draft as a clear, complete, self-contained implementation request for the AI that maintains the dashboard. Keep every technical detail, resolve ambiguity by stating explicit assumptions, and add 2-3 test cases with the expected outcome. Output only the prompt text.\n\n'+base,{modelTier:'default'});if(r&&r.text)ta.value=r.text;st.textContent=''}catch(e){st.textContent=A2('تعذّر تحسين الطلب بـ Claude، هذه نسخة جاهزة بدون تحسين.','Claude could not refine the prompt; this is the ready-made version.')}}
  else st.textContent=A2('هذه نسخة جاهزة من الطلب (بدون تحسين Claude).','This is the ready-made prompt (no Claude refinement).')}
$('#cr-apply').addEventListener('click',crApply);$('#cr-prompt').addEventListener('click',crPromptBuild);
$('#cr-copy').addEventListener('click',async()=>{const ta=$('#cr-prompt-ta');let ok=false;try{await navigator.clipboard.writeText(ta.value);ok=true}catch(e){try{ta.select();ok=document.execCommand('copy')}catch(e2){}}$('#cr-copy').textContent=ok?'✔ '+A2('تم النسخ','Copied'):'📋 '+A2('حدّد النص وانسخه يدويًا','Select the text and copy it manually');if(!ok)ta.select()});
