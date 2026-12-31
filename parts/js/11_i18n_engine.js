let LANG='ar';try{LANG=localStorage.getItem('lang')==='en'?'en':'ar'}catch(e){}
let RX;
// rebuilt after all files have added their phrases (see 99_init)
const rxBuild=()=>RX=new RegExp('(?<![\\u0600-\\u06FF])(?:'+Object.keys(EN).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\u0600-\\u06FF])','g');
rxBuild();
const trEn=t=>t.replace(RX,m=>EN[m]).replace(/[←→]/g,c=>c==='←'?'→':'←');
const tr=t=>LANG==='en'?trEn(t):t;
const ORIG=new WeakMap(),ARX=/[\u0600-\u06FF]/;
function applyLang(){
  const r=document.documentElement;r.lang=LANG;r.dir=LANG==='en'?'ltr':'rtl';
  document.title=LANG==='en'?EN['نظام مراجعة الأداء المالي للفندق']:'نظام مراجعة الأداء المالي للفندق';
  document.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('on',b.dataset.lang===LANG));
  trTree(document.body);
}
function trNode(n){
  if(/^(SCRIPT|STYLE|BDI)$/.test(n.parentNode.nodeName))return;
  if(!ORIG.has(n)){if(!ARX.test(n.nodeValue))return;ORIG.set(n,n.nodeValue)}
  const v=LANG==='en'?trEn(ORIG.get(n)):ORIG.get(n);if(n.nodeValue!==v)n.nodeValue=v;
}
function trTree(root){
  if(root.nodeType===3){trNode(root);return}
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode()))trNode(n);
}
// Arabic is the source language, so new content only needs translating in English mode.
const ADDED=new Set();let LT=0;
new MutationObserver(ms=>{
  if(LANG!=='en')return;
  for(const m of ms)for(const n of m.addedNodes)ADDED.add(n);
  clearTimeout(LT);LT=setTimeout(()=>{if(LANG==='en')for(const n of ADDED)if(n.isConnected)trTree(n);ADDED.clear()},0);
}).observe(document.body,{childList:true,subtree:true});
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{LANG=b.dataset.lang;try{localStorage.setItem('lang',LANG)}catch(e){}applyLang();if(typeof IDX!=='undefined'&&IDX&&IDX.length){render();drawAccountView()}if(typeof SAL!=='undefined'&&SAL.rows.length){slLang();if($('#pg-salaries').style.display==='block')drawSalaries()}if(typeof AST!=='undefined'&&AST.ok&&$('#pg-assets').style.display==='block')drawAssets();if(typeof IDX!=='undefined'&&IDX&&IDX.length){drawCharts();if($('#pg-history').style.display==='block')drawHist();if($('#pg-budget').style.display==='block')drawBudget(periods());if($('#pg-fb').style.display==='block'){fillFBMonths(+$('#fb-m').value);drawFB()}}}));
