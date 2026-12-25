/* ---- Ask Claude (hosted page only) ---- */
const ymI=s=>{const m=String(s||'').match(/^(\d{4})-(\d{1,2})$/);return m?(+m[1])*12+(+m[2])-1:null};
const rngIx=(f,t)=>{const a=ymI(f),b=ymI(t);if(a==null&&b==null)return periods().cur.filter(i=>M[i]);const lo=a!=null?a:b,hi=b!=null?b:a;return IDX.filter(i=>i>=lo&&i<=hi).slice(0,36)};
const iso=i=>Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0');
const R0=v=>Math.round(v);
function matchEnts(txt,dept){const t=nA(txt),w=t.split(/[ &]+/).filter(Boolean);let a=ents().filter(e=>e.toks.length&&e.toks.every(x=>w.some(y=>y===x||dice(y,x)>=0.8)));if(dept){const d=nA(dept);a=a.filter(e=>nA(e.dept).includes(d)||d.includes(nA(e.dept)))}return a}
function mkTools(){return [
 {name:'search_dashboard',description:'Runs the dashboard\'s own local search on a question (accounts, departments, hotel totals, periods, vs budget / last year, top increases, stopped outlets). Returns the answer rows as plain text with actual, budget and last-year figures in EGP. Try this first.',inputSchema:{type:'object',properties:{question:{type:'string'}},required:['question']},execute:i=>{const r=answer(String(i.question||''));return r.plain||'No match. Use account_series or period_totals.'}},
 {name:'account_series',description:'Monthly actual and budget figures (EGP) for accounts whose name matches the text, optionally limited to a department name and a month range (YYYY-MM). Returns up to 6 accounts.',inputSchema:{type:'object',properties:{account:{type:'string'},dept:{type:'string'},from:{type:'string'},to:{type:'string'}},required:['account']},execute:i=>{const ix=rngIx(i.from,i.to);return matchEnts(String(i.account),i.dept).slice(0,6).map(e=>({dept:e.dept,account:e.name,group:e.g,months:ix.map(m=>({m:iso(m),actual:R0(sumEnt(e,[m],0)),budget:BM[m]?R0(sumEnt(e,[m],1)):null,last_year:M[m-12]?R0(sumEnt(e,[m-12],0)):null}))}))}},
 {name:'period_totals',description:'Hotel-level totals and per-department revenue and operating expenses (EGP) for a month range (YYYY-MM, defaults to the dashboard selection): actual, budget (months that have one) and last year.',inputSchema:{type:'object',properties:{from:{type:'string'},to:{type:'string'}}},execute:i=>{const ix=rngIx(i.from,i.to),ixB=ix.filter(m=>BM[m]),ixL=ix.filter(m=>M[m-12]).map(m=>m-12),o={period:iso(ix[0])+' to '+iso(ix[ix.length-1]),budget_months:ixB.length};
   const kk=(x,S)=>{const k=kp(x,S);return {revenue:R0(k.rev),operating_expenses:R0(k.exp),gross_profit:R0(k.pr),non_operating:R0(k.no),net_profit:R0(k.net),gross_margin_pct:+k.mg.toFixed(2)}};
   o.actual=kk(ix,M);if(ixB.length){o.budget=kk(ixB,BM);o.actual_same_months_as_budget=kk(ixB,M)}if(ixL.length){o.last_year=kk(ixL,M);o.actual_same_months_as_last_year=kk(ixL.map(m=>m+12),M)}
   o.departments=[...new Set(ents().map(e=>e.dept))].map(d=>({dept:d,revenue:R0(sumDept(d,'rev',ix,0)),opex:R0(sumDept(d,'opx',ix,0)),budget_revenue:ixB.length?R0(sumDept(d,'rev',ixB,1)):null,budget_opex:ixB.length?R0(sumDept(d,'opx',ixB,1)):null})).filter(x=>x.revenue||x.opex);return o}},
 {name:'list_accounts',description:'Lists account names grouped by department (optionally one department), so you can pick exact names. Returns up to 250 compact entries.',inputSchema:{type:'object',properties:{dept:{type:'string'}}},execute:i=>ents().filter(e=>!i.dept||nA(e.dept).includes(nA(String(i.dept)))).slice(0,250).map(e=>e.dept+' | '+e.name+' | '+e.g)}]}
function aiPrompt(q,ctx){const P=periods(),cur=P.cur.filter(i=>M[i]);
  return `You are a financial analyst helping an internal audit team of a hotel-owning company review the management company's P&L. Currency: EGP. Definitions: gross profit = revenue minus operating expenses (direct cost of food and beverage, payroll, P.T & others, other expenses); net profit = gross profit minus non-operating expenses. HR and Cafeteria are allocation departments that net to about zero and are excluded. Data covers ${iso(IDX[0])} to ${iso(LAST)}; the dashboard is currently showing ${iso(cur[0])} to ${iso(cur[cur.length-1])}. ${ctx?'Context (JSON): '+JSON.stringify(ctx):'Use the tools to fetch every number you quote; start with search_dashboard.'} Never invent numbers; if the data cannot answer, say so. Answer in ${LANG==='ar'?'Arabic':'English'}, concisely, with the key figures and what they mean for an auditor. Question: ${q}`}
const KS={get:p=>{try{return sessionStorage.getItem('k_'+p)||localStorage.getItem('k_'+p)||''}catch(e){return ''}},set:(p,v,rem)=>{try{sessionStorage.setItem('k_'+p,v);rem?localStorage.setItem('k_'+p,v):localStorage.removeItem('k_'+p)}catch(e){}}};
const DEFM={claude:'claude-sonnet-5-6',chatgpt:'gpt-6-luna',gemini:'gemini-3.5-flash-lite'};
const MODELS={claude:['claude-sonnet-5-6','claude-opus-5-6','claude-haiku-5-5','claude-fable-5-2'],chatgpt:['gpt-6-luna','gpt-6.1-terra','gpt-6.2-sol','gpt-6.1-sol','gpt-6.3-astra'],gemini:['gemini-3.5-flash-lite','gemini-3.8-flash','gemini-3.6-flash','gemini-3.1-pro-preview']};
function fillModels(p,list){let m='';try{m=localStorage.getItem('m_'+p)}catch(e){}const s=$('#ai-model');s.innerHTML=list.map(x=>`<option value="${htmlEsc(x)}">${htmlEsc(x)}</option>`).join('');s.value=list.includes(m)?m:list.includes(DEFM[p])?DEFM[p]:list[0]}
async function listModels(p,key){
  const get=async(u,h)=>{const r=await fetch(u,{headers:h});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()};
  if(p==='claude')return (await get('https://api.anthropic.com/v1/models?limit=100',{'x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'})).data.map(x=>x.id);
  if(p==='chatgpt')return (await get('https://api.openai.com/v1/models',{'Authorization':'Bearer '+key})).data.map(x=>x.id).filter(x=>/^gpt-/.test(x)&&!/audio|realtime|image|tts|transcribe|search|instruct|codex|cyber|healthcare|-\d{4}/.test(x)).sort().reverse();
  return (await get('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',{'x-goog-api-key':key})).models.filter(x=>(x.supportedGenerationMethods||[]).includes('generateContent')).map(x=>x.name.replace('models/','')).filter(x=>/^gemini-/.test(x)&&!/tts|image|live|audio|embedding|robotics|transcribe|omni/.test(x)).sort().reverse();
}
async function refreshModels(p){const key=KS.get(p)||$('#ai-key').value.trim();if(!key||(window.claude&&window.claude.use))return;try{const l=await listModels(p,key);if(l.length&&$('#ai-prov').value===p)fillModels(p,l)}catch(e){}}
function loadKeyUi(){const p=$('#ai-prov').value;$('#ai-key').value=KS.get(p);$('#ai-rem').checked=true;fillModels(p,MODELS[p]);refreshModels(p)}
const saveKey=()=>{const p=$('#ai-prov').value;KS.set(p,$('#ai-key').value.trim(),$('#ai-rem').checked);try{localStorage.setItem('m_'+p,$('#ai-model').value.trim())}catch(e){}};
['#ai-key','#ai-model','#ai-rem'].forEach(x=>$(x).addEventListener('change',saveKey));
$('#ai-key').addEventListener('change',()=>refreshModels($('#ai-prov').value));
$('#ai-forget').addEventListener('click',()=>{for(const p of Object.keys(DEFM)){try{sessionStorage.removeItem('k_'+p);localStorage.removeItem('k_'+p)}catch(e){}}$('#ai-key').value=''});
$('#ai-prov').addEventListener('change',()=>{try{localStorage.setItem('ai_prov',$('#ai-prov').value)}catch(e){}loadKeyUi()});
const ctxPack=q=>{let loc='';try{loc=answer(q).plain}catch(e){}return {totals:mkTools()[2].execute({}),local_answer:loc}};
const setBusy=b=>{const x=$('#ask-ai');x.querySelector('.ai-l').style.display=b?'none':'';x.querySelector('.ai-s').style.display=b?'':'none'};
async function callExt(prov,key,model,prompt,signal){
  if(prov==='claude'){const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model,max_tokens:4000,messages:[{role:'user',content:prompt}]})});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));return (j.content||[]).map(x=>x.text||'').join('')}
  if(prov==='chatgpt'){const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',signal,headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify({model,messages:[{role:'user',content:prompt}]})});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));return (j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||''}
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent',{method:'POST',signal,headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));
  return ((j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[]).map(x=>x.text||'').join('')}
async function runClaude(q){
  const c=addCard('claude',q);CTL=new AbortController();setBusy(true);setText(c,()=>A2('Claude يفكر…','Claude is thinking…'));
  try{const lim=await SAMPLE.limits().catch(()=>({}));const tools=lim.tools?mkTools():undefined;
    const ctx=tools?null:mkTools()[2].execute({});
    const {text,truncated}=await SAMPLE(aiPrompt(q,ctx),{signal:CTL.signal,tools,modelTier:'default',onText:({text})=>setText(c,text)});
    setText(c,text);finishAI(c,text,truncated)}
  catch(e){const k=e&&e.code;if(k==='cancelled'){setText(c,()=>(e.text||'')||A2('تم الإيقاف.','Stopped.'))}
    else{const m={not_granted:['لم يتم السماح لهذه الصفحة باستخدام Claude.','This page was not allowed to use Claude.'],rate_limited:['عدد الطلبات كبير الآن، حاول لاحقًا.','Too many requests right now; try again later.'],session_expired:['انتهت الجلسة، سجّل الدخول مرة أخرى.','Your session expired; sign in again.']}[k]||['تعذر الحصول على إجابة من Claude.','Could not get an answer from Claude.'];
      setText(c,()=>(e&&e.text?e.text+'\n\n':'')+A2(m[0],m[1]))}}
  finally{CTL=null;setBusy(false)}}
async function runExt(prov,q,key){
  const c=addCard(prov,q);CTL=new AbortController();setBusy(true);setText(c,()=>A2('جارٍ الاتصال…','Connecting…'));
  try{const model=$('#ai-model').value.trim()||DEFM[prov];KS.set(prov,key,$('#ai-rem').checked);try{localStorage.setItem('m_'+prov,model)}catch(e){}
    const text=await callExt(prov,key,model,aiPrompt(q,ctxPack(q)),CTL.signal);setText(c,text||(()=>A2('لم تصل إجابة.','No answer came back.')));if(text)finishAI(c,text,false)}
  catch(e){setText(c,()=>e&&e.name==='AbortError'?A2('تم الإيقاف.','Stopped.'):A2('تعذر الاتصال: ','Request failed: ')+((e&&e.message)||e))}
  finally{CTL=null;setBusy(false)}}
function promptCard(prov,q){
  const c=addCard(prov,q),P=aiPrompt(q,ctxPack(q)),nm=SRC[prov].n(),url=prov==='claude'?'https://claude.ai/new':prov==='chatgpt'?'https://chatgpt.com/':'https://gemini.google.com/app';
  c.body.innerHTML='<div class="sm s1"></div><textarea class="pc-p" rows="5" readonly></textarea><div class="ask-row" style="margin:8px 0"><button type="button" class="icon-btn pc-copy"></button><a class="icon-btn pc-open" target="_blank" rel="noopener"></a></div><div class="sm s2"></div><textarea class="pc-a" rows="4"></textarea><div class="ask-row" style="margin-top:8px"><button type="button" class="icon-btn pc-save"></button></div>';
  const $c=x=>c.body.querySelector(x);
  const lang=()=>{$c('.s1').textContent=A2('الخطوة 1: انسخ الطلب والصقه في '+nm+'. الطلب يحتوي على سؤالك وأرقام ملخصة فقط.','Step 1: copy the prompt and paste it into '+nm+'. It contains your question and summary numbers only.');
    $c('.pc-copy').textContent='📋 '+A2('نسخ الطلب','Copy prompt');$c('.pc-open').textContent='↗ '+A2('فتح','Open')+' '+nm;
    $c('.s2').textContent=A2('الخطوة 2: الصق إجابة '+nm+' هنا لتُحفظ في السجل.','Step 2: paste '+nm+'’s answer here to file it in the log.');
    $c('.pc-a').placeholder=A2('الصق الإجابة هنا','Paste the answer here');$c('.pc-save').textContent='💾 '+A2('حفظ الإجابة','Save answer')};
  $c('.pc-p').value=P;$c('.pc-open').href=url;c.relang=lang;lang();
  $c('.pc-copy').addEventListener('click',async()=>{const ta=$c('.pc-p');let ok=false;try{await navigator.clipboard.writeText(P);ok=true}catch(e){try{ta.select();ok=document.execCommand('copy')}catch(e2){}}$c('.pc-copy').textContent=ok?'✔ '+A2('تم النسخ','Copied'):'📋 '+A2('حدّد النص وانسخه يدويًا','Select the text and copy it manually');if(!ok)ta.select()});
  $c('.pc-save').addEventListener('click',()=>{const a=$c('.pc-a').value.trim();if(!a)return;setText(c,a);finishAI(c,a,false)})}
async function runAI(){
  const q=$('#ask-q').value.trim(),prov=$('#ai-prov').value;if(!q)return;
  if(CTL){CTL.abort();return}speakStop();
  if(prov==='claude'&&SAMPLE)return runClaude(q);
  const hosted=!!(window.claude&&window.claude.use),key=hosted?'':($('#ai-key').value.trim()||KS.get(prov));
  if(!hosted&&key)return runExt(prov,q,key);promptCard(prov,q)}
$('#ask-ai').addEventListener('click',runAI);
(async()=>{try{if(window.claude&&window.claude.use){SAMPLE=await window.claude.use('sample');DICT=await window.claude.use('dictation')}}catch(e){}
  try{const last=localStorage.getItem('ai_prov');if(DEFM[last])$('#ai-prov').value=last}catch(e){}loadKeyUi();setAiUi();
  if(DICT){const mics={'#ask-q':$('#ask-mic'),'#cr-q':$('#cr-mic')};let base='';Object.values(mics).forEach(m=>m.style.display='');
    DICT.onPartial(({text})=>{$(DTGT).value=(base+' '+text).trim()});
    DICT.onFinal(({text})=>{base=(base+text).replace(/^\s+/,'');$(DTGT).value=base});
    DICT.onState(({state,reason})=>{Object.entries(mics).forEach(([k,m])=>{const on=state!=='idle'&&k===DTGT;m.classList.toggle('on',on);m.textContent=on?'⏹':'🎤'});if(state==='idle'&&reason){if(reason==='stopped'||reason==='viewer_stopped'){if(DTGT==='#ask-q'&&$('#ask-q').value.trim())runLocal()}else askHint(reason)}});
    Object.entries(mics).forEach(([k,m])=>m.addEventListener('click',()=>{if(DICT.active()){DICT.stop();return}speakStop();DTGT=k;base=$(k).value.trim();HINT=null;$('#ask-hint').textContent='';$('#cr-status').textContent='';DICT.start({language:LANG==='ar'?'ar':'en'}).catch(e=>{if(e&&e.code!=='stopped')askHint(e.code)})}))}
  else{HINT=()=>A2('الإملاء الصوتي غير متاح هنا. يمكنك الكتابة أو استخدام إملاء النظام (Windows + H).','Voice dictation is not available here. You can type or use your system dictation (Windows + H).');$('#ask-hint').textContent=HINT()}})();
