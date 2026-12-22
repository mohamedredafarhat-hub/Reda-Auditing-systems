const fbNorm=s=>String(s==null?'':s).trim().toLowerCase().replace(/\s+/g,' ');
const fbNum=v=>{const n=typeof v==='number'?v:parseFloat(String(v==null?'':v).replace(/,/g,''));return Number.isFinite(n)?n:0};
function fbDateParts(v){
  let d;
  if(typeof v==='number'&&Number.isFinite(v))d=new Date(Math.round((v-25569)*864e5));
  else if(v instanceof Date)d=new Date(Date.UTC(v.getFullYear(),v.getMonth(),v.getDate()));
  else{const x=new Date(v);if(Number.isNaN(x.getTime()))return null;d=new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth(),x.getUTCDate()))}
  if(Number.isNaN(d.getTime()))return null;
  const y=d.getUTCFullYear(),m=d.getUTCMonth(),day=d.getUTCDate(),p=n=>String(n).padStart(2,'0');
  return{i:y*12+m,y,m,day,weekday:d.getUTCDay(),key:`${y}-${p(m+1)}-${p(day)}`,date:d};
}
function parseFBSource(raw,calc,summary){
  FBR=[];FBMAP={};FBSUM=null;FBRPT=null;FBUNM=0;
  if(Array.isArray(calc)&&calc.length){
    const h=calc[0].map(fbNorm),ni=h.indexOf('name'),ti=h.indexOf('type'),di=h.indexOf('dep');
    if(ni>=0&&ti>=0&&di>=0)for(const r of calc.slice(1))if(r[ni])FBMAP[fbNorm(r[ni])]={type:String(r[ti]||''),dep:String(r[di]||'')};
  }
  if(Array.isArray(raw)&&raw.length){
    const h=raw[0].map(fbNorm),ci={name:h.indexOf('name'),pax:h.indexOf('pax'),food:h.indexOf('food'),bev:h.indexOf('beverage'),rev:h.indexOf('rev'),type:h.indexOf('type'),date:h.indexOf('date')};
    if(Object.values(ci).some(x=>x<0))throw new Error(tr('تعذر قراءة جدول إيرادات F&B')+': '+tr('شيت Date entry وCalculations'));
    for(const r of raw.slice(1)){
      const name=String(r[ci.name]||'').trim(),dt=fbDateParts(r[ci.date]);if(!name||!dt)continue;
      const map=FBMAP[fbNorm(name)]||{},type=String(map.type||r[ci.type]||'').trim(),dept=fbNorm(map.dep),typ=fbNorm(type);
      const isFB=dept==='f&b'||['resturants','restaurants','ballrooms','rooms f&b','f&b other income'].includes(typ);
      if(!isFB)continue;if(!Object.keys(map).length)FBUNM++;
      const food=fbNum(r[ci.food]),beverage=fbNum(r[ci.bev]),other=fbNum(r[ci.rev]),pax=fbNum(r[ci.pax]);
      FBR.push({i:dt.i,y:dt.y,m:dt.m,day:dt.day,weekday:dt.weekday,key:dt.key,name,type,food,beverage,other,pax,core:food+beverage,revenue:food+beverage+other});
    }
  }
  FBR.sort((a,b)=>a.i-b.i||a.day-b.day||a.name.localeCompare(b.name));
  if(Array.isArray(summary)&&summary.length){
    const dr=summary.find(r=>fbNorm(r[0])==='date'),sr=summary.find(r=>fbNorm(r[0])==='f&b'),rp=fbDateParts(dr?dr[1]:summary[4]&&summary[4][1]);
    if(rp&&sr)FBSUM={i:rp.i,y:rp.y,m:rp.m,day:rp.day,dateKey:rp.key,actualMtd:fbNum(sr[4]),budgetMtd:fbNum(sr[5]),priorMtd:fbNum(sr[6]),actualYtd:fbNum(sr[7]),budgetYtd:fbNum(sr[8]),priorYtd:fbNum(sr[9])};
    if(rp)FBRPT=rp;
  }
}
function fbStats(ix){
  const want=new Set(ix),o={revenue:0,food:0,beverage:0,other:0,pax:0,core:0,corePax:0,days:{},outlets:{},categories:{},rows:0};
  for(const r of FBR){if(!want.has(r.i))continue;o.rows++;o.revenue+=r.revenue;o.food+=r.food;o.beverage+=r.beverage;o.other+=r.other;o.pax+=r.pax;o.core+=r.core;if(r.pax&&fbNorm(r.type)!=='f&b other income')o.corePax+=r.pax;
    (o.days[r.key]=o.days[r.key]||{revenue:0,core:0,pax:0,weekday:r.weekday}).revenue+=r.revenue;
    const c=fbNorm(r.type),ca=o.categories[c]=o.categories[c]||{type:r.type,revenue:0,food:0,beverage:0,other:0,pax:0};ca.revenue+=r.revenue;ca.food+=r.food;ca.beverage+=r.beverage;ca.other+=r.other;ca.pax+=r.pax;
    const outletKey=fbNorm(r.name),a=o.outlets[outletKey]=o.outlets[outletKey]||{name:r.name,type:r.type,revenue:0,food:0,beverage:0,other:0,pax:0,corePax:0};a.revenue+=r.revenue;a.food+=r.food;a.beverage+=r.beverage;a.other+=r.other;a.pax+=r.pax;if(r.pax&&fbNorm(r.type)!=='f&b other income')a.corePax+=r.pax;
  }
  o.corePerPax=o.corePax?o.core/o.corePax:null;o.activeDays=Object.keys(o.days).length;return o;
}
function fbCategoryLabel(v){const n=fbNorm(v);if(n.includes('restur')||n.includes('restaurant'))return tr('المطاعم');if(n.includes('ballroom'))return tr('قاعات الحفلات والاجتماعات');if(n==='rooms f&b')return tr('أغذية ومشروبات الغرف');return tr('دخل آخر لـ F&B')}
function fbSelectedIx(){if(!FBR.length)return[];const y=+$('#fb-y').value,m=+$('#fb-m').value;if(m>0)return[y*12+m-1];return[...new Set(FBR.filter(r=>r.y===y).map(r=>r.i))].sort((a,b)=>a-b)}
const FB_TABLE_METRICS={revenue:{key:'revenue',label:'إجمالي الإيراد'},food:{key:'food',label:'إيراد الطعام'},beverage:{key:'beverage',label:'إيراد المشروبات'}};
function drawFBTable(current,prior){
  const metric=FB_TABLE_METRICS[FB_TABLE_METRIC]||FB_TABLE_METRICS.revenue;
  document.querySelectorAll('[data-fb-metric]').forEach(b=>{const active=b.dataset.fbMetric===FB_TABLE_METRIC;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active))});
  const makeGroups=()=>({other:{label:'دخل آخر لـ F&B',outlets:[],value:0,pax:0},otherCategories:{label:'المطاعم وقاعات الحفلات',outlets:[],value:0,pax:0}});
  const groupFor=a=>{const t=fbNorm(a.type);return t.includes('restur')||t.includes('restaurant')||t.includes('ballroom')||t==='rooms f&b'?'otherCategories':'other'};
  const currentGroups=makeGroups(),priorGroups=makeGroups();
  for(const a of Object.values(current.outlets)){const g=currentGroups[groupFor(a)];g.outlets.push(a);g.value+=a[metric.key]||0;g.pax+=a.corePax||0}
  for(const a of Object.values(prior.outlets)){const g=priorGroups[groupFor(a)];g.outlets.push(a);g.value+=a[metric.key]||0;g.pax+=a.corePax||0}
  const total=current[metric.key]||0;
  const rows=['otherCategories','other'].map(key=>{
    const g=currentGroups[key],p=priorGroups[key];
    if(!g.outlets.length&&!p.outlets.length)return'';
    const pct=p.outlets.length?dl(g.value,p.value):null,change=pct==null?'<span class="mut">—</span>':chip(pct,false);
    const sharePct=total?g.value/total*100:0;
    const summary='<tr class="fb-group-total"><td colspan="2">'+tr(g.label)+'</td><td>'+fx(g.value)+'</td><td>'+sharePct.toFixed(1)+'%</td><td>'+k0(g.pax)+'</td><td>'+(p.outlets.length?fx(p.value):'—')+'</td><td>'+change+'</td></tr>';
    const details=g.outlets.sort((a,b)=>(b[metric.key]||0)-(a[metric.key]||0)).map(a=>{
      const value=a[metric.key]||0,old=prior.outlets[fbNorm(a.name)],oldValue=old?(old[metric.key]||0):null,changePct=old?dl(value,oldValue):null;
      const outletShare=total?value/total*100:0;
      const outletChange=changePct==null?'<span class="mut">—</span>':chip(changePct,false);
      return '<tr class="fb-outlet-detail"><td><bdi>'+htmlEsc(a.name)+'</bdi></td><td>'+fbCategoryLabel(a.type)+'</td><td>'+fx(value)+'</td><td>'+outletShare.toFixed(1)+'%</td><td>'+k0(a.corePax)+'</td><td>'+(old?fx(oldValue):'—')+'</td><td>'+outletChange+'</td></tr>';
    }).join('');
    return summary+details;
  }).join('');
  $('#fb-table').innerHTML='<tr><th>'+tr('المنفذ')+'</th><th>'+tr('الفئة')+'</th><th>'+tr('الفترة المختارة')+' — '+tr(metric.label)+'</th><th>'+tr('حصة من الإيراد المختار')+'</th><th>PAX</th><th>'+tr('العام السابق')+' — '+tr(metric.label)+'</th><th>'+tr('نمو عن العام السابق')+'</th></tr>'+(rows||'<tr><td colspan="7">'+tr('لا توجد منافذ مسجلة في الفترة المختارة.')+'</td></tr>');
}
document.querySelectorAll('[data-fb-metric]').forEach(b=>b.addEventListener('click',()=>{
  FB_TABLE_METRIC=b.dataset.fbMetric;
  const ix=fbSelectedIx();
  drawFBTable(fbStats(ix),fbStats(ix.map(i=>i-12)));
}));
function fillFBMonths(selected=0){
  if(!FBR.length){$('#fb-m').innerHTML='';return}
  const y=+$('#fb-y').value,ms=[...new Set(FBR.filter(r=>r.y===y).map(r=>r.m+1))].sort((a,b)=>a-b);
  $('#fb-m').innerHTML=`<option value="0">${tr('كل الشهور المتاحة')}</option>`+ms.map(m=>`<option value="${m}">${fbMonthName(m-1)}</option>`).join('');
  $('#fb-m').value=ms.includes(+selected)?String(selected):'0';
}
function initFBFilters(){
  const ys=[...new Set(FBR.map(r=>r.y))].filter(y=>y>=MIN_Y).sort((a,b)=>a-b);
  if(!ys.length){$('#fb-y').innerHTML='';$('#fb-m').innerHTML='';return}
  $('#fb-y').innerHTML=ys.map(y=>`<option value="${y}">${y}</option>`).join('');
  const y=FBSUM&&ys.includes(FBSUM.y)?FBSUM.y:ys[ys.length-1];$('#fb-y').value=String(y);
  const ms=FBR.filter(r=>r.y===y).map(r=>r.m+1),latest=Math.max(...ms),reportMonth=FBSUM&&FBSUM.y===y?FBSUM.m+1:latest;
  fillFBMonths(ms.includes(reportMonth)?reportMonth:latest);
}
function fbMoney(v){return`${f2(v)} ${LANG==='en'?'M EGP':'مليون ج.م.'}`}

function sparkline(vals,color){
  if(!vals||vals.length<2)return '';
  const min=Math.min(...vals),max=Math.max(...vals),rng=max-min||1;
  const pts=vals.map((v,i)=>`${(i/(vals.length-1)*72+2).toFixed(1)},${(25-(v-min)/rng*21).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 76 28" preserveAspectRatio="none"><polyline fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
}

$('#f').addEventListener('change',async e=>{
  try{await load([...e.target.files])}catch(x){$('#st').innerHTML='<span class="neg">تعذر قراءة الملفات: '+x.message+'</span>'}
});
