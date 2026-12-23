// Salaries page drawing. Data + filters live in 35_salaries_data.js.
const slChip=p=>p==null?'<span class="mut">—</span>':`<span class="chip nt">${p>=0?'+':''}${p.toFixed(1)}%</span>`;
const slAgg=rs=>{const a={n:0,earn:0,ded:0,loan:0,tax:0,ins:0,net:0};for(const r of rs){a.n++;a.earn+=r.earn;a.ded+=r.ded;a.loan+=r.loan;a.tax+=r.tax;a.ins+=r.ins;a.net+=r.net}return a};
const slByMonth=rs=>{const m={};for(const r of rs)(m[r.i]=m[r.i]||[]).push(r);return m};
const slTbl=(heads,body)=>`<thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body.join('')}</tbody>`;
const slTd=(v,cls)=>`<td${cls?` class="${cls}"`:''}>${v}</td>`;
const GK={pl:r=>r.pl,dep:r=>r.dep,sec:r=>r.sec};
const SLM={gross:rs=>rs.reduce((a,r)=>a+r.earn,0),net:rs=>rs.reduce((a,r)=>a+r.net,0),avg:rs=>rs.length?rs.reduce((a,r)=>a+r.earn,0)/rs.length:0,head:rs=>rs.length};
const SL_PAL=['#272C6A','#059669','#d97706','#8b5cf6','#06b6d4','#ef4444','#94a3b8','#105129'];
// finding thresholds (adjust here)
const SL_LOW_NET=0.2,SL_JUMP=0.25,SL_JUMP_MIN=1000;
const SL_FT={neg:'صافي مرتب سالب',zero:'صافي مرتب صفر',low:'صافي أقل من 20% من الإجمالي',up:'قفزة في الإجمالي عن الشهر السابق',down:'انخفاض كبير في الإجمالي عن الشهر السابق'};

function slThemeColors(){const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mut').trim();Chart.defaults.borderColor=cs.getPropertyValue('--bd').trim();return{acc:cs.getPropertyValue('--acc').trim(),bd:cs.getPropertyValue('--bd').trim()}}

function drawSalaries(){
  Object.values(slCharts).forEach(c=>c&&c.destroy());slCharts={};
  ['#sl-kpi','#sl-insights','#sl-month','#sl-pivot','#sl-growth','#sl-emp','#sl-jl-kpi','#sl-jl-month','#sl-jl-depts','#sl-trf','#sl-find','#sl-fsum','#sl-rec','#sl-rec-d','#sl-bas','#sl-bas-e','#sl-ttl','#sl-chk'].forEach(s=>{const e=$(s);if(e)e.innerHTML=''});
  $('#sl-edet').style.display='none';
  slSyncSlicers();
  if(!SAL.rows.length){$('#sl-note').textContent=tr('لم يتم تحميل ملف الرواتب بعد. اختر ملف الرواتب (شيت Data) مع باقي الملفات.');return}
  const S=slSel(),rows=slRows(S),nm=SAL.months.length;
  $('#sl-note').textContent=`${tr('بيانات الرواتب')}: ${SAL.rows.length.toLocaleString('en-US')} ${tr('سجل')} | ${Object.keys(SAL.emp).length.toLocaleString('en-US')} ${tr('موظف')} | ${slLab(SAL.months[0])} – ${slLab(SAL.months[nm-1])} (${nm} ${tr('شهر')})`;
  if(!rows.length){$('#sl-kpi').innerHTML=`<div class="card warn">${tr('لا توجد بيانات مطابقة للفلاتر المختارة')}</div>`;return}
  const bm=slByMonth(rows),mon=Object.keys(bm).map(Number).sort((a,b)=>a-b),tc=slThemeColors();
  slDrawKpi(rows,bm,mon);slDrawCharts(bm,mon,tc);slDrawMonthTable(bm,mon);slDrawGroups(rows,bm,mon,tc);slDrawEmployees(rows,S,tc);slDrawJL(S);const fnd=slDrawFindings(rows,S);slDrawInsights(rows,bm,mon,S,fnd);drawSalChecks(rows,bm,mon,S);
}
function slSyncSlicers(){
  document.querySelectorAll('[data-sl-group]').forEach(b=>{const on=b.dataset.slGroup===slGroup;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  document.querySelectorAll('[data-sl-metric]').forEach(b=>{const on=b.dataset.slMetric===slMetric;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  document.querySelectorAll('[data-sl-emp]').forEach(b=>{const on=b.dataset.slEmp===slEmpMode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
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
  $('#sl-kpi').innerHTML=cards.map(([t,v,s,k])=>`<div class="card ${k}"><div class="mut">${t}</div><div class="big">${v}</div><div class="sm">${s}</div></div>`).join('');
}

function slDrawCharts(bm,mon,tc){
  const labels=mon.map(slLab),ag=mon.map(i=>slAgg(bm[i])),k=v=>v.map(x=>x/1000);
  const ds=(label,key,color)=>({label:tr(label),data:k(ag.map(a=>a[key])),backgroundColor:color,borderRadius:2});
  slCharts.s1=new Chart($('#s1'),{type:'bar',data:{labels,datasets:[ds('صافي المرتبات','net','#059669'),ds('الضرائب','tax','#d97706'),ds('التأمينات','ins','#8b5cf6'),ds('الخصومات','ded','#ef4444'),ds('السلف والقروض','loan','#94a3b8')]},options:{maintainAspectRatio:false,scales:{x:{stacked:true,grid:{display:false}},y:{stacked:true,grid:{color:tc.bd}}}}});
  slCharts.s2=new Chart($('#s2'),{type:'bar',data:{labels,datasets:[
    {label:tr('عدد الموظفين'),data:ag.map(a=>a.n),backgroundColor:tc.acc+'88',borderRadius:4,yAxisID:'y'},
    {type:'line',label:tr('متوسط الإجمالي للموظف'),data:ag.map(a=>a.n?a.earn/a.n:null),borderColor:'#d97706',backgroundColor:'#d97706',tension:.2,pointRadius:3,yAxisID:'y2'}]},
    options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y:{grid:{color:tc.bd},beginAtZero:true},y2:{position:'right',grid:{drawOnChartArea:false}}}}});
}

function slDrawMonthTable(bm,mon){
  const heads=[tr('الشهر'),tr('عدد الموظفين'),tr('إجمالي المرتبات'),tr('الخصومات'),tr('السلف والقروض'),tr('الضرائب'),tr('التأمينات'),tr('صافي المرتبات'),tr('متوسط الصافي للموظف'),tr('تغير الإجمالي')];
  let prev=null;
  const body=mon.map(i=>{const a=slAgg(bm[i]),ch=prev?dl(a.earn,prev.earn):null;prev=a;return`<tr>${slTd(slLab(i),'tl')}${slTd(k0(a.n))}${slTd(k0(a.earn))}${slTd(k0(a.ded))}${slTd(k0(a.loan))}${slTd(k0(a.tax))}${slTd(k0(a.ins))}${slTd(k0(a.net))}${slTd(k0(a.n?a.net/a.n:0))}${slTd(slChip(ch))}</tr>`});
  const t=slAgg(mon.flatMap(i=>bm[i]));
  body.push(`<tr class="grp">${slTd(tr('الإجمالي'),'tl')}${slTd('—')}${slTd(k0(t.earn))}${slTd(k0(t.ded))}${slTd(k0(t.loan))}${slTd(k0(t.tax))}${slTd(k0(t.ins))}${slTd(k0(t.net))}${slTd('—')}${slTd('—')}</tr>`);
  $('#sl-month').innerHTML=slTbl(heads,body);
}

const SL_ML={gross:'إجمالي المرتبات',net:'صافي المرتبات',avg:'متوسط الإجمالي للموظف',head:'عدد الموظفين'};
function slDrawGroups(rows,bm,mon,tc){
  const gk=GK[slGroup],gm={};
  for(const r of rows){const g=gk(r)||'—';((gm[g]=gm[g]||{})[r.i]=gm[g][r.i]||[]).push(r)}
  const val=(g,i)=>gm[g][i]?SLM[slMetric](gm[g][i]):null;
  const lastV=g=>{const ms=Object.keys(gm[g]).map(Number);return SLM.gross(gm[g][Math.max(...ms)])};
  const gs=Object.keys(gm).sort((a,b)=>lastV(b)-lastV(a));
  const fmt=v=>v==null?'—':k0(v);
  // chart: top 8 groups
  slCharts.s3=new Chart($('#s3'),{type:'line',data:{labels:mon.map(slLab),datasets:gs.slice(0,8).map((g,j)=>({label:g,data:mon.map(i=>val(g,i)),borderColor:SL_PAL[j%SL_PAL.length],backgroundColor:SL_PAL[j%SL_PAL.length],tension:.2,pointRadius:3,spanGaps:false}))},options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y:{grid:{color:tc.bd}}}}});
  $('#sl-s3-h').textContent=`${tr(SL_ML[slMetric])} — ${tr('مجمعة حسب')} ${tr(slGroup==='pl'?'قطاع P&L':slGroup==='dep'?'الإدارة':'القسم الفرعي')}`;
  // pivot group x month
  const heads=[tr(slGroup==='pl'?'قطاع P&L':slGroup==='dep'?'الإدارة':'القسم الفرعي'),...mon.map(slLab),tr('النمو من أول شهر لآخر شهر')];
  const body=gs.map(g=>{const vs=mon.map(i=>val(g,i)),ok=vs.filter(v=>v!=null),gr=ok.length>1?dl(ok[ok.length-1],ok[0]):null;return`<tr>${slTd(htmlEsc(g),'tl')}${vs.map(v=>slTd(fmt(v))).join('')}${slTd(slChip(gr))}</tr>`});
  const tv=mon.map(i=>SLM[slMetric](bm[i])),tg=tv.length>1?dl(tv[tv.length-1],tv[0]):null;
  body.push(`<tr class="grp">${slTd(tr('الإجمالي'),'tl')}${tv.map(v=>slTd(fmt(v))).join('')}${slTd(slChip(tg))}</tr>`);
  $('#sl-pivot').innerHTML=slTbl(heads,body);
  // growth summary (first vs last month of each group) incl. like-for-like (same employees in both months)
  const gh=[tr(slGroup==='pl'?'قطاع P&L':slGroup==='dep'?'الإدارة':'القسم الفرعي'),tr('من شهر'),tr('إلى شهر'),tr('عدد الموظفين (أول / آخر)'),tr('إجمالي المرتبات (أول)'),tr('إجمالي المرتبات (آخر)'),tr('نمو الإجمالي'),tr('متوسط الفرد (أول / آخر)'),tr('نمو المتوسط'),tr('نمو نفس الموظفين')];
  const lfl=(a,b)=>{const ma={};a.forEach(r=>ma[r.code]=r.earn);let sa=0,sb=0;b.forEach(r=>{if(r.code in ma){sa+=ma[r.code];sb+=r.earn}});return sa?dl(sb,sa):null};
  const rowFor=(label,a,b,fi,li)=>{
    const sa=SLM.gross(a),sb=SLM.gross(b),aa=SLM.avg(a),ab=SLM.avg(b),multi=fi!==li;
    return`<tr>${slTd(label,'tl')}${slTd(slLab(fi))}${slTd(slLab(li))}${slTd(`${a.length} → ${b.length}`)}${slTd(k0(sa))}${slTd(k0(sb))}${slTd(multi?slChip(dl(sb,sa)):'<span class="mut">—</span>')}${slTd(`${k0(aa)} → ${k0(ab)}`)}${slTd(multi?slChip(dl(ab,aa)):'<span class="mut">—</span>')}${slTd(multi?slChip(lfl(a,b)):'<span class="mut">—</span>')}</tr>`};
  const gb=gs.map(g=>{const ms=Object.keys(gm[g]).map(Number).sort((a,b)=>a-b),fi=ms[0],li=ms[ms.length-1];return rowFor(htmlEsc(g),gm[g][fi],gm[g][li],fi,li)});
  const fi=mon[0],li=mon[mon.length-1];
  gb.push(`<tr class="grp">${rowFor(tr('الإجمالي'),bm[fi],bm[li],fi,li).slice(4)}`);
  $('#sl-growth').innerHTML=slTbl(gh,gb);
}

function slEmpList(rows){
  const byC={};for(const r of rows)(byC[r.code]=byC[r.code]||[]).push(r);
  return Object.values(byC).map(rs=>{rs.sort((a,b)=>a.i-b.i);const a=rs[0],b=rs[rs.length-1];return{code:a.code,name:b.name,title:(SAL.emp[a.code]||{}).title||'',a,b,n:rs.length,diff:b.earn-a.earn,pct:rs.length>1&&a.earn>0?dl(b.earn,a.earn):null}});
}
function slDrawEmployees(rows,S,tc){
  const list=slEmpList(rows);
  if(S.emp)slSelEmp=S.emp;
  let sorted;
  if(slEmpMode==='up')sorted=list.filter(x=>x.pct!=null&&x.pct>0).sort((x,y)=>y.pct-x.pct);
  else if(slEmpMode==='down')sorted=list.filter(x=>x.pct!=null&&x.pct<0).sort((x,y)=>x.pct-y.pct);
  else sorted=list.sort((x,y)=>x.name.localeCompare(y.name));
  const lim=100,shown=sorted.slice(0,lim);
  $('#sl-emp-note').textContent=`${tr('عدد الموظفين في النتيجة')}: ${sorted.length.toLocaleString('en-US')}`+(sorted.length>lim?` | ${tr('المعروض أول')} ${lim}`:'')+` | ${tr('اضغط على أي موظف لعرض تاريخ مرتبه كاملًا.')}`;
  const heads=[tr('كود الموظف'),tr('الاسم'),tr('الوظيفة'),tr('القسم الفرعي'),tr('أول شهر راتب'),tr('آخر شهر راتب'),tr('الإجمالي (أول)'),tr('الإجمالي (آخر)'),tr('الفرق'),tr('التغير %'),tr('الصافي (آخر شهر)')];
  const body=shown.map(x=>`<tr class="clk" data-slcode="${htmlEsc(x.code)}">${slTd(htmlEsc(x.code),'tl')}${slTd(htmlEsc(x.name),'tl')}${slTd(htmlEsc(x.title),'tl')}${slTd(htmlEsc(x.b.sec),'tl')}${slTd(slLab(x.a.i))}${slTd(slLab(x.b.i))}${slTd(k0(x.a.earn))}${slTd(k0(x.b.earn))}${slTd((x.diff>=0?'+':'')+k0(x.diff))}${slTd(slChip(x.pct))}${slTd(k0(x.b.net))}</tr>`);
  $('#sl-emp').innerHTML=slTbl(heads,body);
  slDrawEmpDetail(tc);
}
function slDrawEmpDetail(tc){
  const e=slSelEmp&&SAL.emp[slSelEmp];if(!e){$('#sl-edet').style.display='none';return}
  tc=tc||slThemeColors();
  $('#sl-edet').style.display='block';
  const last=e.byMonth[e.months[e.months.length-1]];
  $('#sl-edet-h').textContent=`${e.name} (${e.code})`+(e.title?` — ${e.title}`:'');
  $('#sl-edet-n').textContent=`${tr('القسم الحالي')}: ${last.sec} | ${tr('الإدارة')}: ${last.dep} | ${tr('أول راتب في البيانات')}: ${slLab(e.months[0])} | ${tr('آخر راتب في البيانات')}: ${slLab(e.months[e.months.length-1])}`;
  slCharts.s4&&slCharts.s4.destroy();
  slCharts.s4=new Chart($('#s4'),{type:'line',data:{labels:e.months.map(slLab),datasets:[
    {label:tr('إجمالي المرتب'),data:e.months.map(i=>e.byMonth[i].earn),borderColor:tc.acc,backgroundColor:tc.acc,tension:.2,pointRadius:3},
    {label:tr('صافي المرتب'),data:e.months.map(i=>e.byMonth[i].net),borderColor:'#059669',backgroundColor:'#059669',tension:.2,pointRadius:3}]},options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y:{grid:{color:tc.bd}}}}});
  const heads=[tr('الشهر'),tr('القسم الفرعي'),tr('إجمالي المرتب'),tr('الخصومات'),tr('السلف والقروض'),tr('الضرائب'),tr('التأمينات'),tr('صافي المرتب'),tr('تغير الإجمالي')];
  let prev=null;
  $('#sl-edet-t').innerHTML=slTbl(heads,e.months.map(i=>{const r=e.byMonth[i],ch=prev?dl(r.earn,prev.earn):null;prev=r;return`<tr>${slTd(slLab(i),'tl')}${slTd(htmlEsc(r.sec),'tl')}${slTd(k0(r.earn))}${slTd(k0(r.ded))}${slTd(k0(r.loan))}${slTd(k0(r.tax))}${slTd(k0(r.ins))}${slTd(k0(r.net))}${slTd(slChip(ch))}</tr>`}));
}

function slDrawJL(S){
  const ms=SAL.months.filter(i=>slInRange(i,S)),ok=ev=>slInRange(ev.i,S)&&slMatchAttr(ev.row,S);
  const J=SAL.J.filter(ok).sort((a,b)=>b.i-a.i),L=SAL.L.filter(ok).sort((a,b)=>b.i-a.i);
  const hc={};SAL.rows.forEach(r=>{if(slInRange(r.i,S)&&slMatchAttr(r,S))hc[r.i]=(hc[r.i]||0)+1});
  const jm={},lm={};J.forEach(x=>jm[x.i]=(jm[x.i]||0)+1);L.forEach(x=>lm[x.i]=(lm[x.i]||0)+1);
  const first=SAL.months[0],last=SAL.months[SAL.months.length-1];
  const avgH=ms.length?ms.reduce((a,i)=>a+(hc[i]||0),0)/ms.length:0;
  const kp2=[[tr('تم تعيينهم'),J.length,'k-pr'],[tr('غادروا'),L.length,'k-exp'],[tr('صافي التغير في العدد'),(J.length-L.length>=0?'+':'')+(J.length-L.length),'k-rev'],[tr('معدل دوران الموظفين (غادروا ÷ متوسط العدد)'),avgH?(L.length/avgH*100).toFixed(1)+'%':'—','k-mg']];
  $('#sl-jl-kpi').innerHTML=kp2.map(([t,v,k])=>`<div class="card ${k}"><div class="mut">${t}</div><div class="big">${v}</div></div>`).join('');
  $('#sl-jl-note').textContent=`${tr('التعيين: أول ظهور للموظف في الرواتب بعد أول شهر في البيانات')} (${slLab(first)}). ${tr('المغادرة: آخر شهر استلم فيه راتبًا قبل آخر شهر في البيانات')} (${slLab(last)}). ${tr('الموظفون الموجودون في أول شهر يُحسبون رصيدًا افتتاحيًا، ولا يمكن معرفة من عُيّن منهم قبل ذلك.')}`;
  const mh=[tr('الشهر'),tr('عدد الموظفين'),tr('تم تعيينهم'),tr('غادروا بعد هذا الشهر'),tr('صافي التغير في العدد')];
  $('#sl-jl-month').innerHTML=slTbl(mh,ms.map(i=>{const j=jm[i]||0,l=lm[i]||0;return`<tr>${slTd(slLab(i),'tl')}${slTd(k0(hc[i]||0))}${slTd(j||'—')}${slTd(l||'—')}${slTd(j-l?((j-l>0?'+':'')+(j-l)):'—')}</tr>`}));
 const jh=[tr('الاسم'),tr('كود الموظف'),tr('الوظيفة'),tr('القسم الفرعي'),tr('أول شهر راتب'),tr('الإجمالي'),tr('ملاحظة')];
  const lh=[tr('الاسم'),tr('كود الموظف'),tr('الوظيفة'),tr('القسم الفرعي'),tr('آخر شهر راتب'),tr('آخر إجمالي'),tr('آخر صافي'),tr('عدد أشهر الرواتب')];
  const dm={};
  const gd=d=>{const k=d||'—';return dm[k]=dm[k]||{dep:k,hc:{},J:[],L:[]}};
  SAL.rows.forEach(r=>{if(slInRange(r.i,S)&&slMatchAttr(r,S)){const o=gd(r.dep);o.hc[r.i]=(o.hc[r.i]||0)+1}});
  J.forEach(x=>gd(x.row.dep).J.push(x));
  L.forEach(x=>gd(x.row.dep).L.push(x));
  const depts=Object.values(dm).sort((a,b)=>(b.J.length+b.L.length)-(a.J.length+a.L.length)||a.dep.localeCompare(b.dep));
  $('#sl-jl-depts').innerHTML=depts.map(d=>{
    const avg=ms.length?ms.reduce((a,i)=>a+(d.hc[i]||0),0)/ms.length:0;
    const jHtml=d.J.length?`<div class="sc" style="max-height:360px;overflow-y:auto">${slTbl(jh,d.J.map(x=>`<tr>${slTd(htmlEsc(x.e.name),'tl')}${slTd(htmlEsc(x.e.code),'tl')}${slTd(htmlEsc(x.e.title),'tl')}${slTd(htmlEsc(x.row.sec),'tl')}${slTd(slLab(x.i))}${slTd(k0(x.row.earn))}${slTd(x.rejoin?tr('عاد بعد انقطاع'):'—','tl')}</tr>`))}</div>`:`<div class="sl-dept-empty">${tr('لا يوجد تعيينات في هذا القسم.')}</div>`;
    const lHtml=d.L.length?`<div class="sc" style="max-height:360px;overflow-y:auto">${slTbl(lh,d.L.map(x=>`<tr>${slTd(htmlEsc(x.e.name),'tl')}${slTd(htmlEsc(x.e.code),'tl')}${slTd(htmlEsc(x.e.title),'tl')}${slTd(htmlEsc(x.row.sec),'tl')}${slTd(slLab(x.i))}${slTd(k0(x.row.earn))}${slTd(k0(x.row.net))}${slTd(x.n)}</tr>`))}</div>`:`<div class="sl-dept-empty">${tr('لا يوجد مغادرات في هذا القسم.')}</div>`;
    return `<div class="sl-dept-card">
      <div class="sl-dept-head">
        <span class="sl-dept-name">${htmlEsc(d.dep)}</span>
        <div class="sl-dept-stats">
          <span class="sl-dept-stat">${tr('متوسط العدد الشهري')}: ${avg.toFixed(1)}</span>
          <span class="chip ${d.J.length?'pos':'nt'}">${tr('تم تعيينهم')}: ${d.J.length}</span>
          <span class="chip ${d.L.length?'neg':'nt'}">${tr('غادروا')}: ${d.L.length}</span>
        </div>
      </div>
      <div class="sl-dept-grid">
        <div class="sl-dept-col"><h4>${tr('أسماء من تم تعيينهم')} (${d.J.length})</h4>${jHtml}</div>
        <div class="sl-dept-col"><h4>${tr('أسماء من غادروا')} (${d.L.length})</h4>${lHtml}</div>
      </div>
    </div>`;
  }).join('');
     const T=SAL.T.filter(ok).sort((a,b)=>b.i-a.i);
  $('#sl-trf-h').textContent=`${tr('النقل بين الأقسام')} (${T.length})`;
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
  const ok=ev=>slInRange(ev.i,S)&&slMatchAttr(ev.row,S),nj=SAL.J.filter(ok).length,nl=SAL.L.filter(ok).length,avgH=mon.reduce((a,i)=>a+bm[i].length,0)/mon.length;
  out.push(fbInsight(tr('التعيينات والمغادرات'),`${tr('تم تعيينهم')}: ${nj} | ${tr('غادروا')}: ${nl} | ${tr('معدل الدوران')}: ${avgH?(nl/avgH*100).toFixed(1)+'%':'—'}`,avgH&&nl/avgH>=.1?'warn':''));
  const pl={};bm[l].forEach(r=>pl[r.pl]=(pl[r.pl]||0)+r.earn);const top=Object.entries(pl).sort((a,b)=>b[1]-a[1])[0];
  if(top&&la.earn)out.push(fbInsight(tr('أكبر قطاع في المرتبات (آخر شهر)'),`${htmlEsc(top[0])}: ${(top[1]/la.earn*100).toFixed(1)}% ${tr('من إجمالي المرتبات')}`));
  if(fnd&&fnd.total)out.push(fbInsight(tr('ملاحظات على سطور المرتبات'),`${fnd.total} ${tr('ملاحظة')}: `+Object.keys(SL_FT).filter(k=>fnd.cnt[k]).map(k=>`${tr(SL_FT[k])} ${fnd.cnt[k]}`).join(' | '),(fnd.cnt.neg||fnd.cnt.zero)?'warn':''));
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
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sl-group],[data-sl-metric],[data-sl-emp],[data-sl-ftype],tr[data-slcode]');if(!b)return;
  if(b.dataset.slGroup)slGroup=b.dataset.slGroup;
  else if(b.dataset.slMetric)slMetric=b.dataset.slMetric;
  else if(b.dataset.slEmp)slEmpMode=b.dataset.slEmp;
  else if(b.dataset.slFtype!==undefined)slFType=b.dataset.slFtype;
  else if(b.dataset.slcode){slSelEmp=b.dataset.slcode;drawSalaries();const d=$('#sl-edet');if(d&&d.scrollIntoView)d.scrollIntoView({behavior:'smooth',block:'start'});return}
  drawSalaries();
});
