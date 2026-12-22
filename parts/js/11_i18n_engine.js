let LANG='ar';try{LANG=localStorage.getItem('lang')==='en'?'en':'ar'}catch(e){}
const RX=new RegExp('(?<![\\u0600-\\u06FF])(?:'+Object.keys(EN).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\u0600-\\u06FF])','g');
const trEn=t=>t.replace(RX,m=>EN[m]).replace(/[←→]/g,c=>c==='←'?'→':'←');
const tr=t=>LANG==='en'?trEn(t):t;
const ORIG=new WeakMap(),ARX=/[\u0600-\u06FF]/;
function applyLang(){
  const r=document.documentElement;r.lang=LANG;r.dir=LANG==='en'?'ltr':'rtl';
  document.title=LANG==='en'?EN['لوحة مراجعة الأداء المالي للفندق']:'لوحة مراجعة الأداء المالي للفندق';
  document.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('on',b.dataset.lang===LANG));
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){
    if(/^(SCRIPT|STYLE|BDI)$/.test(n.parentNode.nodeName))continue;
    if(!ORIG.has(n)){if(!ARX.test(n.nodeValue))continue;ORIG.set(n,n.nodeValue)}
    const v=LANG==='en'?trEn(ORIG.get(n)):ORIG.get(n);if(n.nodeValue!==v)n.nodeValue=v;
  }
}
let LT=0;new MutationObserver(()=>{clearTimeout(LT);LT=setTimeout(applyLang,0)}).observe(document.body,{childList:true,subtree:true});
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{LANG=b.dataset.lang;try{localStorage.setItem('lang',LANG)}catch(e){}applyLang();if(typeof SAL!=='undefined'&&SAL.rows.length){slLang();if($('#pg-salaries').style.display==='block')drawSalaries()}if(typeof AST!=='undefined'&&AST.ok&&$('#pg-assets').style.display==='block')drawAssets();if(typeof IDX!=='undefined'&&IDX&&IDX.length){drawCharts();if($('#pg-history').style.display==='block')drawHist();if($('#pg-budget').style.display==='block')drawBudget(periods());if($('#pg-fb').style.display==='block'){fillFBMonths(+$('#fb-m').value);drawFB()}}}));
