let SPK=false,HINT=null,DTGT='#ask-q';
function speakStop(){try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}SPK=false;$('#say-stop').style.display='none'}
function speak(t){if(!window.speechSynthesis||!t)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=LANG==='ar'?'ar-EG':'en-US';const done=()=>{SPK=false;$('#say-stop').style.display='none'};u.onend=done;u.onerror=done;SPK=true;$('#say-stop').style.display='';speechSynthesis.speak(u)}catch(e){}}
$('#say-stop').addEventListener('click',speakStop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)speakStop()});
/* ---- answer log, organised by source ---- */
const SRC={local:{c:'src-local',n:()=>A2('المكتبة المحلية','Local library')},claude:{c:'src-claude',n:()=>'Claude'},chatgpt:{c:'src-chatgpt',n:()=>'ChatGPT'},gemini:{c:'src-gemini',n:()=>'Gemini'}};
let CARDS=[],FILT='all';
function renderFilter(){
  const box=$('#ask-filter'),cnt={};CARDS.forEach(c=>cnt[c.src]=(cnt[c.src]||0)+1);if(FILT!=='all'&&!cnt[FILT])FILT='all';box.innerHTML='';
  if(CARDS.length){const mkb=(k,t,n)=>{const b=document.createElement('button');b.type='button';b.className='icon-btn fchip'+(FILT===k?' on':'');b.textContent=t+(n!=null?' ('+n+')':'');b.addEventListener('click',()=>{if(n==null){CARDS.forEach(c=>c.el.remove());CARDS=[];FILT='all'}else FILT=k;renderFilter()});box.appendChild(b)};
    mkb('all',A2('الكل','All'),CARDS.length);Object.keys(SRC).filter(k=>cnt[k]).forEach(k=>mkb(k,SRC[k].n(),cnt[k]));mkb('clr','🗑 '+A2('مسح السجل','Clear log'),null)}
  CARDS.forEach(c=>c.el.style.display=(FILT==='all'||FILT===c.src)?'':'none')}
function addCard(src,q){
  const el=document.createElement('div');el.className='ans';el.dataset.src=src;
  el.innerHTML='<div class="ans-h"><span class="src '+SRC[src].c+'"></span><bdi class="ans-q"></bdi><span class="ans-t"></span><button type="button" class="icon-btn ans-x">✕</button></div><div class="ans-b"></div>';
  el.querySelector('.src').textContent=SRC[src].n();el.querySelector('.ans-q').textContent=q;el.querySelector('.ans-t').textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  const c={src,q,el,body:el.querySelector('.ans-b')};
  el.querySelector('.ans-x').addEventListener('click',()=>{el.remove();CARDS=CARDS.filter(x=>x!==c);renderFilter()});
  CARDS.unshift(c);$('#ask-out').prepend(el);if(CARDS.length>30)CARDS.pop().el.remove();renderFilter();return c}
function setText(c,t){c.msgFn=typeof t==='function'?t:null;c.noteFn=null;c.relang=null;c.body.innerHTML='';const b=document.createElement('bdi');b.className='ai-text';b.textContent=typeof t==='function'?t():t;c.body.appendChild(b)}
function finishAI(c,text,trunc){const n=document.createElement('div');n.className='sm';c.noteEl=n;c.noteFn=()=>'— '+A2('إجابة بالذكاء الاصطناعي: راجع الأرقام.','AI-generated answer: please verify the numbers.')+(trunc?' '+A2('(الإجابة مقتطعة)','(answer was cut short)'):'');n.textContent=c.noteFn();c.body.appendChild(n);
  if(window.speechSynthesis){const sb=document.createElement('button');sb.type='button';sb.className='icon-btn say';sb.dataset.say=text;sb.textContent='🔊';sb.style.cssText='padding:2px 8px;font-size:12px';c.body.appendChild(sb)}}
function localHtml(q){let r;try{r=answer(q)}catch(e){return '<div class="sm neg">'+A2('تعذر تحليل السؤال: ','Could not analyse the question: ')+htmlEsc(e.message)+'</div>'}
  return r.miss?'<div class="ask-und">'+A2('لم أفهم السؤال بالبحث المحلي. جرّب إحدى الصيغ بالأعلى، أو اختر ذكاءً اصطناعيًا للأسئلة الحرة.','The local search did not understand this question. Try one of the examples above, or pick an AI for free-form questions.')+'</div>':r.html}
function fixSay(root){root.querySelectorAll('.say').forEach(b=>{if(!window.speechSynthesis)b.style.display='none'})}
function runLocal(){const q=$('#ask-q').value.trim();if(!q)return;speakStop();LASTQ=q;const c=addCard('local',q);c.body.innerHTML=localHtml(q);fixSay(c.body)}
$('#ask-out').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.say');if(b)SPK?speakStop():speak(b.dataset.say)});
const EXS={en:['Banqet Expenses Oct 2026 vs budget','top 10 expense increases vs last year','Electricity monthly 2026','revenue by outlet Jan to Sep 2026','which outlets stopped posting','gross profit and net profit 2026 vs budget','F&B payroll vs last year'],
 ar:['Banqet Expenses أكتوبر 2026 مقابل الميزانية','أعلى 10 زيادات في المصروفات مقابل العام الماضي','Electricity شهريا 2026','أعلى 10 إيرادات منافذ يناير إلى سبتمبر 2026','المنافذ التي توقف ترحيلها','الربح الإجمالي والربح الصافي 2026 مقابل الميزانية','F&B Payroll مقابل العام الماضي']};
function setAiUi(){
  const hosted=!!(window.claude&&window.claude.use);
  $('#ai-note').textContent=hosted?A2('من هذه الصفحة المنشورة لا يمكن الاتصال بـ ChatGPT أو Gemini مباشرة لأن المنصة تمنع الاتصال بمواقع أخرى. اختر ChatGPT أو Gemini ثم انسخ الطلب والصق الإجابة هنا لتُحفظ في السجل، أو نزّل الملف وافتحه على جهازك لربط مفتاح API.','ChatGPT and Gemini cannot be called directly from this hosted page because the platform blocks other sites. Choose ChatGPT or Gemini, copy the prompt and paste the answer back here to file it in the log, or download the file and open it on your computer to connect an API key.'):A2('أدخل مفتاح API الخاص بك لتتم المحادثة مباشرة من هذا الجهاز. يُرسل سؤالك وأرقام ملخصة فقط إلى الشركة المقدّمة. بدون مفتاح ستظهر خطوات نسخ الطلب. اسم النموذج قابل للتعديل لو رفضه الموقع.','Enter your own API key to chat directly from this computer. Only your question and summary numbers are sent to the provider. Without a key you get the copy-prompt steps. The model name is editable if the provider rejects it.');
  $('#ai-keys').style.display=hosted?'none':'';
  $('#lb-key').textContent=A2('مفتاح API','API key');$('#lb-model').textContent=A2('النموذج','Model');$('#lb-rem').textContent=A2('تذكر المفتاح على هذا الجهاز','Remember the key on this computer');
  $('#ai-prov').options[0].textContent='Claude';$('#ai-forget').textContent=A2('مسح المفاتيح المحفوظة','Forget saved keys')}
function askLang(){$('#ask-q').placeholder=A2('اكتب سؤالك أو اضغط الميكروفون','Type your question or press the microphone');
  const ex=$('#ask-ex');ex.innerHTML='';(LANG==='en'?EXS.en:EXS.ar).forEach(t=>{const b=document.createElement('button');b.type='button';b.className='icon-btn';b.textContent=t;b.addEventListener('click',()=>{$('#ask-q').value=t;runLocal()});ex.appendChild(b)});
  CARDS.forEach(c=>{c.el.querySelector('.src').textContent=SRC[c.src].n();if(c.src==='local'){c.body.innerHTML=localHtml(c.q);fixSay(c.body)}else{if(c.msgFn){const b=c.body.querySelector('.ai-text');if(b)b.textContent=c.msgFn()}if(c.noteFn&&c.noteEl)c.noteEl.textContent=c.noteFn();if(c.relang)c.relang()}});renderFilter();setAiUi();$('#ask-hint').textContent=HINT?HINT():'';crLang()}
function askHint(code){const m={unavailable:['الإملاء الصوتي غير متاح بهذه اللغة هنا. جرّب تغيير لغة الصفحة، أو اكتب سؤالك، أو استخدم إملاء النظام (Windows + H).','Voice dictation is not available for this language here. Try switching the page language, type your question, or use your system dictation (Windows + H).'],not_granted:['تم رفض الميكروفون لهذه الصفحة.','Microphone access was declined for this page.'],rate_limited:['حاول مرة أخرى بعد قليل.','Please try again shortly.'],upstream_error:['تعذر تشغيل الميكروفون.','The microphone could not be started.'],no_gesture:['اضغط زر الميكروفون مباشرة.','Press the microphone button directly.']}[code];
  HINT=m?()=>A2(m[0],m[1]):null;$(DTGT==='#cr-q'?'#cr-status':'#ask-hint').textContent=HINT?HINT():''}
$('#ask-btn').addEventListener('click',()=>{const p=$('#ask-panel');p.style.display=p.style.display==='none'?'block':'none';if(p.style.display==='block')$('#ask-q').focus()});
$('#ask-go').addEventListener('click',runLocal);
$('#ask-q').addEventListener('keydown',e=>{if(e.key==='Enter')runLocal()});
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>setTimeout(askLang,0)));