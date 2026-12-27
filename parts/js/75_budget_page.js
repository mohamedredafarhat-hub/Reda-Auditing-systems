function budgetVariance(actual,budget,inverse=false){
  if(budget==null)return '—';
  const delta=actual-budget,good=inverse?delta<=0:delta>=0;
  return `<span class="chip ${good?'pos':'neg'}">${delta>=0?'+':''}${f2(delta)} M</span>`;
}

function collectBudgetExceptions(ix){
  const rows=[];
  for(const no in BACC){
    const b=BACC[no];if(!b||['Alloc','NonOp','Unmapped'].includes(b.g))continue;
    const bv=ix.reduce((s,i)=>s+(b.s[i]||0),0),a=(ACC[no]||{}),av=ix.reduce((s,i)=>s+((a.s||{})[i]||0),0),gap=av-bv;
    if(b.g==='Revenue'&&bv>AUDIT_RULES.pl.revenueUnderBudget.minBudget&&av<AUDIT_RULES.pl.revenueUnderBudget.ratio*bv)rows.push({b,av,bv,gap,amount:bv-av,reason:tr('الإيراد أقل من الميزانية')});
    else if(OPX.includes(b.g)&&((bv>0&&av>AUDIT_RULES.pl.expenseOverBudget.ratio*bv&&gap>AUDIT_RULES.pl.expenseOverBudget.minDiff)||(bv<=0&&gap>AUDIT_RULES.pl.expenseOverBudget.minDiff)))rows.push({b,av,bv,gap,amount:gap,reason:tr('مصروف أعلى من الميزانية')});
  }
  return rows.sort((a,b)=>b.amount-a.amount);
}

function drawBudget(P=periods()){
  ['b1','b2','b3','b4'].forEach(k=>{if(ch[k]){ch[k].destroy();delete ch[k]}});
  const selected=P.cur,ix=selected.filter(i=>BM[i]),body=$('#budget-body'),empty=$('#budget-empty');
  if(!HASB){body.style.display='none';empty.style.display='block';empty.textContent=tr('لا توجد ميزانية في الملفات المحملة.');$('#budget-info').textContent='';return}
  if(!ix.length){body.style.display='none';empty.style.display='block';empty.textContent=tr('لا توجد ميزانية للفترة المختارة.');$('#budget-info').textContent='';return}
  body.style.display='block';empty.style.display='none';
  const A=kp(ix),B=kp(ix,BM),covered=ix.length;
  $('#budget-info').textContent=`${tr('الميزانية متاحة لـ')} ${covered} ${tr('من أصل')} ${selected.length} ${tr('شهر')} — ${tr('المقارنة تعرض الأشهر المشتركة بين الفعلي والميزانية.')}`;
  const metrics=[['الإيراد','rev',false],['المصروفات التشغيلية','exp',true],['الربح الإجمالي','pr',false],['الربح الصافي','net',false]];
  $('#budget-kpi').innerHTML=metrics.map(([label,key,inverse])=>`<div class="card"><div class="mut">${tr(label)}</div><div class="big">${f2(A[key])} M</div><div class="sm">${tr('قيمة الميزانية')}: ${f2(B[key])} M<br>${tr('الانحراف عن الميزانية')}: ${budgetVariance(A[key],B[key],inverse)}</div></div>`).join('')
    +`<div class="card"><div class="mut">${tr('هامش الربح الإجمالي')}</div><div class="big">${A.mg.toFixed(1)}%</div><div class="sm">${tr('قيمة الميزانية')}: ${B.mg.toFixed(1)}%<br>${tr('الانحراف عن الميزانية')}: ${pp(A.mg-B.mg)}</div></div>`;

  const cs=getComputedStyle(document.documentElement),acc=cs.getPropertyValue('--acc').trim(),bd=cs.getPropertyValue('--bd').trim();
  Chart.defaults.color=cs.getPropertyValue('--mut').trim();Chart.defaults.borderColor=bd;
  const labels=ix.map(mshort),budgetColor='#f59e0b',actualColor=acc;
  const chart=(id,title,actualValues,budgetValues,colorActual=actualColor)=>new Chart($('#'+id),{type:'bar',data:{labels,datasets:[
    {label:tr(title),data:actualValues,backgroundColor:colorActual,borderRadius:4},
    {label:tr('قيمة الميزانية'),data:budgetValues,backgroundColor:budgetColor,borderRadius:4}
  ]},options:{maintainAspectRatio:false,scales:{x:{grid:{display:false},ticks:{maxTicksLimit:10}},y:{grid:{color:bd}}}}});
  ch.b1=chart('b1','إيراد فعلي',ix.map(i=>sm([i],'Revenue')/1e6),ix.map(i=>sm([i],'Revenue',BM)/1e6));
  ch.b2=chart('b2','مصروفات فعلية',ix.map(i=>OPX.reduce((s,g)=>s+sm([i],g),0)/1e6),ix.map(i=>OPX.reduce((s,g)=>s+sm([i],g,BM),0)/1e6));
  ch.b3=chart('b3','ربح إجمالي فعلي',ix.map(i=>kp([i]).pr/1e6),ix.map(i=>kp([i],BM).pr/1e6),'#059669');
  const deptSum=(S,d)=>ix.reduce((s,i)=>s+((S[i]||{})[d]||0),0),depts=[...new Set(ix.flatMap(i=>Object.keys(DR[i]||{})))].sort((a,b)=>deptSum(DR,b)-deptSum(DR,a)).slice(0,8);
  ch.b4=new Chart($('#b4'),{type:'bar',data:{labels:depts,datasets:[
    {label:tr('إيراد فعلي'),data:depts.map(d=>deptSum(DR,d)/1e6),backgroundColor:actualColor,borderRadius:4},
    {label:tr('قيمة الميزانية'),data:depts.map(d=>deptSum(BDR,d)/1e6),backgroundColor:budgetColor,borderRadius:4}
  ]},options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y:{grid:{color:bd}}}}});

  const monthRows=selected.map(i=>{
    const a=kp([i]),hasBudget=!!BM[i],b=hasBudget?kp([i],BM):null;
    return `<tr><td>${tr(lab(i))}</td><td>${f2(a.rev)}</td><td>${b?f2(b.rev):'—'}</td><td>${b?budgetVariance(a.rev,b.rev):'—'}</td><td>${f2(a.exp)}</td><td>${b?f2(b.exp):'—'}</td><td>${b?budgetVariance(a.exp,b.exp,true):'—'}</td><td>${f2(a.pr)}</td><td>${b?f2(b.pr):'—'}</td><td>${b?budgetVariance(a.pr,b.pr):'—'}</td></tr>`;
  }).join('');
  $('#bt1').innerHTML=`<tr><th>${tr('الشهر')}</th><th>${tr('إيراد فعلي')}</th><th>${tr('إيراد ميزانية')}</th><th>${tr('فرق الإيراد')}</th><th>${tr('مصروفات فعلية')}</th><th>${tr('مصروفات ميزانية')}</th><th>${tr('فرق المصروفات')}</th><th>${tr('ربح إجمالي فعلي')}</th><th>${tr('ربح إجمالي ميزانية')}</th><th>${tr('فرق الربح')}</th></tr>${monthRows}`;
  const gaps=collectBudgetExceptions(ix);
  const exHead=`<tr><th>${tr('الحساب')}</th><th>${tr('القسم')}</th><th>${tr('المجموعة')}</th><th>${tr('قيمة الفعلي')}</th><th>${tr('قيمة الميزانية')}</th><th>${tr('الفرق بالجنيه')}</th><th>${tr('مراجعة')}</th></tr>`,
    exRow=x=>`<tr><td><bdi>${htmlEsc(x.b.name)}</bdi></td><td><bdi>${htmlEsc(x.b.dept)}</bdi></td><td>${tr(GL[x.b.g]||x.b.g)}</td><td>${fx(x.av)}</td><td>${fx(x.bv)}</td><td>${fx(x.gap)}</td><td><span class="chip neg">${x.reason}</span></td></tr>`,
    exFill=(id,list)=>{$(id).innerHTML=exHead+(list.length?list.slice(0,20).map(exRow).join(''):`<tr><td colspan="7" class="mut">${tr('لا توجد بنود في هذا القسم.')}</td></tr>`)};
  exFill('#bt2r',gaps.filter(x=>x.b.g==='Revenue'));exFill('#bt2',gaps.filter(x=>x.b.g!=='Revenue'));
  $('#budget-exception-note').textContent=gaps.length?`${gaps.length} ${tr('بندًا يتجاوز حدود المراجعة الحالية')}`:tr('لا توجد بنود تتجاوز حدود المراجعة الحالية.');
}
