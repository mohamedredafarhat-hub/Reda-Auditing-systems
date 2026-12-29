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
  const groups=[];
  const body=items.map(it=>({...it,v:cols.map(c=>value(it.list,c.ix))})).filter(it=>it.v.some(v=>v)).map((it,gi)=>{
    const rows=it.list.map(a=>({a,v:cols.map(c=>value([a],c.ix))})).filter(r=>r.v.some(v=>v)).sort((a,b)=>Math.abs(b.v[0]||0)-Math.abs(a.v[0]||0));
    groups.push({name:it.name,v:it.v,rows:rows.map(r=>({name:r.a.name,v:r.v}))});
    return `<tr class="clk" data-pl-g="${gi}" aria-expanded="false" tabindex="0">${slTd(`<span class="sl-dept-caret">▾</span> <b><bdi>${htmlEsc(it.name)}</bdi></b>`,'tl')}${cells(it.v,it.inv,true)}</tr>`+
      rows.map(r=>`<tr class="pl-acc" hidden>${slTd(`<bdi>${htmlEsc(r.a.name)}</bdi>`,'tl ac')}${cells(r.v,it.inv)}</tr>`).join('');
  });
  const total=cols.map(c=>full(c.ix)?kp(c.ix)[k]:null);
  body.push(`<tr class="grp">${slTd(tr(title),'tl')}${cells(total,cost,true)}</tr>`);
  // month by month for the selected year
  const months=IDX.filter(i=>Math.floor(i/12)===y),mv=i=>M[i]?kp([i])[k]:null;
  const bs=buckets(months),bv=(b,n)=>{const ix=b.ix.map(i=>i-n);return ix.every(i=>M[i])?kp(ix)[k]:null};
  const monthly=bs.map(b=>`<tr${m&&b.ix.includes(P.cur[0])?' class="grp"':''}>${slTd(b.label,'tl')}${cells([bv(b,0),bv(b,12),bv(b,24)],cost)}</tr>`);
  box.innerHTML=`<h2>${tr(title)}<button type="button" class="icon-btn no-print" data-pl-close>${tr('إغلاق')}</button></h2>`
    +`<div class="sm">${tr('المبالغ بالجنيه. اضغط على البند لعرض الحسابات.')} ${tr('الشرطة تعني أن شهور المقارنة غير متاحة.')}</div>`
    +dBox('pl-c1')+dFold(`${tr('الإجمالي')} ${cols[0].h}`,num(total[0])+' '+delta(total[0],total[total.length-2],cost),table(head,body))
    +dBox('pl-c2')+dFold(`${tr(gran==='q'?'المقارنة الربع سنوية':'المقارنة الشهرية')} ${y}`,num(months.every(i=>M[i])&&months.length?kp(months)[k]:null),table([tr('الفترة'),String(y),String(y-1),tr('التغير'),String(y-2),tr('التغير')],monthly));
  // items chart shows the opened item's largest accounts; with all closed, the items
  plChart=g=>{const list=g==null?groups:groups[g].rows.slice(0,10);
    dBar('pl-c1',list.map(x=>tr(x.name)),cols.map((c,n)=>[c.h,list.map(x=>x.v[n])]),true,isPct)};
  plChart(null);
  qDraw('pl-c2',bs.map(b=>b.label),bs.map(b=>bv(b,12)),bs.map(b=>bv(b,0)),bs.map(b=>HASB&&b.ix.every(i=>BM[i])?kp(b.ix,BM)[k]:null),y,isPct);
}
let plChart=null;
function plClick(ev){
  const card=ev.target.closest('[data-pl-k]'),row=ev.target.closest('[data-pl-g]');
  if(card){plOpen=plOpen===card.dataset.plK?null:card.dataset.plK;drawPlDetails();if(plOpen)$('#pl-d').scrollIntoView({behavior:'smooth',block:'nearest'})}
  else if(ev.target.closest('[data-pl-close]')){plOpen=null;drawPlDetails()}
  else if(row){const open=row.getAttribute('aria-expanded')!=='true';row.setAttribute('aria-expanded',open);for(let n=row.nextElementSibling;n&&n.classList.contains('pl-acc');n=n.nextElementSibling)n.hidden=!open;plChart(open?+row.dataset.plG:null)}
}
['#kp','#pl-d'].forEach(id=>{$(id).addEventListener('click',plClick);$(id).addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-pl-k],[data-pl-g]')){e.preventDefault();plClick(e)}})});
Object.assign(EN,{"المبالغ بالجنيه. اضغط على البند لعرض الحسابات.":"Amounts in EGP. Press an item to see its accounts.","الشرطة تعني أن شهور المقارنة غير متاحة.":"A dash means the comparison months are not available.","المقارنة الشهرية":"Monthly comparison","المقارنة الربع سنوية":"Quarterly comparison","الفترة":"Period","إغلاق":"Close"});

// one bar chart per breakdown table; series = [[label, values]]
const dCharts={};
const dBox=id=>`<div class="cv" id="${id}-w"><canvas id="${id}"></canvas></div>`;
function dBar(id,labels,series,horizontal,isPct){
  if(dCharts[id]){dCharts[id].destroy();delete dCharts[id]}
  const cv=document.getElementById(id);if(!cv||typeof Chart==='undefined')return;
  const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim(),mut=css('--mut'),bd=css('--bd'),rtl=document.documentElement.dir==='rtl';
  if(horizontal)cv.parentNode.style.height=Math.max(220,labels.length*(12+series.length*14)+60)+'px';
  const fmt=v=>v==null?'—':isPct?v.toFixed(1)+'%':Math.abs(v)>=1e6?(v/1e6).toFixed(2)+'M':k0(v);
  const val={beginAtZero:true,grid:{color:bd},ticks:{color:mut,callback:fmt}},cat={grid:{display:false},ticks:{color:mut,autoSkip:false}};
  dCharts[id]=new Chart(cv,{type:'bar',
    data:{labels,datasets:series.map(([label,data],n)=>({label,data,backgroundColor:['#3b82f6','#f59e0b','#10b981','#8b5cf6'][n%4],borderRadius:3}))},
    options:{indexAxis:horizontal?'y':'x',responsive:true,maintainAspectRatio:false,
      scales:horizontal?{x:val,y:{...cat,position:rtl?'right':'left'}}:{x:{...cat,reverse:rtl,ticks:{color:mut}},y:val},
      plugins:{legend:{display:series.length>1,rtl,labels:{color:mut}},tooltip:{rtl,callbacks:{label:c=>`${c.dataset.label}: ${fmt(c.raw)}`}}}}});
}

// a table stays folded behind one row that states its total
const dFold=(label,total,html)=>`<details class="fold"><summary><span><span class="sl-dept-caret">▾</span> ${label}</span><b>${total}</b></summary>${html}</details>`;
document.addEventListener('toggle',e=>{if(e.target.matches('details.fold'))fitLater()},true);
Object.assign(EN,{"الإجمالي":"Total"});
