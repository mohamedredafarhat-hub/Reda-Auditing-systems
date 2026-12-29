function fbMonthName(m){return LANG==='en'?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m]:MN[m]}
function fbInsight(title,body,kind=''){
  return `<div class="fb-insight ${kind}"><b>${title}</b><span>${body}</span></div>`;
}
function fbVariance(actual,base){
  if(!base)return'<span class="mut">—</span>';
  const p=dl(actual,base);return p==null?'<span class="mut">—</span>':chip(p,false);
}
function drawFB(){
  drawFbQuarters();
  Object.keys(fbCharts).forEach(k=>{if(fbCharts[k])fbCharts[k].destroy()});fbCharts={};
  const ix=fbSelectedIx(),year=+$('#fb-y').value,month=+$('#fb-m').value,priorIx=ix.map(i=>i-12),current=fbStats(ix),prior=fbStats(priorIx),hasPrior=prior.rows>0;
  const periodText=month?`${fbMonthName(month-1)} ${year}`:`${year} (${ix.length} ${tr('شهر')})`;
  if(!FBR.length){
    $('#fb-note').textContent=tr('لم يتم تحميل ملف إيرادات F&B');$('#fb-kpi').innerHTML='';$('#fb-insights').innerHTML=fbInsight(tr('بيانات إيرادات F&B'),tr('الإيراد غير متاح للفترة المختارة'),'warn');drawFBTable(current,prior);return;
  }
  if(!current.rows){
    $('#fb-note').textContent=`${tr('الفترة المختارة')}: ${periodText} | ${tr('المصدر: جدول Date entry للتفاصيل اليومية، وتصنيف المنافذ من جدول Calculations.')}`;
    $('#fb-kpi').innerHTML=`<div class="card warn">${tr('الإيراد غير متاح للفترة المختارة')}</div>`;$('#fb-insights').innerHTML=fbInsight(tr('الفترة المختارة'),tr('لا تتوفر بيانات إيراد مسجلة للفترة المحددة.'),'warn');drawFBTable(current,prior);return;
  }
  const summaryMatches=!!FBSUM&&((month>0&&ix[0]===FBSUM.i)||(month===0&&year===FBSUM.y));
  const officialActual=summaryMatches?(month>0?FBSUM.actualMtd:FBSUM.actualYtd):null;
  const officialBudget=summaryMatches?(month>0?FBSUM.budgetMtd:FBSUM.budgetYtd):null;
  const officialPrior=summaryMatches?(month>0?FBSUM.priorMtd:FBSUM.priorYtd):null;
  const comparisonBase=officialPrior||prior.revenue,change=dl(current.revenue,comparisonBase);
  const share=(v,total)=>total?v/total*100:0;
  $('#fb-note').textContent=`${tr('الفترة المختارة')}: ${periodText} | ${tr('الأيام المسجلة')}: ${current.activeDays} | ${tr('تغطية البيانات اليومية')}: ${FBR[0].key} – ${FBR[FBR.length-1].key} | ${tr('المصدر: جدول Date entry للتفاصيل اليومية، وتصنيف المنافذ من جدول Calculations.')}`+(FBRPT?` | ${tr('تاريخ التقرير')}: ${FBRPT.key}`:'');
  const kpis=[
    [tr('إجمالي إيراد F&B'),fbMoney(current.revenue),`${tr('نمو عن العام السابق')}: ${comparisonBase?chip(change,false):'—'}${officialBudget?`<br>${tr('مقابل الميزانية')}: ${fbVariance(current.revenue,officialBudget)}`:''}`,'k-rev'],
    [tr('إيراد الطعام'),fbMoney(current.food),`${share(current.food,current.revenue).toFixed(1)}% ${tr('حصة من الإيراد')}`,'k-pr'],
    [tr('إيراد المشروبات'),fbMoney(current.beverage),`${share(current.beverage,current.revenue).toFixed(1)}% ${tr('حصة من الإيراد')}`,'k-mg'],
    [tr('إيرادات أخرى خاصة بـ F&B'),fbMoney(current.other),`${share(current.other,current.revenue).toFixed(1)}% ${tr('حصة من الإيراد')}`,'k-exp'],
    [tr('الإيراد الأساسي لكل فرد'),current.corePerPax==null?'—':`${fx(current.corePerPax)} ${LANG==='en'?'EGP':'ج.م.'}`,`${tr('عدد الأفراد (PAX)')}: ${k0(current.corePax)}<br>${tr('الإيراد الأساسي')}: ${fbMoney(current.core)}`,'k-net']
  ];
  $('#fb-kpi').innerHTML=kpis.map(([t,v,s,c])=>`<div class="card ${c}"><div class="mut">${t}</div><div class="big">${v}</div><div class="sm">${s}</div></div>`).join('');

  const insights=[];
  if(comparisonBase){
    const dir=change<0?tr('إيراد الفترة أقل من الفترة المقارنة'):tr('إيراد الفترة أعلى من الفترة المقارنة');
    insights.push(fbInsight(tr('إيراد الفترة مقارنة بنفس الفترة من العام السابق'),`${dir} بـ ${Math.abs(change).toFixed(1)}% (${fbMoney(current.revenue)} مقابل ${fbMoney(comparisonBase)}).`,Math.abs(change)>=20?'warn':''));
  }else insights.push(fbInsight(tr('إيراد الفترة مقارنة بنفس الفترة من العام السابق'),tr('لا تتوفر مقارنة تاريخية للفترة المختارة.')));
  if(hasPrior&&current.core&&prior.core){
    const fd=share(current.food,current.core)-share(prior.food,prior.core),bd=-fd,kind=Math.abs(fd)>=5?'warn':'';
    insights.push(fbInsight(tr('تغير مزيج الطعام والمشروبات'),`${tr('نسبة الطعام')}: ${share(current.food,current.core).toFixed(1)}% (${fd>=0?'+':''}${fd.toFixed(1)} ${tr('نقاط مئوية')}) | ${tr('نسبة المشروبات')}: ${share(current.beverage,current.core).toFixed(1)}% (${bd>=0?'+':''}${bd.toFixed(1)} ${tr('نقاط مئوية')})`,kind));
  }else insights.push(fbInsight(tr('تغير مزيج الطعام والمشروبات'),`${tr('نسبة الطعام')}: ${share(current.food,current.core).toFixed(1)}% | ${tr('نسبة المشروبات')}: ${share(current.beverage,current.core).toFixed(1)}%`));
  const ranked=Object.values(current.outlets).sort((a,b)=>b.revenue-a.revenue),prevRanked=Object.values(prior.outlets).sort((a,b)=>b.revenue-a.revenue),topShare=current.revenue?ranked.slice(0,3).reduce((s,x)=>s+x.revenue,0)/current.revenue*100:0,prevTopShare=prior.revenue?prevRanked.slice(0,3).reduce((s,x)=>s+x.revenue,0)/prior.revenue*100:null;
  insights.push(fbInsight(tr('تركيز الإيراد في أكبر المنافذ'),`${tr('تمثل أكبر ثلاثة منافذ')} ${topShare.toFixed(1)}% ${tr('من إجمالي إيراد الفترة')}${prevTopShare==null?'':` | ${tr('العام السابق')}: ${prevTopShare.toFixed(1)}% (${(topShare-prevTopShare)>=0?'+':''}${(topShare-prevTopShare).toFixed(1)} ${tr('نقاط مئوية')})`}`,prevTopShare!=null&&Math.abs(topShare-prevTopShare)>=5?'warn':''));
  if(hasPrior){
    const names=new Set([...Object.keys(current.outlets),...Object.keys(prior.outlets)]),moves=[...names].map(key=>({name:current.outlets[key]?.name||prior.outlets[key]?.name||key,key,d:(current.outlets[key]?.revenue||0)-(prior.outlets[key]?.revenue||0)}));
    const up=moves.filter(x=>x.d>0).sort((a,b)=>b.d-a.d)[0],down=moves.filter(x=>x.d<0).sort((a,b)=>a.d-b.d)[0];
    const movement=[up?`${tr('أعلى زيادة')}: <bdi>${htmlEsc(up.name)}</bdi> (+${fx(up.d)} ${LANG==='en'?'EGP':'ج.م.'})`:null,down?`${tr('أكبر انخفاض')}: <bdi>${htmlEsc(down.name)}</bdi> (${fx(down.d)} ${LANG==='en'?'EGP':'ج.م.'})`:null].filter(Boolean).join('<br>');
    if(movement)insights.push(fbInsight(tr('أعلى تغير بين المنافذ'),movement));
  }
  if(officialBudget){
    const delta=current.revenue-officialBudget,pct=dl(current.revenue,officialBudget),direction=delta<0?tr('أقل من الميزانية'):tr('أعلى من الميزانية'),pctText=pct==null?'—':`${pct>=0?'+':''}${pct.toFixed(1)}%`;
    insights.push(fbInsight(tr('مقارنة الميزانية الرسمية'),`${direction} بـ ${Math.abs(delta).toLocaleString('en-US',{maximumFractionDigits:0})} ${LANG==='en'?'EGP':'ج.م.'} (${pctText}).`,delta<0?'warn':'good'));
  }else insights.push(fbInsight(tr('مقارنة الميزانية الرسمية'),tr('لا تتوفر ميزانية لهذه الفترة في التقرير المحمل.')));
  if(officialActual!=null){const gap=current.revenue-officialActual,ok=Math.abs(gap)<1;insights.push(fbInsight(tr('مطابقة إجمالي التقرير'),`${ok?tr('متطابق مع إجمالي التقرير'):tr('فرق يحتاج إلى مطابقة')}: ${fx(gap)} ${LANG==='en'?'EGP':'ج.م.'} | ${tr('قيمة التقرير')}: ${fx(officialActual)} ${LANG==='en'?'EGP':'ج.م.'}`,ok?'good':'warn'));}
  const selectedRows=FBR.filter(r=>ix.includes(r.i)),lastSelected=selectedRows[selectedRows.length-1];
  if(summaryMatches&&FBRPT&&lastSelected){const gap=Math.round((FBRPT.date-fbDateParts(lastSelected.key).date)/864e5);if(gap>0)insights.push(fbInsight(tr('اكتمال البيانات اليومية'),`${tr('آخر يوم به حركة مسجلة')}: ${lastSelected.key} | ${tr('تاريخ التقرير')}: ${FBRPT.key} (${gap} ${tr('يوم')}) — ${tr('الأرقام اليومية لا تغطي حتى تاريخ التقرير')}`,'warn'));}
  if(FBUNM)insights.push(fbInsight(tr('بيانات إيرادات F&B'),`${FBUNM} ${tr('صف غير مصنف')}؛ اعتمدت الصفحة نوع الصف كتصنيف بديل.`,'warn'));
  $('#fb-insights').innerHTML=insights.join('');

  drawFBTable(current,prior);

  const cs=getComputedStyle(document.documentElement),acc=cs.getPropertyValue('--acc').trim(),bd=cs.getPropertyValue('--bd').trim();Chart.defaults.color=cs.getPropertyValue('--mut').trim();Chart.defaults.borderColor=bd;
  const years=[...new Set(FBR.map(r=>r.y))].filter(y=>y>=MIN_Y).sort((a,b)=>a-b),palette=['#D6AD60','#059669','#d97706','#8b5cf6','#06b6d4'];
  fbCharts.trend=new Chart($('#fb1'),{type:'line',data:{labels:gran==='q'?[1,2,3,4].map(q=>tr('الربع')+' '+q):MN.map((_,i)=>fbMonthName(i)),datasets:years.map((y,j)=>({label:String(y),data:Array.from({length:gran==='q'?4:12},(_,m)=>{const st=fbStats(gran==='q'?[0,1,2].map(k=>y*12+m*3+k):[y*12+m]);return st.rows?st.revenue/1e6:null}),borderColor:palette[j%palette.length],backgroundColor:palette[j%palette.length],tension:.25,pointRadius:2,spanGaps:false,borderWidth:y===year?3:2}))},options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y:{grid:{color:bd},title:{display:true,text:LANG==='en'?'EGP millions':'مليون جنيه'}}}}});
  const cats=Object.values(current.categories).filter(x=>Math.abs(x.revenue)>1).sort((a,b)=>b.revenue-a.revenue);
  fbCharts.mix=new Chart($('#fb2'),{type:'bar',data:{labels:cats.map(x=>fbCategoryLabel(x.type)),datasets:[{label:tr('إجمالي الإيراد'),data:cats.map(x=>x.revenue/1e6),backgroundColor:cats.map((_,i)=>palette[i%palette.length]),borderRadius:4}]},options:{indexAxis:'y',maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{color:bd},title:{display:true,text:LANG==='en'?'EGP millions':'مليون جنيه'}},y:{grid:{display:false}}}}});
  const top=ranked.slice(0,10);
  fbCharts.outlets=new Chart($('#fb3'),{type:'bar',data:{labels:top.map(x=>x.name),datasets:[{label:tr('إجمالي الإيراد'),data:top.map(x=>x.revenue/1e6),backgroundColor:acc,borderRadius:4}]},options:{indexAxis:'y',maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{color:bd},title:{display:true,text:LANG==='en'?'EGP millions':'مليون جنيه'}},y:{grid:{display:false}}}}});
  const weekOrder=LANG==='en'?['Sun','Mon','Tue','Wed','Thu','Fri','Sat']:['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],weekTotals=Array(7).fill(0),weekCount=Array(7).fill(0);
  for(const d of Object.values(current.days)){weekTotals[d.weekday]+=d.revenue;weekCount[d.weekday]++}
  fbCharts.weekday=new Chart($('#fb4'),{type:'bar',data:{labels:weekOrder,datasets:[{label:tr('متوسط يومي'),data:weekTotals.map((v,i)=>weekCount[i]?v/weekCount[i]/1000:null),backgroundColor:'#0f766e',borderRadius:4}]},options:{maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{grid:{color:bd},title:{display:true,text:LANG==='en'?'EGP thousands':'ألف جنيه'}}}}});
}