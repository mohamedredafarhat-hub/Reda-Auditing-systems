// Salaries page: extra checks (P&L reconciliation, basic vs extras, pay by title, employee checks).
const slKey=s=>String(s||'').toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]/g,'');
const slMed=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):0};
const slFlag=p=>p==null?'<span class="mut">—</span>':`<span class="chip ${Math.abs(p)>AUDIT_RULES.salaries.payrollVsPL.percent?'neg':'pos'}">${p>=0?'+':''}${p.toFixed(1)}%</span>`;
const slPc=(a,b)=>b?(a/b*100).toFixed(1)+'%':'—';
function drawSalChecks(rows,bm,mon,S){
  const hasPL=typeof IDX!=='undefined'&&IDX&&IDX.length,all=slByMonth(SAL.rows.filter(r=>slInRange(r.i,S)));
  // 1+2. salaries file vs P&L payroll, and payroll as % of revenue / budget
  const both=Object.keys(all).map(Number).filter(i=>hasPL&&M[i]).sort((a,b)=>a-b);
  if(!both.length){$('#sl-rec-note').textContent=tr('المطابقة تحتاج تحميل ملف البيانات (P&L) ودليل الحسابات، وأن تتقاطع شهوره مع شهور الرواتب.')}
  else{
    $('#sl-rec-note').textContent=`${tr('الأشهر المقارنة')}: ${both.map(slLab).join(' | ')} | ${tr('المطابقة تتجاهل فلاتر القطاع والإدارة والقسم الفرعي والموظف.')}`;
    const sal=i=>all[i].reduce((a,r)=>a+r.earn,0);
    const hd=[tr('الشهر'),tr('إجمالي المرتبات (ملف الرواتب)'),tr('الرواتب في P&L'),tr('الفرق'),tr('الفرق %'),tr('الإيراد'),tr('الرواتب في P&L % من الإيراد'),tr('ملف الرواتب % من الإيراد'),tr('الميزانية: الرواتب % من الإيراد')];
    const body=both.map(i=>{const s=sal(i),p=M[i].Payroll||0,rv=M[i].Revenue||0,bp=(BM[i]||{}).Payroll,br=(BM[i]||{}).Revenue;return`<tr>${slTd(slLab(i),'tl')}${slTd(k0(s))}${slTd(k0(p))}${slTd((s-p>=0?'+':'')+k0(s-p))}${slTd(slFlag(p?(s-p)/Math.abs(p)*100:null))}${slTd(k0(rv))}${slTd(slPc(p,rv))}${slTd(slPc(s,rv))}${slTd(br?slPc(bp||0,br):'—')}</tr>`});
    $('#sl-rec').innerHTML=slTbl(hd,body);
    const D={};const g=(k,n)=>D[k]=D[k]||{n,s:0,p:0,rv:0};
    both.forEach(i=>all[i].forEach(r=>{g(slKey(r.pl),r.pl).s+=r.earn}));
    for(const no in ACC){const a=ACC[no];if(a.g!=='Payroll')continue;both.forEach(i=>{if(a.s[i])g(slKey(a.dept),a.dept).p+=a.s[i]})}
    both.forEach(i=>{const d=DR[i]||{};for(const k in d)g(slKey(k),k).rv+=d[k]});
    const dh=[tr('قطاع P&L'),tr('إجمالي المرتبات (ملف الرواتب)'),tr('الرواتب في P&L'),tr('الفرق'),tr('الفرق %'),tr('الإيراد'),tr('الرواتب في P&L % من الإيراد')];
    $('#sl-rec-d').innerHTML=slTbl(dh,Object.values(D).sort((a,b)=>b.s-a.s).map(x=>`<tr>${slTd(htmlEsc(x.n),'tl')}${slTd(x.s?k0(x.s):'—')}${slTd(x.p?k0(x.p):'—')}${slTd(x.s&&x.p?(x.s-x.p>=0?'+':'')+k0(x.s-x.p):'—')}${slTd(x.s&&x.p?slFlag((x.s-x.p)/Math.abs(x.p)*100):'—')}${slTd(x.rv?k0(x.rv):'—')}${slTd(x.rv&&x.p?slPc(x.p,x.rv):'—')}</tr>`));
  }
  // 3. basic vs extras (months that have basic data)
  const bk=r=>SAL.basic[r.code+'|'+r.i],bms=mon.filter(i=>bm[i].some(r=>bk(r)!=null));
  if(!bms.length){$('#sl-bas-note').textContent=tr('لا توجد بيانات المرتب الأساسي للفترة المختارة (شيت Basic Salary يغطي أشهرًا محددة فقط).')}
  else{
    const lm=bms[bms.length-1],rs=bm[lm].filter(r=>bk(r)!=null),G={};
    $('#sl-bas-note').textContent=`${tr('الشهر المعروض')}: ${slLab(lm)} | ${tr('الأشهر التي لها مرتب أساسي')}: ${bms.map(slLab).join(' | ')} | ${tr('الإضافات = الإجمالي − المرتب الأساسي (إضافي، حوافز، بدلات).')}`;
    rs.forEach(r=>{const x=G[r.pl]=G[r.pl]||{n:0,b:0,e:0};x.n++;x.b+=bk(r);x.e+=r.earn});
    $('#sl-bas').innerHTML=slTbl([tr('قطاع P&L'),tr('عدد الموظفين'),tr('المرتب الأساسي'),tr('الإجمالي'),tr('الإضافات'),tr('الإضافات % من الأساسي')],Object.entries(G).sort((a,b)=>b[1].e-a[1].e).map(([k,x])=>`<tr>${slTd(htmlEsc(k),'tl')}${slTd(x.n)}${slTd(k0(x.b))}${slTd(k0(x.e))}${slTd(k0(x.e-x.b))}${slTd(slPc(x.e-x.b,x.b))}</tr>`));
    $('#sl-bas-e').innerHTML=slTbl([tr('الاسم'),tr('القسم الفرعي'),tr('المرتب الأساسي'),tr('الإجمالي'),tr('الإضافات % من الأساسي')],rs.map(r=>({r,b:bk(r)})).sort((a,c)=>(c.r.earn/c.b)-(a.r.earn/a.b)).slice(0,10).map(({r,b})=>`<tr class="clk" data-slcode="${htmlEsc(r.code)}">${slTd(htmlEsc(r.name),'tl')}${slTd(htmlEsc(r.sec),'tl')}${slTd(k0(b))}${slTd(k0(r.earn))}${slTd(slPc(r.earn-b,b))}</tr>`));
  }
  // 4. pay by job title (last month in range)
  const lr=bm[mon[mon.length-1]],T={};lr.forEach(r=>{const t=(SAL.emp[r.code]||{}).title||'—';(T[t]=T[t]||[]).push(r.earn)});
  $('#sl-ttl-note').textContent=`${tr('الشهر المعروض')}: ${slLab(mon[mon.length-1])} | ${tr('الإجمالي يشمل الإضافات المتغيرة، فالفروق قد تكون إضافي وليست مرتبًا أساسيًا مختلفًا.')}`;
  $('#sl-ttl').innerHTML=slTbl([tr('الوظيفة'),tr('عدد الموظفين'),tr('الأدنى'),tr('الوسيط'),tr('الأعلى'),tr('الأعلى ÷ الأدنى')],Object.entries(T).filter(([t,a])=>a.length>=2&&t!=='—').map(([t,a])=>({t,a,mn:Math.min(...a),mx:Math.max(...a)})).sort((x,y)=>y.mx/y.mn-x.mx/x.mn).slice(0,30).map(x=>{const sp=x.mx/x.mn;return`<tr>${slTd(htmlEsc(x.t),'tl')}${slTd(x.a.length)}${slTd(k0(x.mn))}${slTd(k0(slMed(x.a)))}${slTd(k0(x.mx))}${slTd(`<span class="chip ${sp>=AUDIT_RULES.salaries.titlePaySpread.ratio&&x.a.length>=AUDIT_RULES.salaries.titlePaySpread.minEmployees?'neg':'nt'}">${sp.toFixed(2)}x</span>`)}</tr>`}));
  // 5. employee checks
  const byC={};rows.forEach(r=>(byC[r.code]=byC[r.code]||[]).push(r));
  const out=[],add=(t,e,d)=>out.push(`<tr class="clk" data-slcode="${htmlEsc(e.code)}">${slTd(tr(t),'tl')}${slTd(htmlEsc(e.name),'tl')}${slTd(htmlEsc(e.code),'tl')}${slTd(d,'tl')}</tr>`);
  const names={};Object.values(SAL.emp).forEach(e=>(names[e.name.toLowerCase()]=names[e.name.toLowerCase()]||[]).push(e.code));
  for(const c in byC){const rs=byC[c].sort((a,b)=>a.i-b.i),e=SAL.emp[c],z=rs.filter(r=>r.net<=0),ni=rs.filter(r=>r.ins===0&&r.net>0);
    if(z.length>=AUDIT_RULES.salaries.zeroNet.minMonths)add('صافي صفر أو سالب في شهرين أو أكثر',e,z.map(r=>slLab(r.i)).join(' | '));
    if(ni.length>=AUDIT_RULES.salaries.noInsurance.minMonths)add('يُصرف له مرتب بدون تأمينات لثلاثة أشهر أو أكثر',e,`${ni.length} ${tr('شهر')}`);
    const bad=/^7amra$/i.test(e.name);if(bad)add('اسم غير معروف (خطأ بحث في عمود الاسم)',e,`${rs.length} ${tr('شهر')}`);
    else if(names[e.name.toLowerCase()].length>1)add('نفس الاسم بكودين مختلفين',e,names[e.name.toLowerCase()].join(' / '));
    if(!e.title&&!bad)add('غير موجود في شيت Employes',e,'—');}
  $('#sl-chk').innerHTML=slTbl([tr('الفحص'),tr('الاسم'),tr('كود الموظف'),tr('تفاصيل الملاحظة')],out);
  $('#sl-chk-note').textContent=`${tr('عدد الحالات')}: ${out.length}`;
}
