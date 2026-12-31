function fillM(){
  const y=+$('#y').value,ms=IDX.filter(i=>Math.floor(i/12)===y).map(i=>i%12+1);
  $('#m').innerHTML='<option value="0">كل السنة (من بداية السنة)</option>'+ms.map(m=>`<option value="${m}">${MN[m-1]}</option>`).join('');
}
$('#y').addEventListener('change',()=>{fillM();$('#m').value=0;render()});
$('#m').addEventListener('change',render);
$('#an-type').addEventListener('change',e=>{anSel.clear();if(e.target.value)anSel.add(e.target.value);anomalies(periods())});$('#an-all').addEventListener('change',()=>anomalies(periods()));
$('#an-sum').addEventListener('click',e=>{const b=e.target.closest('[data-an-type]');if(!b)return;// each press ticks or unticks one type; "all types" clears the ticks
  const t=b.dataset.anType;if(!t)anSel.clear();else if(!anSel.delete(t))anSel.add(t);
  $('#an-type').value=anSel.size===1?[...anSel][0]:'';anomalies(periods())});
$('#fb-y').addEventListener('change',()=>{fillFBMonths(0);drawFB()});
$('#fb-m').addEventListener('change',drawFB);
$('#wf-mode').addEventListener('change',drawCharts);

function periods(){
  const y=+$('#y').value,m=+$('#m').value;
  if(m>0){const i=y*12+m-1;return{cur:[i],c1:[i-1],c2:[i-12],l1:'الشهر السابق',l2:'نفس الشهر العام الماضي'}}
  const ix=IDX.filter(i=>Math.floor(i/12)===y);
  return{cur:ix,c1:ix.map(i=>i-12).filter(i=>M[i]),c2:null,l1:'نفس الفترة العام الماضي',l2:''};
}
function render(){
  const P=periods(),A=kp(P.cur),B=kp(P.c1),C=P.c2?kp(P.c2):null,hB=has(P.c1),hC=P.c2&&has(P.c2),Pb=P.cur.filter(i=>BM[i]),Bd=kp(Pb,BM),Ab=kp(Pb),hBd=HASB&&Pb.length>0;
  SEL=P.cur;
  $('#pl').textContent=(HASB&&Pb.length<P.cur.length?`(الموازنة متاحة لـ ${Pb.length} شهر فقط) `:'')+(P.cur.length>1?`الفترة: ${lab(P.cur[0])} إلى ${lab(P.cur[P.cur.length-1])}`:`الشهر: ${lab(P.cur[0])}`);
  const yr=+$('#y').value,yi=IDX.filter(i=>Math.floor(i/12)===yr);
  const spData=k=>yi.map(i=>kp([i])[k]);
  const spColors={rev:'#3b82f6',exp:'#f59e0b',pr:'#10b981',no:'#94a3b8',net:'#059669',mg:'#8b5cf6',ng:'#6366f1'};
  let h=[['الإيراد','rev',0],['المصروفات التشغيلية','exp',1],['الربح الإجمالي','pr',0],['المصروفات غير التشغيلية','no',1],['الربح الصافي','net',0]].map(([t,k,inv])=>
    `<div class="card clk k-${k}" data-pl-k="${k}" role="button" tabindex="0"><div class="kpi-top"><div class="mut">${t}</div>${sparkline(spData(k),spColors[k])}</div><div class="big">${fx(A[k])} ج</div><div class="sm">${P.l1}: ${hB?chip(dl(A[k],B[k]),inv):'—'}${P.c2?`<br>${P.l2}: ${hC?chip(dl(A[k],C[k]),inv):'—'}`:''}${HASB?`<br>مقابل الموازنة: ${hBd?chip(dl(Ab[k],Bd[k]),inv):'—'}`:''}</div></div>`).join('');
  h+=[['هامش الربح الإجمالي','mg'],['هامش الربح الصافي','ng']].map(([t,k])=>`<div class="card clk k-${k}" data-pl-k="${k}" role="button" tabindex="0"><div class="kpi-top"><div class="mut">${t}</div>${sparkline(spData(k),spColors[k])}</div><div class="big">${A[k].toFixed(2)}%</div><div class="sm">${P.l1}: ${hB?pp(A[k]-B[k]):'—'}${P.c2?`<br>${P.l2}: ${hC?pp(A[k]-C[k]):'—'}`:''}${HASB?`<br>مقابل الموازنة: ${hBd?pp(Ab[k]-Bd[k]):'—'}`:''}</div></div>`).join('');
  $('#kp').innerHTML=Array.isArray(h)?h.join(''):h;
  drawPlDetails();
  drawQuarterCharts();
  const line=(n,a,b,c,inv,bd,z,za)=>`<tr${bd?' class="b"':''}><td>${n}</td><td>${f2(a)}</td>${HASB?`<td>${hBd?f2(z):'—'}</td><td>${hBd?chip(dl(za,z),inv):''}</td>`:''}<td>${hB?f2(b):'—'}</td><td>${hB?chip(dl(a,b),inv):''}</td>${P.c2?`<td>${hC?f2(c):'—'}</td><td>${hC?chip(dl(a,c),inv):''}</td>`:''}</tr>`;
  $('#t1').innerHTML='<tr><th>البند</th><th>الفعلي</th>'+(HASB?'<th>الموازنة</th><th>الفرق عن الموازنة</th>':'')+'<th>'+P.l1+'</th><th>التغير</th>'+(P.c2?'<th>'+P.l2+'</th><th>التغير</th>':'')+'</tr>'
    +['Revenue',...OPX].map(g=>line(GL[g],sm(P.cur,g),sm(P.c1,g),P.c2?sm(P.c2,g):0,g!=='Revenue',0,sm(Pb,g,BM),sm(Pb,g))).join('')
    +line('إجمالي المصروفات التشغيلية',A.exp,B.exp,C?C.exp:0,1,1,Bd.exp,Ab.exp)+line('الربح الإجمالي',A.pr,B.pr,C?C.pr:0,0,1,Bd.pr,Ab.pr)+line('مصروفات غير تشغيلية',A.no,B.no,C?C.no:0,1,0,Bd.no,Ab.no)+line('الربح الصافي',A.net,B.net,C?C.net:0,0,1,Bd.net,Ab.net);
  // yearly like-for-like
  const k=LAST%12+1,ys=[...new Set(IDX.map(i=>Math.floor(i/12)))];
  $('#yh').textContent='ملخص السنوات (مقارنة عادلة: يناير إلى '+MN[k-1]+' لكل سنة، بالمليون)';
  let t2='<tr><th>السنة</th><th>إيراد السنة كاملة</th><th>الإيراد</th><th>المصروفات</th><th>الربح الإجمالي</th><th>الهامش</th><th>نمو الإيراد</th><th>نمو الربح</th></tr>',pv=null;
  for(const y of ys){
    const lf=Array.from({length:k},(_,j)=>y*12+j).filter(i=>M[i]),full=IDX.filter(i=>Math.floor(i/12)===y),K=kp(lf);
    t2+=`<tr><td>${y}</td><td>${f2(kp(full).rev)}</td><td>${f2(K.rev)}</td><td>${f2(K.exp)}</td><td>${f2(K.pr)}</td><td>${K.mg.toFixed(1)}%</td><td>${pv?chip(dl(K.rev,pv.rev)):'—'}</td><td>${pv?chip(dl(K.pr,pv.pr)):'—'}</td></tr>`;pv=K;
  }
  $('#t2').innerHTML=t2;
  // departments
  const ds=(ix,d)=>ix.reduce((a,i)=>a+((DR[i]||{})[d]||0),0),dsb=(ix,d)=>ix.reduce((a,i)=>a+((BDR[i]||{})[d]||0),0);
  const dp=[...new Set(IDX.flatMap(i=>Object.keys(DR[i]||{})))].filter(d=>Math.abs(ds(P.cur,d))+Math.abs(ds(P.c1,d))>1).sort((a,b)=>ds(P.cur,b)-ds(P.cur,a));
  $('#t3').innerHTML='<tr><th>القسم</th><th>الفعلي</th><th>الحصة</th>'+(HASB?'<th>الموازنة</th><th>الفرق عن الموازنة</th>':'')+'<th>'+P.l1+'</th><th>التغير</th></tr>'
    +dp.map(d=>`<tr><td><bdi>${d}</bdi></td><td>${f2(ds(P.cur,d))}</td><td>${A.rev?(ds(P.cur,d)/A.rev*100).toFixed(1):0}%</td>${HASB?`<td>${hBd?f2(dsb(Pb,d)):'—'}</td><td>${hBd?chip(dl(ds(Pb,d),dsb(Pb,d))):''}</td>`:''}<td>${hB?f2(ds(P.c1,d)):'—'}</td><td>${hB?chip(dl(ds(P.cur,d),ds(P.c1,d))):''}</td></tr>`).join('');
  $('#t4').innerHTML='<tr><th>الشهر</th><th>الإيراد</th><th>المصروفات التشغيلية</th><th>الربح الإجمالي</th><th>غير تشغيلية</th><th>الربح الصافي</th></tr>'+yi.concat([null]).map(i=>{const K=i==null?kp(yi):kp([i]);return `<tr${i==null?' class="b"':''}><td>${i==null?'الإجمالي':lab(i)}</td><td>${fx(K.rev)}</td><td>${fx(K.exp)}</td><td>${fx(K.pr)}</td><td>${fx(K.no)}</td><td>${fx(K.net)}</td></tr>`}).join('');
  $('#t5').innerHTML='<tr><th>المجموعة</th><th>المبلغ</th><th>عدد الحسابات</th></tr>'+['Revenue',...OPX,'NonOp','Alloc','Unmapped'].map(g=>`<tr><td>${GL[g]||({NonOp:'غير تشغيلية (NonOp)',Alloc:'تحويلات HR/الكافتيريا (Alloc)',Unmapped:'غير مطابقة للدليل'})[g]}</td><td>${fx(sm(P.cur,g))}</td><td>${Object.values(ACC).filter(a=>a.g===g&&P.cur.some(i=>a.s[i])).length}</td></tr>`).join('');
  $('#fi').textContent='صفوف مقروءة: '+NROWS+' | مربوطة بالاسم: '+NFB+' | غير مطابقة: '+NUNM+' | ملفات: '+FILES;
  anomalies(P);
  drawCharts();if($('#pg-history').style.display==='block')drawHist();if($('#pg-budget').style.display==='block')drawBudget(P);if($('#pg-fb').style.display==='block')drawFB();
}