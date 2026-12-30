// Power BI style comparison: last year and this year side by side, budget as a line, values inside the bars
const qCharts={};
// charts can group by quarter or by month; the choice is remembered in this browser
let gran='q';try{if(localStorage.getItem('gran')==='m')gran='m'}catch(e){}
function buckets(months){
  if(gran==='m')return months.map(i=>({ix:[i],label:mshort(i)}));
  return [0,1,2,3].map(q=>months.filter(i=>Math.floor((i%12)/3)===q)).filter(a=>a.length).map(a=>({ix:a,label:tr('الربع')+' '+(Math.floor((a[0]%12)/3)+1)}));
}
function granShow(){document.querySelectorAll('[data-gran]').forEach(b=>{const on=b.dataset.gran===gran;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
document.querySelectorAll('[data-gran]').forEach(b=>b.addEventListener('click',()=>{
  gran=b.dataset.gran;try{localStorage.setItem('gran',gran)}catch(e){}
  granShow();if(IDX&&IDX.length){render();drawAccountView()}if($('#pg-fb').style.display!=='none')drawFB();
  if($('#pg-salaries').style.display!=='none')drawSalaries();
}));
granShow();
const qShort=v=>Math.abs(v)>=1e6?(v/1e6).toFixed(1)+'M':Math.abs(v)>=1e3?(v/1e3).toFixed(0)+'K':v.toFixed(0);
function qColors(){
  const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim(),n=parseInt(css('--card').replace('#',''),16);
  const dark=(((n>>16)&255)+((n>>8)&255)+(n&255))<384;
  return{prev:dark?'#5560b8':'#272d6b',cur:dark?'#23824a':'#11512b',bud:'#e4642a',mut:css('--mut'),bd:css('--bd')};
}
const qLabels={id:'qLabels',afterDatasetsDraw(c){
  const x=c.ctx,isPct=c.options.plugins.qLabels.isPct,f=v=>isPct?v.toFixed(0)+'%':qShort(v);
  x.save();x.font='600 10px sans-serif';x.textBaseline='middle';x.textAlign='center';
  c.data.datasets.forEach((d,n)=>{const meta=c.getDatasetMeta(n);if(meta.hidden)return;
    meta.data.forEach((el,i)=>{const v=d.data[i];if(v==null)return;
      if(d.type==='line'){x.fillStyle=d.borderColor;x.fillText(f(v),el.x,el.y-10);return}
      if(el.width<11||Math.abs(el.base-el.y)<34)return;
      x.save();x.translate(el.x,(el.y+el.base)/2);x.rotate(-Math.PI/2);x.fillStyle='#fff';x.fillText(f(v),0,0);x.restore()})});
  x.restore();
}};
function qDraw(id,labels,prev,cur,bud,y,isPct){
  if(qCharts[id]){qCharts[id].destroy();delete qCharts[id]}
  const cv=document.getElementById(id);if(!cv||typeof Chart==='undefined')return;
  const k=qColors(),rtl=document.documentElement.dir==='rtl',f=v=>v==null?'—':isPct?v.toFixed(1)+'%':k0(v);
  const bar=(label,data,color)=>({type:'bar',label,data,backgroundColor:color,order:2,categoryPercentage:.7,barPercentage:1});
  const sets=[bar(String(y-1),prev,k.prev),bar(String(y),cur,k.cur)];
  if(bud.some(v=>v!=null))sets.push({type:'line',label:tr('الميزانية'),data:bud,borderColor:k.bud,backgroundColor:k.bud,borderWidth:2.5,pointRadius:2,order:1});
  qCharts[id]=new Chart(cv,{data:{labels,datasets:sets},plugins:[qLabels],
    options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:14}},
      scales:{x:{reverse:rtl,grid:{display:false},ticks:{color:k.mut}},y:{beginAtZero:true,position:rtl?'right':'left',grid:{color:k.bd,borderDash:[4,4]},border:{display:false},ticks:{color:k.mut,callback:v=>isPct?v+'%':qShort(v)}}},
      plugins:{qLabels:{isPct},legend:{rtl,labels:{color:k.mut,usePointStyle:true,boxWidth:8}},tooltip:{rtl,callbacks:{label:c=>`${c.dataset.label}: ${f(c.raw)}`}}}}});
}
function drawQuarterCharts(){
  const box=$('#q-dep');if(!box||!IDX||!IDX.length)return;
  // quarters of the selected year, up to the selected month; last year and budget cover the same months
  const y=+$('#y').value,m=+$('#m').value,months=IDX.filter(i=>Math.floor(i/12)===y&&(!m||i%12<m));
  const bs=buckets(months),qs=bs.map(b=>b.ix),qn=bs.map(b=>b.label);
  const draw=(id,val)=>qDraw(id,qn,
    qs.map(q=>{const p=q.map(i=>i-12);return p.every(i=>M[i])?val(p,M,ACC):null}),
    qs.map(q=>val(q,M,ACC)),
    qs.map(q=>HASB&&q.every(i=>BM[i])?val(q,BM,BACC):null),y);
  draw('q-rev',(ix,S)=>kp(ix,S).rev);
  draw('q-exp',(ix,S)=>kp(ix,S).exp);
  const mode=$('#q-mode').value,cost=[...OPX,'NonOp'];
  const dval=dep=>(ix,S,acc)=>Object.values(acc).filter(a=>a.dept===dep).reduce((t,a)=>{
    const sign=a.g==='Revenue'?(mode==='exp'?0:1):cost.includes(a.g)?(mode==='rev'?0:mode==='exp'?1:-1):0;
    return sign?t+sign*ix.reduce((s,i)=>s+(a.s[i]||0),0):t},0);
  const rev={};for(const a of Object.values(ACC))if(a.g==='Revenue')rev[a.dept]=(rev[a.dept]||0)+months.reduce((s,i)=>s+(a.s[i]||0),0);
  const total=Object.values(rev).reduce((a,b)=>a+b,0),deps=Object.keys(rev).filter(d=>rev[d]>total*.01).sort((a,b)=>rev[b]-rev[a]).slice(0,4);
  Object.keys(qCharts).filter(id=>id.startsWith('q-d')).forEach(id=>{qCharts[id].destroy();delete qCharts[id]});
  box.innerHTML=deps.map((d,n)=>`<div><h3><bdi>${htmlEsc(d)}</bdi></h3><div class="cv"><canvas id="q-d${n}"></canvas></div></div>`).join('');
  deps.forEach((d,n)=>draw('q-d'+n,dval(d)));
}
$('#q-mode').addEventListener('change',drawQuarterCharts);
Object.assign(EN,{"الربع":"Qtr","عرض الرسوم":"Chart period","ربع سنوي":"Quarterly","شهري":"Monthly","الميزانية":"Budget","الإيرادات بالأرباع":"Revenue by quarter","المصروفات التشغيلية بالأرباع":"Operating expenses by quarter","الأقسام بالأرباع":"Departments by quarter","صافي الربح":"Net profit","الإيراد":"Revenue","المصروفات":"Expenses"});
Object.assign(EN,{"مقارنة الإيرادات":"Revenue comparison","مقارنة المصروفات التشغيلية":"Operating expenses comparison","مقارنة الأقسام":"Department comparison","المطاعم":"Restaurants","القاعات":"Ballrooms","يوضح توزيع كل جنيه إيراد بين بنود التشغيل والربح الإجمالي لكل فترة.":"How each pound of revenue splits between operating items and gross profit, per period."});
Object.assign(EN,{"الاتجاه السنوي للإيرادات (بالمليون جنيه)":"Annual revenue trend (EGP millions)"});
