// details behind each financial performance card: by item (opening into accounts) and by month, against the two previous years
let plOpen=null;
function drawPlDetails(){
  const box=$('#pl-d');
  document.querySelectorAll('#kp [data-pl-k]').forEach(c=>{const on=c.dataset.plK===plOpen;c.classList.toggle('on',on);c.setAttribute('aria-expanded',on)});
  if(!plOpen||!IDX||!IDX.length){box.innerHTML='';box.hidden=true;return}
  box.hidden=false;
  const k=plOpen,P=periods(),y=+$('#y').value,m=+$('#m').value,isPct=k==='mg'||k==='ng',cost=k==='exp'||k==='no';
  const title={rev:'الإيراد',exp:'المصروفات التشغيلية',pr:'الربح الإجمالي',no:'المصروفات غير التشغيلية',net:'الربح الصافي',mg:'هامش الربح الإجمالي',ng:'هامش الربح الصافي'}[k];
  // a period counts only when every one of its months is loaded, so the comparison stays like for like
  const back=n=>P.cur.map(i=>i-n),full=ix=>ix.every(i=>M[i]);
  const cols=[{h:m?lab(P.cur[0]):String(y),ix:P.cur}];
  if(m)cols.push({h:lab(P.cur[0]-1),ix:back(1)});
  for(const n of [1,2])cols.push({h:m?lab(P.cur[0]-12*n):String(y-n),ix:back(12*n)});
  const delta=(a,b,inv)=>a==null||b==null?'—':isPct?pp(a-b):chip(dl(a,b),inv);
  const num=v=>v==null?'—':isPct?v.toFixed(1)+'%':k0(v);
  const cells=(vals,inv,b)=>vals.map((v,n)=>slTd(b?`<b>${num(v)}</b>`:num(v))+(n?slTd(delta(vals[0],v,inv)):'')).join('');
  const head=[tr('البند'),cols[0].h,...cols.slice(1).flatMap(c=>[c.h,tr('التغير')])];
  const table=(h,body)=>`<div class="sc"><table class="sl-exp">${slTbl(h,body)}</table></div>`;
  // item rows: revenue by department, costs by group, profit by everything that makes it up
  const acc=Object.values(ACC),sum=(list,ix)=>ix.reduce((t,i)=>t+list.reduce((a,x)=>a+(x.s[i]||0),0),0);
  const byG=g=>({name:GL[g]||tr('المصروفات غير التشغيلية'),list:acc.filter(a=>a.g===g),inv:g!=='Revenue'});
  const items=k==='rev'?[...new Set(acc.filter(a=>a.g==='Revenue').map(a=>a.dept))].map(d=>({name:d,list:acc.filter(a=>a.g==='Revenue'&&a.dept===d),inv:false}))
    :k==='exp'?OPX.map(byG):k==='no'?[byG('NonOp')]
    :['Revenue',...OPX,...(k==='net'||k==='ng'?['NonOp']:[])].map(byG);
  const value=(list,ix)=>{if(!full(ix))return null;const v=sum(list,ix);if(!isPct)return v;const r=sm(ix,'Revenue');return r?v/r*100:null};
  const body=items.map(it=>({...it,v:cols.map(c=>value(it.list,c.ix))})).filter(it=>it.v.some(v=>v)).map(it=>{
    const rows=it.list.map(a=>({a,v:cols.map(c=>value([a],c.ix))})).filter(r=>r.v.some(v=>v)).sort((a,b)=>Math.abs(b.v[0]||0)-Math.abs(a.v[0]||0));
    return `<tr class="clk" data-pl-g aria-expanded="false" tabindex="0">${slTd(`<span class="sl-dept-caret">▾</span> <b><bdi>${htmlEsc(it.name)}</bdi></b>`,'tl')}${cells(it.v,it.inv,true)}</tr>`+
      rows.map(r=>`<tr class="pl-acc" hidden>${slTd(`<bdi>${htmlEsc(r.a.name)}</bdi>`,'tl ac')}${cells(r.v,it.inv)}</tr>`).join('');
  });
  const total=cols.map(c=>full(c.ix)?kp(c.ix)[k]:null);
  body.push(`<tr class="grp">${slTd(tr(title),'tl')}${cells(total,cost,true)}</tr>`);
  // month by month for the selected year
  const months=IDX.filter(i=>Math.floor(i/12)===y),mv=i=>M[i]?kp([i])[k]:null;
  const monthly=months.map(i=>`<tr${m&&i===P.cur[0]?' class="grp"':''}>${slTd(mshort(i),'tl')}${cells([mv(i),mv(i-12),mv(i-24)],cost)}</tr>`);
  box.innerHTML=`<h2>${tr(title)}<button type="button" class="icon-btn no-print" data-pl-close>${tr('إغلاق')}</button></h2>`
    +`<div class="sm">${tr('المبالغ بالجنيه. اضغط على البند لعرض الحسابات.')} ${tr('الشرطة تعني أن شهور المقارنة غير متاحة.')}</div>`
    +table(head,body)
    +`<h3>${tr('المقارنة الشهرية')}</h3>`
    +table([tr('الشهر'),String(y),String(y-1),tr('التغير'),String(y-2),tr('التغير')],monthly);
}
function plClick(ev){
  const card=ev.target.closest('[data-pl-k]'),row=ev.target.closest('[data-pl-g]');
  if(card){plOpen=plOpen===card.dataset.plK?null:card.dataset.plK;drawPlDetails();if(plOpen)$('#pl-d').scrollIntoView({behavior:'smooth',block:'nearest'})}
  else if(ev.target.closest('[data-pl-close]')){plOpen=null;drawPlDetails()}
  else if(row){const open=row.getAttribute('aria-expanded')!=='true';row.setAttribute('aria-expanded',open);for(let n=row.nextElementSibling;n&&n.classList.contains('pl-acc');n=n.nextElementSibling)n.hidden=!open}
}
['#kp','#pl-d'].forEach(id=>{$(id).addEventListener('click',plClick);$(id).addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-pl-k],[data-pl-g]')){e.preventDefault();plClick(e)}})});
Object.assign(EN,{"المبالغ بالجنيه. اضغط على البند لعرض الحسابات.":"Amounts in EGP. Press an item to see its accounts.","الشرطة تعني أن شهور المقارنة غير متاحة.":"A dash means the comparison months are not available.","المقارنة الشهرية":"Monthly comparison","إغلاق":"Close"});
