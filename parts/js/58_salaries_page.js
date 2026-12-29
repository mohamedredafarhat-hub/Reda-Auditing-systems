// Salaries page drawing. Data + filters live in 35_salaries_data.js.
const slChip=p=>p==null?'<span class="mut">—</span>':`<span class="chip nt">${p>=0?'+':''}${p.toFixed(1)}%</span>`;
const slAgg=rs=>{const a={n:0,earn:0,ded:0,loan:0,tax:0,ins:0,net:0};for(const r of rs){a.n++;a.earn+=r.earn;a.ded+=r.ded;a.loan+=r.loan;a.tax+=r.tax;a.ins+=r.ins;a.net+=r.net}return a};
const slByMonth=rs=>{const m={};for(const r of rs)(m[r.i]=m[r.i]||[]).push(r);return m};
const slTbl=(heads,body)=>`<thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body.join('')}</tbody>`;
const slTd=(v,cls)=>`<td${cls?` class="${cls}"`:''}>${v}</td>`;
const GK={pl:r=>r.pl,dep:r=>r.dep,sec:r=>r.sec};
const SLM={gross:rs=>rs.reduce((a,r)=>a+r.earn,0),net:rs=>rs.reduce((a,r)=>a+r.net,0),avg:rs=>rs.length?rs.reduce((a,r)=>a+r.earn,0)/rs.length:0,head:rs=>rs.length};
const SL_PAL=['#D6AD60','#059669','#d97706','#8b5cf6','#06b6d4','#ef4444','#94a3b8','#20B486'];
// finding thresholds (adjust here)
const SL_LOW_NET=AUDIT_RULES.salaries.lowNet.ratio,SL_JUMP=AUDIT_RULES.salaries.grossJump.ratio,SL_JUMP_MIN=AUDIT_RULES.salaries.grossJump.minDiff;
const SL_FT={neg:'صافي مرتب سالب',zero:'صافي مرتب صفر',low:'صافي أقل من 20% من الإجمالي',up:'قفزة في الإجمالي عن الشهر السابق',down:'انخفاض كبير في الإجمالي عن الشهر السابق'};

function slThemeColors(){const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mut').trim();Chart.defaults.borderColor=cs.getPropertyValue('--bd').trim();return{acc:cs.getPropertyValue('--acc').trim(),bd:cs.getPropertyValue('--bd').trim()}}

function drawSalaries(){
  Object.values(slCharts).forEach(c=>c&&c.destroy());slCharts={};
  ['#sl-kpi','#sl-kpi-d','#sl-dist','#sl-insights','#sl-gdepts','#sl-rank-t','#sl-jl-kpi','#sl-jl-depts','#sl-trf','#sl-find','#sl-fsum','#sl-rec','#sl-rec-d','#sl-bas','#sl-bas-e','#sl-ttl','#sl-chk'].forEach(s=>{const e=$(s);if(e)e.innerHTML=''});
  $('#sl-rank-more').style.display='none';
  slSyncSlicers();
  $('#sl-kpi-d').hidden=true;slKpiData=null;
  if(!SAL.rows.length){$('#sl-note').textContent=tr('لم يتم تحميل ملف الرواتب بعد. اختر ملف الرواتب (شيت Data) مع باقي الملفات.');return}
  const S=slSel(),rows=slRows(S),nm=SAL.months.length;
  $('#sl-note').textContent=`${tr('بيانات الرواتب')}: ${SAL.rows.length.toLocaleString('en-US')} ${tr('سجل')} | ${Object.keys(SAL.emp).length.toLocaleString('en-US')} ${tr('موظف')} | ${slLab(SAL.months[0])} – ${slLab(SAL.months[nm-1])} (${nm} ${tr('شهر')})`;
  if(!rows.length){$('#sl-kpi').innerHTML=`<div class="card warn">${tr('لا توجد بيانات مطابقة للفلاتر المختارة')}</div>`;return}
  const bm=slByMonth(rows),mon=Object.keys(bm).map(Number).sort((a,b)=>a-b),tc=slThemeColors();
  slDrawKpi(rows,bm,mon);slDrawDist(rows,bm,mon,tc);slDrawGroups(rows,bm,mon,tc);slDrawEmployees(rows,S);slDrawRank(rows);slDrawJL(S);const fnd=slDrawFindings(rows,S);slDrawInsights(rows,bm,mon,S,fnd);drawSalChecks(rows,bm,mon,S);
}
function slSyncSlicers(){
  document.querySelectorAll('[data-sl-group]').forEach(b=>{const on=b.dataset.slGroup===slGroup;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  document.querySelectorAll('[data-sl-metric]').forEach(b=>{const on=b.dataset.slMetric===slMetric;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  document.querySelectorAll('[data-sl-emp]').forEach(b=>{const on=b.dataset.slEmp===slEmpMode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  document.querySelectorAll('[data-sl-rank]').forEach(b=>{const on=b.dataset.slRank===slRankBy;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
}

function slDrawKpi(rows,bm,mon){
  const tot=slAgg(rows),la=slAgg(bm[mon[mon.length-1]]),pa=mon.length>1?slAgg(bm[mon[mon.length-2]]):null;
  const share=v=>tot.earn?(v/tot.earn*100).toFixed(1)+'%':'—';
  const mom=k=>pa?`<br>${tr('آخر شهر عن السابق')}: ${slChip(dl(la[k],pa[k]))}`:'';
  const c=slCur();
  const cards=[
    [tr('إجمالي المرتبات (قبل الخصم)'),k0(tot.earn),`${tr('متوسط شهري')}: ${k0(tot.earn/mon.length)} ${c}`+mom('earn'),'k-rev'],
    [tr('صافي المرتبات'),k0(tot.net),`${share(tot.net)} ${tr('من الإجمالي')}`+mom('net'),'k-pr'],
    [tr('الضرائب'),k0(tot.tax),`${share(tot.tax)} ${tr('من الإجمالي')}`+mom('tax'),'k-exp'],
    [tr('التأمينات'),k0(tot.ins),`${share(tot.ins)} ${tr('من الإجمالي')}`+mom('ins'),'k-mg'],
    [tr('الخصومات'),k0(tot.ded),`${share(tot.ded)} ${tr('من الإجمالي')}`+mom('ded'),'k-no'],
    [tr('السلف والقروض'),k0(tot.loan),`${share(tot.loan)} ${tr('من الإجمالي')}`+mom('loan'),'k-ng'],
    [tr('عدد الموظفين (آخر شهر)'),k0(la.n),`${tr('متوسط الإجمالي للموظف')}: ${k0(la.n?la.earn/la.n:0)} ${c}`+(pa?`<br>${tr('آخر شهر عن السابق')}: ${la.n-pa.n>=0?'+':''}${la.n-pa.n}`:''),'k-rev']
  ];
  // service charge: coefficient differs by month; months with no balance sheet are left out
  const q={};for(const i of mon)q[i]=slSCRate(i);
  const cov=mon.filter(i=>q[i]!=null),base=cov.reduce((a,i)=>a+SLM.gross(bm[i]),0),sc=cov.reduce((a,i)=>a+SLM.gross(bm[i])*q[i],0),has=cov.length>0;
  const miss=!has?tr('حمّل ملف الميزانية العمومية لحساب رسم الخدمة.'):cov.length<mon.length?`<span class="warn">${tr('شهور بدون رسم خدمة')}: ${mon.length-cov.length}</span>`:'';
  cards.push([tr('حصيلة رسم الخدمة'),has?k0(sc):'—',(has&&base?`${tr('معامل رسم الخدمة')}: <b>${(sc/base).toFixed(3)}</b> `:'')+miss,'k-pr'],[tr('إجمالي المرتب مع رسم الخدمة'),has?k0(tot.earn+sc):'—',miss,'k-rev']);
  cards[1][2]+=`<br>${tr('الصافي شامل السلف')}: <b>${k0(tot.net+tot.loan)}</b>`;
  const keys=['earn','net','tax','ins','ded','loan','head','sc','esc'];
  slKpiData={rows,bm,mon,q,titles:cards.map(c=>c[0]),keys};
  $('#sl-kpi').innerHTML=[0,7,8,1,6,3,2,4,5].map(i=>`<div class="card clk ${cards[i][3]}" data-sl-kpi="${keys[i]}" role="button" tabindex="0"><div class="mut">${cards[i][0]}</div><div class="big">${cards[i][1]}</div><div class="sm">${cards[i][2]}</div></div>`).join('');
  slDrawKpiDetail();
}

// details behind a summary card: departments, each opening into its employees
let slKpiData=null,slKpiOpen=null;
function slDrawKpiDetail(){
  const box=$('#sl-kpi-d');
  document.querySelectorAll('#sl-kpi [data-sl-kpi]').forEach(c=>{const on=c.dataset.slKpi===slKpiOpen;c.classList.toggle('on',on);c.setAttribute('aria-expanded',on)});
  if(!slKpiOpen||!slKpiData){box.innerHTML='';box.hidden=true;return}
  const {rows,bm,mon,q,titles,keys}=slKpiData,k=slKpiOpen,title=titles[keys.indexOf(k)];
  const head=`<h2>${title}<button type="button" class="icon-btn no-print" data-sl-kclose>${tr('إغلاق')}</button></h2>`;
  const table=(h,body)=>`<div class="sc"><table class="sl-exp">${slTbl(h.map(t=>tr(t)),body)}</table></div>`;
  box.hidden=false;
  const needSC=k==='sc'||k==='esc';
  if(needSC&&!mon.some(i=>q[i]!=null)){box.innerHTML=head+`<div class="sm">${tr('حمّل ملف الميزانية العمومية لحساب رسم الخدمة.')}</div>`;return}
  // tax, insurance, deductions and loans are measured against the gross salary of the same row;
  // the other cards: department share of the total, employee share of the department
  const ofGross=['tax','ins','ded','loan'].includes(k);
  const F=['v','earn','tax','ins','loan','net','cov','sc'];
  const add=(a,r)=>{const c=q[r.i];
    a.v+=k==='head'?1:k==='sc'?r.earn*(c||0):k==='esc'?r.earn*(1+(c||0)):r[k];
    for(const f of ['earn','tax','ins','loan','net'])a[f]+=r[f];
    if(c!=null){a.cov+=r.earn;a.sc+=r.earn*c}};
  const zero=()=>Object.fromEntries(F.map(f=>[f,0]));
  const list=k==='head'?bm[mon[mon.length-1]]:rows,dm={},all=zero();
  for(const r of list){
    const d=dm[r.dep||'—']=dm[r.dep||'—']||{...zero(),e:{}},e=d.e[r.code]=d.e[r.code]||{...zero(),code:r.code,name:r.name,m:[]};
    add(d,r);add(e,r);add(all,r);e.name=r.name;e.m.push(r);
  }
  const pct=(v,of)=>of?(v/of*100).toFixed(1)+'%':'—';
  const coef=a=>a.cov?(a.sc/a.cov).toFixed(3):'—';
  const other=a=>a.earn-a.tax-a.ins-a.loan-a.net; // whatever else separates gross from net
  const cols=k==='net'?['إجمالي المرتبات','الضرائب','التأمينات','السلف والقروض','خصومات أخرى','صافي المرتبات','الصافي شامل السلف','%']
    :k==='sc'?['إجمالي المرتبات','حصيلة رسم الخدمة','معامل رسم الخدمة','% من إجمالي الحصيلة']
    :k==='head'?['عدد الموظفين','%']
    :ofGross?['إجمالي المرتبات','المبلغ','% من إجمالي المرتب']
    :['المبلغ','%'];
  // a = a department or employee; of = what its share is measured against (null = no share shown)
  const cells=(a,of,b)=>{const t=x=>slTd(b?`<b>${x}</b>`:x);
    if(k==='net')return [a.earn,a.tax,a.ins,a.loan,other(a),a.net,a.net+a.loan].map(x=>t(k0(x))).join('')+t(pct(a.net,of));
    if(k==='sc')return t(k0(a.cov))+t(k0(a.sc))+t(coef(a))+t(of==null?'':pct(a.sc,of));
    if(ofGross)return t(k0(a.earn))+t(k0(a.v))+t(pct(a.v,a.earn));
    return t(k0(a.v))+t(pct(a.v,of))};
  const caret='<span class="sl-dept-caret">▾</span> ';
  const groups=[];
  const body=Object.entries(dm).sort((a,b)=>b[1].v-a[1].v).map(([dep,d],gi)=>{
    const es=Object.values(d.e).sort((a,b)=>b.v-a.v||a.name.localeCompare(b.name));
    groups.push({...d,name:dep,es});
    return `<tr class="clk" data-sl-kd="${gi}" aria-expanded="false" tabindex="0">${slTd(`${caret}<b><bdi>${htmlEsc(dep)}</bdi></b> <span class="mut">(${es.length} ${tr('موظف')})</span>`,'tl')}${cells(d,k==='net'?all.net:k==='sc'?all.sc:all.v,true)}</tr>`+
      es.map(e=>{
        const sc=k==='sc';
        const row=`<tr class="sl-kemp${sc?' clk':''}"${sc?' data-sl-ke aria-expanded="false" tabindex="0"':''} hidden>${slTd(`${sc?caret:''}<bdi>${htmlEsc(e.name)}</bdi> <span class="mut">· <bdi>${htmlEsc(e.code)}</bdi></span>`,'tl ac')}${cells(e,sc?null:k==='net'?d.net:d.v)}</tr>`;
        if(!sc)return row;
        return row+[...e.m].sort((a,b)=>a.i-b.i).map(r=>{const c=q[r.i];
          return `<tr class="sl-kmon" hidden>${slTd(slLab(r.i),'tl ac mut')}${slTd(k0(r.earn))}${slTd(c==null?'—':k0(r.earn*c))}${slTd(c==null?'—':c.toFixed(3))}${slTd('')}</tr>`}).join('');
      }).join('');
  });
  const hint=k==='sc'?'اضغط على الإدارة لعرض موظفيها، وعلى الموظف لعرض شهور رسم الخدمة.':'اضغط على الإدارة لعرض موظفيها.';
  box.innerHTML=head+`<div class="sm">${tr(hint)}</div>`+dBox('sl-kc')+dFold(tr('الإجمالي'),k==='net'?`${k0(all.net)} <span class="mut">· ${tr('الصافي شامل السلف')} ${k0(all.net+all.loan)}</span>`
    :k==='sc'?k0(all.sc):ofGross?`${k0(all.v)} <span class="mut">(${pct(all.v,all.earn)})</span>`:k0(all.v),table(['الإدارة / الموظف',...cols],body));
  // departments, or the top 15 employees of the opened department
  slKpiChart=g=>{const list=g==null?groups:groups[g].es.slice(0,15),val=a=>k==='sc'?a.sc:a.v;
    dBar('sl-kc',list.map(a=>a.name),k==='net'?[[tr('صافي المرتبات'),list.map(a=>a.net)],[tr('الصافي شامل السلف'),list.map(a=>a.net+a.loan)]]:[[title,list.map(val)]],true)};
  slKpiChart(null);
}
let slKpiChart=null;
function slKpiClick(ev){
  const card=ev.target.closest('[data-sl-kpi]'),dep=ev.target.closest('[data-sl-kd]'),emp=ev.target.closest('[data-sl-ke]');
  if(card){slKpiOpen=slKpiOpen===card.dataset.slKpi?null:card.dataset.slKpi;slDrawKpiDetail();if(slKpiOpen)$('#sl-kpi-d').scrollIntoView({behavior:'smooth',block:'nearest'})}
  else if(ev.target.closest('[data-sl-kclose]')){slKpiOpen=null;slDrawKpiDetail()}
  else if(dep||emp){
    const tr_=dep||emp,open=tr_.getAttribute('aria-expanded')!=='true';tr_.setAttribute('aria-expanded',open);
    if(dep)slKpiChart(open?+dep.dataset.slKd:null);
    for(let n=tr_.nextElementSibling;n;n=n.nextElementSibling){
      if(n.matches(dep?'[data-sl-kd]':'[data-sl-kd],.sl-kemp'))break;
      if(dep){if(n.matches('.sl-kemp')){n.hidden=!open;if(n.hasAttribute('data-sl-ke'))n.setAttribute('aria-expanded','false')}else n.hidden=true}
      else n.hidden=!open;
    }
  }
}
['#sl-kpi','#sl-kpi-d'].forEach(id=>{$(id).addEventListener('click',slKpiClick);$(id).addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-sl-kpi],[data-sl-kd],[data-sl-ke]')){e.preventDefault();slKpiClick(e)}})});

// Department payroll: donut (top 7 + others) and the full list beside it
function slDrawDist(rows,bm,mon,tc){
  const g={},last={};let tot=0;
  for(const r of rows){const k=r.dep||'—';g[k]=(g[k]||0)+r.earn;tot+=r.earn}
  for(const r of bm[mon[mon.length-1]])last[r.dep||'—']=(last[r.dep||'—']||0)+1;
  const list=Object.entries(g).sort((a,b)=>b[1]-a[1]),top=list.slice(0,7),rest=list.slice(7).reduce((a,x)=>a+x[1],0);
  if(rest>0)top.push([tr('إدارات أخرى'),rest]);
  const pct=v=>tot?(v/tot*100).toFixed(1)+'%':'—',col=top.map((_,i)=>SL_PAL[i%SL_PAL.length]);
  slCharts.donut=new Chart($('#sl-donut'),{type:'doughnut',data:{labels:top.map(x=>x[0]),datasets:[{data:top.map(x=>x[1]),backgroundColor:col,borderWidth:0}]},
    options:{maintainAspectRatio:false,cutout:'62%',plugins:{legend:{position:'bottom'},tooltip:{callbacks:{label:c=>`${c.label}: ${k0(c.raw)} (${pct(c.raw)})`}}}}});
  $('#sl-dist').innerHTML=slTbl([tr('الإدارة'),tr('عدد الموظفين (آخر شهر)'),tr('إجمالي المرتبات'),'%'],list.map(([d,v])=>`<tr>${slTd(htmlEsc(d),'tl')}${slTd(last[d]||0)}${slTd(k0(v))}${slTd(pct(v))}</tr>`));
}

const SL_ML={gross:'إجمالي المرتبات',net:'صافي المرتبات',avg:'متوسط الإجمالي للموظف',head:'عدد الموظفين'};
function slDrawGroups(rows,bm,mon,tc){
  const gk=GK[slGroup],gm={};
  for(const r of rows){const g=gk(r)||'—';((gm[g]=gm[g]||{})[r.i]=gm[g][r.i]||[]).push(r)}
  const val=(g,i)=>gm[g][i]?SLM[slMetric](gm[g][i]):null;
  const lastV=g=>{const ms=Object.keys(gm[g]).map(Number);return SLM.gross(gm[g][Math.max(...ms)])};
  const gs=Object.keys(gm).sort((a,b)=>lastV(b)-lastV(a));
  // chart: top 8 groups, by month or by quarter
  // a quarter adds up pay; headcount is its last month and the average is the mean of its monthly averages
  const per=gran==='m'?mon.map(i=>({ix:[i],label:slLab(i)}))
    :[...new Set(mon.map(i=>Math.floor(i/3)))].map(q=>({ix:mon.filter(i=>Math.floor(i/3)===q),label:`${tr('الربع')} ${q%4+1} ${Math.floor(q/4)}`}));
  const pval=(g,p)=>{const v=p.ix.map(i=>val(g,i)).filter(x=>x!=null);if(!v.length)return null;const t=v.reduce((a,x)=>a+x,0);return slMetric==='head'?v[v.length-1]:slMetric==='avg'?t/v.length:t};
  slCharts.s3=new Chart($('#s3'),{type:'line',data:{labels:per.map(p=>p.label),datasets:gs.slice(0,8).map((g,j)=>({label:g,data:per.map(p=>pval(g,p)),borderColor:SL_PAL[j%SL_PAL.length],backgroundColor:SL_PAL[j%SL_PAL.length],tension:.2,pointRadius:3,spanGaps:false}))},options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y:{grid:{color:tc.bd}}}}});
  $('#sl-s3-h').textContent=`${tr(SL_ML[slMetric])} — ${tr('مجمعة حسب')} ${tr(slGroup==='pl'?'قطاع P&L':slGroup==='dep'?'الإدارة':'القسم الفرعي')}`;
}

function slEmpList(rows){
  const byC={};for(const r of rows)(byC[r.code]=byC[r.code]||[]).push(r);
  return Object.values(byC).map(rs=>{rs.sort((a,b)=>a.i-b.i);const a=rs[0],b=rs[rs.length-1];return{code:a.code,name:b.name,title:(SAL.emp[a.code]||{}).title||'',a,b,n:rs.length,diff:b.earn-a.earn,pct:rs.length>1&&a.earn>0?dl(b.earn,a.earn):null}});
}
// highest increase first, by percentage or by amount; employees with one month only go last
const slRankCmp=(x,y)=>(x.n<2)-(y.n<2)||(slRankBy==='egp'?y.diff-x.diff:(y.pct??-Infinity)-(x.pct??-Infinity))||x.name.localeCompare(y.name);
const slDiff=x=>x.n<2?'—':`<bdi dir="ltr">${x.diff>0?'+':''}${k0(x.diff)}</bdi>`;
function slDrawEmployees(rows,S){
  if(S.emp)slSelEmp=S.emp;
  const lfl=(a,b)=>{const m={};a.forEach(r=>m[r.code]=r.earn);let x=0,y=0;b.forEach(r=>{if(r.code in m){x+=m[r.code];y+=r.earn}});return x?dl(y,x):null};
  const dm={};for(const r of rows)(dm[r.dep||'—']=dm[r.dep||'—']||[]).push(r);
  let total=0;
  const body=Object.keys(dm).sort((a,b)=>a.localeCompare(b)).map(dep=>{
    const rs=dm[dep],ms=[...new Set(rs.map(r=>r.i))].sort((a,b)=>a-b),fi=ms[0],li=ms[ms.length-1],multi=fi!==li;
    const a=rs.filter(r=>r.i===fi),b=rs.filter(r=>r.i===li),ga=SLM.gross(a),gb=SLM.gross(b),dh=b.length-a.length,open=slOpenDeps.has(dep);
    let list=slEmpList(rs);
    if(slEmpMode==='up')list=list.filter(x=>x.diff>0).sort(slRankCmp);
    else if(slEmpMode==='down')list=list.filter(x=>x.diff<0).sort((x,y)=>slRankCmp(y,x));
    else list.sort((x,y)=>x.name.localeCompare(y.name));
    total+=list.length;
    const emps=slTbl(['الموظف','نمو الإجمالي','الزيادة (ج.م)','إجمالي المرتبات (أول)','إجمالي المرتبات (آخر)','الوظيفة','كود الموظف'].map(t=>tr(t)),
      list.map(x=>`<tr class="clk" data-slcode="${htmlEsc(x.code)}" aria-expanded="false" tabindex="0">${slTd('<span class="sl-dept-caret">▾</span> <bdi>'+htmlEsc(x.name)+'</bdi>','tl')}${slTd(slChip(x.pct))}${slTd(slDiff(x))}${slTd(k0(x.a.earn))}${slTd(k0(x.b.earn))}${slTd(htmlEsc(x.title||'—'),'tl')}${slTd(htmlEsc(x.code))}</tr>`));
    return `<tr class="clk" data-sl-dep="${htmlEsc(dep)}" aria-expanded="${open}" tabindex="0">${slTd('<span class="sl-dept-caret">▾</span> <bdi>'+htmlEsc(dep)+'</bdi>','tl')}${slTd(multi?slChip(dl(gb,ga)):'—')}${slTd(multi?`<bdi dir="ltr">${gb>ga?'+':''}${k0(gb-ga)}</bdi>`:'—')}${slTd(k0(ga))}${slTd(k0(gb))}${slTd(a.length)}${slTd(b.length)}${slTd((dh>0?'+':'')+dh)}${slTd(multi?slChip(dl(SLM.avg(b),SLM.avg(a))):'—')}${slTd(multi?slChip(lfl(a,b)):'—')}</tr>`+
      `<tr class="sl-sub"${open?'':' hidden'}><td colspan="10"><div class="sl-panel"><div class="sm mut">${slLab(fi)} – ${slLab(li)}</div>${list.length?`<div class="sc sl-gwrap"><table class="sl-exp">${emps}</table></div>`:`<div class="sl-dept-empty">${tr('لا يوجد موظفين في هذا الترتيب.')}</div>`}</div></td></tr>`;
  });
  $('#sl-gdepts').innerHTML=slTbl(['الإدارة','نمو الإجمالي','الزيادة (ج.م)','إجمالي المرتبات (أول)','إجمالي المرتبات (آخر)','عدد الموظفين (أول)','عدد الموظفين (آخر)','التغير في العدد','نمو المتوسط','نمو نفس الموظفين'].map(t=>tr(t)),body);
  $('#sl-emp-note').textContent=`${tr('عدد الموظفين في النتيجة')}: ${total.toLocaleString('en-US')} | ${tr('اضغط على أي موظف لعرض تاريخ مرتبه كاملًا.')}`;
  if(S.emp)slSelEmp=S.emp;
}
// Service charge of a month: credits of the balance sheet account / all gross salaries of that month
function slSCRate(i){
  if(!BS.ok)return null;
  const a=BS.accounts.find(a=>a.no===AUDIT_RULES.salaries.serviceCharge.account),k=Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0'),n=BS.months.indexOf(k);
  if(!a||n<0)return null;
  const total=SAL.rows.reduce((t,r)=>t+(r.i===i?r.earn:0),0);
  return total>0?a.cr[n]/total:null;
}
function slHistory(code){
  const e=SAL.emp[code];
  const heads=['الشهر','تغير الإجمالي','الزيادة (ج.م)','إجمالي المرتب','صافي المرتب','الخصومات','السلف والقروض','الضرائب','التأمينات','معامل رسم الخدمة','رسم الخدمة','إجمالي المرتب مع رسم الخدمة'].map(t=>tr(t));
  let prev=null;
  const S=slSel(),months=e.months.filter(i=>slInRange(i,S)&&slMatchAttr(e.byMonth[i],S)); // follow the page filters
  const body=months.map(i=>{const r=e.byMonth[i],ch=prev?dl(r.earn,prev.earn):null,d=prev?r.earn-prev.earn:null;prev=r;const q=slSCRate(i),sc=q==null?null:r.earn*q;return`<tr>${slTd(slLab(i),'tl')}${slTd(slChip(ch))}${slTd(d==null?'—':`<bdi dir="ltr">${d>0?'+':''}${k0(d)}</bdi>`)}${slTd(k0(r.earn))}${slTd(k0(r.net))}${slTd(k0(r.ded))}${slTd(k0(r.loan))}${slTd(k0(r.tax))}${slTd(k0(r.ins))}${slTd(q==null?'—':q.toFixed(3))}${slTd(sc==null?'—':k0(sc))}${slTd(sc==null?'—':'<b>'+k0(r.earn+sc)+'</b>')}</tr>`});
  const note=BS.ok?'':`<div class="sm mut">${tr('حمّل ملف الميزانية العمومية لحساب رسم الخدمة.')}</div>`;
  return `${note}<div class="sc"><table>${slTbl(heads,body)}</table></div>`;
}
// all employees ranked by increase: top 10 unless expanded; a row opens the salary history
function slDrawRank(rows){
  const dep={};for(const r of rows)if(!dep[r.code]||r.i>=dep[r.code].i)dep[r.code]=r;
  const list=slEmpList(rows).sort(slRankCmp),at=list.findIndex(x=>x.code===slSelEmp);
  const shown=slRankAll?list:list.slice(0,10);
  if(!slRankAll&&at>=10)shown.push(list[at]); // keep the opened employee visible
  $('#sl-rank-t').innerHTML=slTbl(['#','الموظف','نمو الإجمالي','الزيادة (ج.م)','إجمالي المرتبات (أول)','إجمالي المرتبات (آخر)'].map(t=>tr(t)),shown.map(x=>{
    const open=x.code===slSelEmp;
    return `<tr class="clk" data-sl-row="${htmlEsc(x.code)}" aria-expanded="${open}" tabindex="0">${slTd(list.indexOf(x)+1)}${slTd(`<span class="sl-dept-caret">▾</span> <b><bdi>${htmlEsc(x.name)}</bdi></b><div class="sm mut"><bdi>${htmlEsc(x.title||'—')}</bdi> · <bdi>${htmlEsc(dep[x.code].dep||'—')}</bdi> · <bdi>${htmlEsc(x.code)}</bdi></div>`,'tl')}${slTd(slChip(x.pct))}${slTd(slDiff(x))}${slTd(k0(x.a.earn))}${slTd(k0(x.b.earn))}</tr>`+
      (open?slSubRow(x.code,6):'');
  }));
  const m=$('#sl-rank-more');m.style.display=list.length>10?'':'none';
  m.textContent=slRankAll?tr('عرض أول 10 فقط'):`${tr('عرض كل الموظفين')} (${list.length})`;
}

function slDrawJL(S){
  const ms=SAL.months.filter(i=>slInRange(i,S)),ok=ev=>slInRange(ev.i,S)&&slMatchAttr(ev.row,S);
  const J=SAL.J.filter(ok).sort((a,b)=>b.i-a.i),L=SAL.L.filter(ok).sort((a,b)=>b.i-a.i);
  const hc={};SAL.rows.forEach(r=>{if(slInRange(r.i,S)&&slMatchAttr(r,S))hc[r.i]=(hc[r.i]||0)+1});
  const first=SAL.months[0],last=SAL.months[SAL.months.length-1];
  const avgH=ms.length?ms.reduce((a,i)=>a+(hc[i]||0),0)/ms.length:0;
  const kp2=[[tr('تم تعيينهم'),J.length,'k-pr'],[tr('غادروا'),L.length,'k-exp'],[tr('صافي التغير في العدد'),(J.length-L.length>=0?'+':'')+(J.length-L.length),'k-rev'],[tr('معدل دوران الموظفين (غادروا ÷ متوسط العدد)'),avgH?(L.length/avgH*100).toFixed(1)+'%':'—','k-mg']];
  $('#sl-jl-kpi').innerHTML=kp2.map(([t,v,k])=>`<div class="card ${k}"><div class="mut">${t}</div><div class="big">${v}</div></div>`).join('');
  $('#sl-jl-note').textContent=`${tr('التعيين: أول ظهور للموظف في الرواتب بعد أول شهر في البيانات')} (${slLab(first)}). ${tr('المغادرة: آخر شهر استلم فيه راتبًا قبل آخر شهر في البيانات')} (${slLab(last)}). ${tr('الموظفون الموجودون في أول شهر يُحسبون رصيدًا افتتاحيًا، ولا يمكن معرفة من عُيّن منهم قبل ذلك.')}`;
  const dm={};
  const gd=d=>{const k=d||'—';return dm[k]=dm[k]||{dep:k,hc:{},J:[],L:[]}};
  SAL.rows.forEach(r=>{if(slInRange(r.i,S)&&slMatchAttr(r,S)){const o=gd(r.dep);o.hc[r.i]=(o.hc[r.i]||0)+1}});
  J.forEach(x=>gd(x.row.dep).J.push(x));
  L.forEach(x=>gd(x.row.dep).L.push(x));
  const depts=Object.values(dm).sort((a,b)=>(b.J.length+b.L.length)-(a.J.length+a.L.length)||a.dep.localeCompare(b.dep));
  $('#sl-jl-depts').innerHTML=depts.map(d=>{
    const avg=ms.length?ms.reduce((a,i)=>a+(d.hc[i]||0),0)/ms.length:0;
    const all=[...d.J.map(x=>({...x,t:'J'})),...d.L.map(x=>({...x,t:'L'}))];
    const months=[...new Set(all.map(x=>x.i))].sort((a,b)=>b-a);
    const body=months.map(i=>{
      const rows=all.filter(x=>x.i===i).sort((a,b)=>a.t.localeCompare(b.t)||a.e.name.localeCompare(b.e.name));
      const j=rows.filter(x=>x.t==='J').length,l=rows.length-j;
      return `<div class="sl-mv-month"><span>${slLab(i)}</span><span>${j?`<span class="chip pos">+${j}</span>`:''} ${l?`<span class="chip neg">−${l}</span>`:''}</span></div>`+
        rows.map(x=>`<div class="sl-mv-row"><span class="chip ${x.t==='J'?'pos':'neg'}">${tr(x.t==='J'?'تعيين':'مغادرة')}</span><div class="sl-mv-who"><b>${htmlEsc(x.e.name)}</b><div class="sm mut">${htmlEsc(x.e.title||'—')}</div></div><span class="sl-mv-pay">${k0(x.row.earn)}</span></div>`).join('');
    }).join('');
    const mv=all.length?`<div class="sl-mv-note sm mut">${tr('الراتب: أول شهر للمعين وآخر شهر للمغادر')}</div>${body}`:`<div class="sl-dept-empty">${tr('لا توجد تعيينات أو مغادرات في هذا القسم.')}</div>`;
    return `<details class="sl-dept-card">
      <summary class="sl-dept-head">
        <span class="sl-dept-title"><span class="sl-dept-caret">▾</span><span class="sl-dept-name">${htmlEsc(d.dep)}</span></span>
        <div class="sl-dept-stats">
          <span class="sl-dept-stat">${tr('متوسط العدد الشهري')}: ${avg.toFixed(1)}</span>
          <span class="chip ${d.J.length?'pos':'nt'}">${tr('تم تعيينهم')}: ${d.J.length}</span>
          <span class="chip ${d.L.length?'neg':'nt'}">${tr('غادروا')}: ${d.L.length}</span>
        </div>
      </summary>
      <div class="sl-mv">${mv}</div>
    </details>`;
  }).join('');
     const T=SAL.T.filter(ok).sort((a,b)=>b.i-a.i);
  $('#sl-trf-h').textContent=`${tr('التنقلات الداخلية')} (${T.length})`;
  $('#sl-trf').innerHTML=slTbl([tr('الاسم'),tr('كود الموظف'),tr('من قسم'),tr('إلى قسم'),tr('في شهر'),tr('الإجمالي')],T.map(x=>`<tr>${slTd(htmlEsc(x.e.name),'tl')}${slTd(htmlEsc(x.e.code),'tl')}${slTd(htmlEsc(x.from),'tl')}${slTd(htmlEsc(x.row.sec),'tl')}${slTd(slLab(x.i))}${slTd(k0(x.row.earn))}</tr>`));
}

// Audit flags on individual salary lines
function slDrawFindings(rows,S){
  const pos={};SAL.months.forEach((m,k)=>pos[m]=k);
  const out=[];
  const add=(type,r,note)=>out.push({type,r,note});
  for(const r of rows){
    const brk=`${tr('الخصومات')} ${k0(r.ded)} | ${tr('السلف والقروض')} ${k0(r.loan)} | ${tr('الضرائب')} ${k0(r.tax)} | ${tr('التأمينات')} ${k0(r.ins)}`;
    if(r.net<0)add('neg',r,brk);
    else if(r.net===0&&r.earn>0)add('zero',r,brk);
    else if(r.earn>0&&r.net/r.earn<SL_LOW_NET)add('low',r,`${(r.net/r.earn*100).toFixed(1)}% | ${brk}`);
    const e=SAL.emp[r.code],pm=SAL.months[pos[r.i]-1],p=pm!=null?e.byMonth[pm]:null;
    if(p&&p.earn>0){
      if(r.earn>=p.earn*(1+SL_JUMP)&&r.earn-p.earn>=SL_JUMP_MIN)add('up',r,`${k0(p.earn)} → ${k0(r.earn)} (${slChip(dl(r.earn,p.earn))})`);
      else if(r.earn<=p.earn*(1-SL_JUMP)&&p.earn-r.earn>=SL_JUMP_MIN)add('down',r,`${k0(p.earn)} → ${k0(r.earn)} (${slChip(dl(r.earn,p.earn))})`);
    }
  }
  const cnt={};out.forEach(x=>cnt[x.type]=(cnt[x.type]||0)+1);
  $('#sl-fsum').innerHTML=`<button type="button" class="fb-slicer${slFType===''?' on':''}" data-sl-ftype="">${tr('كل الملاحظات')} (${out.length})</button>`+Object.keys(SL_FT).map(k=>`<button type="button" class="fb-slicer${slFType===k?' on':''}" data-sl-ftype="${k}">${tr(SL_FT[k])} (${cnt[k]||0})</button>`).join('');
  const sh=(slFType?out.filter(x=>x.type===slFType):out).sort((a,b)=>b.r.i-a.r.i||Object.keys(SL_FT).indexOf(a.type)-Object.keys(SL_FT).indexOf(b.type));
  const lim=150;
  $('#sl-find-note').textContent=`${tr('عدد الملاحظات')}: ${sh.length.toLocaleString('en-US')}`+(sh.length>lim?` | ${tr('المعروض أول')} ${lim}`:'')+` | ${tr('هذه مؤشرات للمراجعة وليست أخطاء مؤكدة')}`;
  $('#sl-find').innerHTML=slTbl([tr('النوع'),tr('الشهر'),tr('الاسم'),tr('القسم الفرعي'),tr('الإجمالي'),tr('صافي المرتب'),tr('تفاصيل الملاحظة')],sh.slice(0,lim).map(x=>`<tr class="clk" data-slcode="${htmlEsc(x.r.code)}">${slTd(tr(SL_FT[x.type]),'tl')}${slTd(slLab(x.r.i),'tl')}${slTd(htmlEsc(x.r.name),'tl')}${slTd(htmlEsc(x.r.sec),'tl')}${slTd(k0(x.r.earn))}${slTd(k0(x.r.net))}${slTd(x.note,'tl')}</tr>`));
  return{cnt,total:out.length};
}

function slDrawInsights(rows,bm,mon,S,fnd){
  const out=[],f=mon[0],l=mon[mon.length-1],fa=slAgg(bm[f]),la=slAgg(bm[l]),multi=mon.length>1;
  if(multi){
    const g=dl(la.earn,fa.earn),dh=la.n-fa.n;
    out.push(fbInsight(tr('تغير إجمالي المرتبات'),`${slLab(f)} ➜ ${slLab(l)}: ${k0(fa.earn)} ➜ ${k0(la.earn)} (${slChip(g)}) | ${tr('عدد الموظفين')}: ${fa.n} ➜ ${la.n} (${dh>=0?'+':''}${dh})`,Math.abs(g||0)>=15?'warn':''));
    const ma={};bm[f].forEach(r=>ma[r.code]=r.earn);let sa=0,sb=0,n=0;bm[l].forEach(r=>{if(r.code in ma){sa+=ma[r.code];sb+=r.earn;n++}});
    if(sa)out.push(fbInsight(tr('نمو نفس الموظفين'),`${n} ${tr('موظفًا موجودون في الشهرين')}: ${slChip(dl(sb,sa))} ${tr('مقابل نمو متوسط الفرد الكلي')} ${slChip(dl(la.n?la.earn/la.n:0,fa.n?fa.earn/fa.n:0))}. ${tr('الفرق بين الرقمين سببه التعيينات والمغادرات وليس الزيادات.')}`));
    if(fa.loan>0&&la.loan>=fa.loan*1.5)out.push(fbInsight(tr('السلف والقروض'),`${k0(fa.loan)} ➜ ${k0(la.loan)} (${slChip(dl(la.loan,fa.loan))}). ${tr('ارتفاع السلف يستحق مراجعة سياسة الموافقة والسداد.')}`,'warn'));
    const rt=(a,k)=>a.earn?(a[k]/a.earn*100).toFixed(1)+'%':'—';
    out.push(fbInsight(tr('نسبة الضرائب والتأمينات من الإجمالي'),`${tr('الضرائب')}: ${rt(fa,'tax')} ➜ ${rt(la,'tax')} | ${tr('التأمينات')}: ${rt(fa,'ins')} ➜ ${rt(la,'ins')} | ${tr('الخصومات والسلف')}: ${rt({earn:fa.earn,x:fa.ded+fa.loan},'x')} ➜ ${rt({earn:la.earn,x:la.ded+la.loan},'x')}`));
  }
  const pl={};bm[l].forEach(r=>pl[r.pl]=(pl[r.pl]||0)+r.earn);const top=Object.entries(pl).sort((a,b)=>b[1]-a[1])[0];
  if(top&&la.earn)out.push(fbInsight(tr('أكبر قطاع في المرتبات (آخر شهر)'),`${htmlEsc(top[0])}: ${(top[1]/la.earn*100).toFixed(1)}% ${tr('من إجمالي المرتبات')}`));
  const dq=[];
  if(SAL.aliased)dq.push(`${SAL.aliased} ${tr('سطرًا اختلفت فيه تسمية الإدارة (مثل Food & Beverage و F&B) وتم توحيدها')}`);
  if(SAL.noTitle)dq.push(`${SAL.noTitle} ${tr('موظفًا بدون وظيفة في شيت Employes')}`);
  if(SAL.dups)dq.push(`${SAL.dups} ${tr('سجلًا مكررًا لنفس الموظف والشهر تم جمعه')}`);
  if(SAL.bad)dq.push(`${SAL.bad} ${tr('سطرًا بدون تاريخ صالح تم استبعاده')}`);
  if(dq.length)out.push(fbInsight(tr('جودة البيانات'),dq.join(' | ')));
  $('#sl-insights').innerHTML=out.join('');
}

// ---- events ----
function slLang(){
  if(!SAL.rows.length)return;
  const f=$('#sl-from').value,t=$('#sl-to').value;
  slFillMonths(f,t);slFillFilters(false);
}
['#sl-from','#sl-to','#sl-pl','#sl-dep','#sl-sec'].forEach(id=>$(id).addEventListener('change',()=>{
  if(id==='#sl-pl'||id==='#sl-dep')slFillFilters(false);else if(id==='#sl-sec')slFillEmp();
  slSelEmp=null;drawSalaries();
}));
['#sl-en','#sl-ec'].forEach(id=>$(id).addEventListener('change',()=>{const v=$(id).value;$('#sl-en').value=v;$('#sl-ec').value=v;slSelEmp=v||null;drawSalaries()}));
$('#sl-reset').addEventListener('click',()=>{if(!SAL.rows.length)return;initSalaries()});
function slTab(t){
  $('#pg-salaries').dataset.tab=t;
  document.querySelectorAll('[data-sltab-go]').forEach(x=>x.classList.toggle('on',x.dataset.sltabGo===t));
}
// open / close the salary history right under the pressed row, without redrawing the page
const slSubRow=(code,cols)=>`<tr class="sl-sub"><td colspan="${cols}"><div class="sl-panel">${slHistory(code)}</div></td></tr>`;
function slToggleRow(row){
  const code=row.dataset.slRow||row.dataset.slcode,open=row.getAttribute('aria-expanded')!=='true';
  const top=row.getBoundingClientRect().top;
  if(row.dataset.slRow!==undefined){ // ranking: one employee open at a time
    row.parentNode.querySelectorAll(':scope>tr.sl-sub').forEach(x=>{x.previousElementSibling.setAttribute('aria-expanded','false');x.remove()});
    slSelEmp=open?code:null;
  }else if(!open)row.nextElementSibling.remove();
  row.setAttribute('aria-expanded',open);
  if(open)row.insertAdjacentHTML('afterend',slSubRow(code,row.cells.length));
  window.scrollBy(0,row.getBoundingClientRect().top-top); // the pressed row stays where it was
  if(open)slReveal(row);
}
// only when the row is too low to show anything under it, move it up
function slReveal(row){
  const box=row.closest('.sc'),low=()=>row.getBoundingClientRect().bottom>Math.min(box.getBoundingClientRect().bottom,innerHeight)-220;
  if(!low())return;
  box.scrollTop+=row.getBoundingClientRect().top-box.getBoundingClientRect().top-44;
  if(low())window.scrollBy(0,row.getBoundingClientRect().top-innerHeight*.35);
}
// from the checks list: go to the employee in the ranking table
function slOpenEmp(code){
  slSelEmp=code;slTab('growth');drawSalaries();
  const row=[...document.querySelectorAll('[data-sl-row]')].find(r=>r.dataset.slRow===code);
  if(!row)return;
  row.scrollIntoView({block:'center'});slReveal(row);row.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sl-group],[data-sl-metric],[data-sl-emp],[data-sl-rank],[data-sl-ftype],[data-slcode],[data-sl-row]');if(!b)return;
  if(b.matches('tr[data-sl-row]')||b.matches('#sl-gdepts tr[data-slcode]')){slToggleRow(b);return}
  if(b.dataset.slcode){slOpenEmp(b.dataset.slcode);return}
  if(b.dataset.slGroup)slGroup=b.dataset.slGroup;
  else if(b.dataset.slMetric)slMetric=b.dataset.slMetric;
  else if(b.dataset.slEmp)slEmpMode=b.dataset.slEmp;
  else if(b.dataset.slRank)slRankBy=b.dataset.slRank;
  else if(b.dataset.slFtype!==undefined)slFType=b.dataset.slFtype;
  drawSalaries();
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;const r=e.target.closest&&e.target.closest('tr[data-sl-row],tr[data-slcode]');if(!r)return;
  e.preventDefault();r.matches('[data-sl-row],#sl-gdepts [data-slcode]')?slToggleRow(r):slOpenEmp(r.dataset.slcode);
});
$('#sl-rank-more').addEventListener('click',()=>{slRankAll=!slRankAll;drawSalaries()});

document.querySelectorAll('[data-sltab-go]').forEach(b=>b.addEventListener('click',()=>{
  $('#pg-salaries').dataset.tab=b.dataset.sltabGo;
  document.querySelectorAll('[data-sltab-go]').forEach(x=>x.classList.toggle('on',x===b));
  slSelEmp=null;drawSalaries();window.scrollTo(0,0);
}));
$('#sl-more').addEventListener('click',()=>{const all=$('#sl-kpi').classList.toggle('all');$('#sl-more').textContent=tr(all?'إخفاء باقي الأرقام':'عرض باقي الأرقام')});

// expand / collapse a department's employees
function slToggleDep(row){
  const d=row.dataset.slDep,open=!slOpenDeps.has(d);open?slOpenDeps.add(d):slOpenDeps.delete(d);
  row.setAttribute('aria-expanded',open);row.nextElementSibling.hidden=!open;
}
$('#sl-gdepts').addEventListener('click',e=>{const r=e.target.closest('[data-sl-dep]');if(r)slToggleDep(r)});
$('#sl-gdepts').addEventListener('keydown',e=>{const r=e.target.closest('[data-sl-dep]');if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();slToggleDep(r)}});

