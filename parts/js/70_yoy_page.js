function drawYearComparison(P=periods()){
  const priorIx=P.c2!==null?P.c2:P.c1,current=kp(P.cur),prior=kp(priorIx),available=has(priorIx);
  const selected=P.cur.length>1?`${lab(P.cur[0])} – ${lab(P.cur[P.cur.length-1])}`:lab(P.cur[0]);
  $('#yoy-note').textContent=available?`${selected} | ${tr('السنة المختارة مقابل العام السابق')}: ${P.c2!==null?P.l2:P.l1}`:tr('لا توجد بيانات مقارنة للعام السابق للفترة المختارة.');
  const cards=[['الإيراد','rev',false],['المصروفات التشغيلية','exp',true],['الربح الإجمالي','pr',false],['الربح الصافي','net',false]];
  $('#yoy-kpi').innerHTML=cards.map(([label,key,inverse])=>`<div class="card"><div class="mut">${tr(label)}</div><div class="big">${f2(current[key])} M</div><div class="sm">${tr('السنة السابقة')}: ${available?f2(prior[key])+' M':'—'}<br>${tr('التغير')}: ${available?chip(dl(current[key],prior[key]),inverse):'—'}</div></div>`).join('')
    +`<div class="card"><div class="mut">${tr('هامش الربح الإجمالي')}</div><div class="big">${current.mg.toFixed(1)}%</div><div class="sm">${tr('السنة السابقة')}: ${available?prior.mg.toFixed(1)+'%':'—'}<br>${tr('التغير')}: ${available?pp(current.mg-prior.mg):'—'}</div></div>`;
}
