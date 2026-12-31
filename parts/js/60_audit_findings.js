// note types ticked in the chips; empty means all types
const anSel=new Set();
function anomalies(P){
  const inP=i=>P.cur.includes(i),rows=[],HOTEL='الفندق ككل';
  const T={ob:'تجاوز المصروف للموازنة',rb:'قصور الإيراد عن الموازنة',up:'ارتفاع غير اعتيادي في المصروف',dn:'انخفاض غير اعتيادي في المصروف',ng:'قيد سالب بقيمة جوهرية',st:'توقف الترحيل: آخر ترحيل',sw:'تغير جوهري في إيرادات الفندق',al:'تحويلات غير متوازنة',md:'تغير الحساب عن الشهر السابق',fr:'حسابات مستحدثة أو أُعيد تنشيطها',nz:'حسابات بلا حركة في الشهر السابق',cr:'قاعدة مخصصة'};
  const add=(t,dept,acct,m,act,ref,basis,ui)=>{const ok=act!=null&&ref!=null;rows.push({t,dept,acct,m,act,ref,basis,ui,diff:ok?act-ref:null,pct:ok?dl(act,ref):null})};
  SP.filter(x=>inP(x.i)).forEach(x=>add(x.up?'up':'dn',x.a.dept,x.a.name,lab(x.i),x.v,x.md,'متوسط ستة شهور سابقة'));
  P.cur.filter(i=>M[i-1]).forEach(i=>{const a=sm([i],'Revenue'),b=sm([i-1],'Revenue'),p=dl(a,b);if(p!=null&&Math.abs(p)>AUDIT_RULES.pl.revenueSwing.percent)add('sw',HOTEL,'إجمالي الإيراد',lab(i),a,b,'الشهر السابق',1)});
  Object.values(ACC).filter(a=>a.g==='Revenue').forEach(a=>{const nz=IDX.filter(i=>(a.s[i]||0)!==0);if(nz.length>=AUDIT_RULES.pl.stoppedPosting.minPostedMonths&&nz[nz.length-1]<=LAST-AUDIT_RULES.pl.stoppedPosting.silentMonths)add('st',a.dept,a.name,lab(nz[nz.length-1]),null,null,'')});
  P.cur.filter(i=>Math.abs(sm([i],'Alloc'))>AUDIT_RULES.pl.unbalancedTransfers.tolerance).forEach(i=>add('al',HOTEL,'صافي تحويلات الأقسام',lab(i),sm([i],'Alloc'),0,'صفر',1));
  // month-over-month change per account; a month already reported as an unusual spike or drop is not repeated
  const mc=AUDIT_RULES.pl.monthChange;
  Object.values(ACC).filter(a=>a.g!=='Alloc'&&a.g!=='Unmapped').forEach(a=>P.cur.filter(i=>M[i-1]).forEach(i=>{
    const v=a.s[i]||0,b=a.s[i-1]||0,p=dl(v,b);
    if(p!=null&&Math.abs(p)>=mc.percent&&Math.abs(v-b)>=mc.minDiff&&!SP.some(x=>x.a===a&&x.i===i))add('md',a.dept,a.name,lab(i),v,b,'الشهر السابق')}));
  drawDeptChange(P);addAccountNotes(P,add);drawAccountView();
  NEG.filter(o=>inP(o.i)).forEach(o=>add('ng',o.dept,o.name,lab(o.i),o.amt,null,''));
  if(HASB){const bm=P.cur.filter(i=>BM[i]);
    if(bm.length){const per=bm.length>1?lab(bm[0])+' – '+lab(bm[bm.length-1]):lab(bm[0]);
      for(const no in BACC){const b=BACC[no];if(b.g==='Alloc'||b.g==='NonOp')continue;
        const bv=bm.reduce((s,i)=>s+(b.s[i]||0),0),av=bm.reduce((s,i)=>s+((((ACC[no]||{}).s)||{})[i]||0),0),df=av-bv;
        if(b.g==='Revenue'){if(bv>AUDIT_RULES.pl.revenueUnderBudget.minBudget&&av<AUDIT_RULES.pl.revenueUnderBudget.ratio*bv)add('rb',b.dept,b.name,per,av,bv,'الموازنة')}
        else if((bv>0&&av>AUDIT_RULES.pl.expenseOverBudget.ratio*bv&&df>AUDIT_RULES.pl.expenseOverBudget.minDiff)||(bv<=0&&df>AUDIT_RULES.pl.expenseOverBudget.minDiff))add('ob',b.dept,b.name,per,av,bv,'الموازنة')}}}
  crRows(P).forEach(x=>rows.push(x));
  const counts={};rows.forEach(r=>counts[r.t]=(counts[r.t]||0)+1);
  AN_TOTAL=rows.filter(r=>r.t!=='st').length; // stopped posting is information only
  const picked=anSel.size>0,all=$('#an-all').checked;let out=[];
  // one filter button per rule; same selection as the drop-down
  const btn=(t,label,n)=>`<button type="button" class="an-chip${t==='st'?' low':''}${(t?anSel.has(t):!picked)?' on':''}" data-an-type="${t}" aria-pressed="${t?anSel.has(t):!picked}">${label}: ${n}</button>`;
  $('#an-sum').innerHTML=btn('','كل الأنواع',AN_TOTAL)+Object.keys(T).filter(t=>counts[t]||anSel.has(t)).sort((a,b)=>(a==='st')-(b==='st')).map(t=>btn(t,T[t],counts[t]||0)).join('');
  for(const t of Object.keys(T)){if(picked?!anSel.has(t):t==='st')continue;const r=rows.filter(x=>x.t===t).sort((a,b)=>Math.abs(b.diff!=null?b.diff:(b.act||0))-Math.abs(a.diff!=null?a.diff:(a.act||0)));out.push(...(all||anSel.has(t)||t==='cr'?r:r.slice(0,AUDIT_RULES.pl.display.topPerType)))}
  // say so when the table holds fewer notes than the counter, and offer the rest
  const want=picked?rows.filter(r=>anSel.has(r.t)).length:AN_TOTAL,more=$('#an-more');
  more.hidden=out.length>=want;
  more.innerHTML=out.length>=want?'':`<span>${tr('المعروض')}: <b>${out.length}</b> / <b>${want}</b> (${tr('أكبر 12 من كل نوع')})</span> <button type="button" class="fb-slicer" data-an-showall>${tr('عرض الكل')}</button>`;
  // shown apart and collapsed, unless chosen in the filter
  const st=picked?[]:rows.filter(r=>r.t==='st').sort((a,b)=>String(a.dept).localeCompare(String(b.dept))||String(a.acct).localeCompare(String(b.acct)));
  $('#an-st-box').style.display=st.length?'':'none';$('#an-st-n').textContent=st.length;
  $('#an-st').innerHTML='<tr>'+pickHead()+'<th class="tl">رقم الحساب</th><th class="tl">اسم الحساب</th><th class="tl">القسم</th><th class="tl">آخر ترحيل</th></tr>'+st.map(r=>`<tr${pickRow('st|'+r.dept+'|'+r.acct)}>${pickCell('st|'+r.dept+'|'+r.acct)}<td class="tl"><bdi>${htmlEsc(accCodes()[r.dept+'|'+r.acct]||'—')}</bdi></td><td class="tl"><bdi>${htmlEsc(r.acct)}</bdi></td><td class="tl"><bdi>${htmlEsc(r.dept)}</bdi></td><td class="tl">${r.m}</td></tr>`).join('');
  const f=v=>v==null?'—':k0(v),sg=v=>v==null?'—':(v>0?'+':'')+k0(v);
  const cls=r=>r.diff==null?'':(r.t==='sw'?(r.diff>0?'pos':'neg'):(r.t==='dn'||r.t==='ng'||r.t==='al'||r.t==='md'||r.t==='fr'||r.t==='nz'||r.t==='cr'?'warn':'neg'));
  if(!out.length){$('#an').innerHTML='<tr><td colspan="8" class="tl mut">لا توجد ملاحظات حسب المعايير الحالية.</td></tr>';return}
  // grouped by note type, then by department, so the type is written once instead of on every row
  const kind=r=>r.lbl?'<bdi>'+htmlEsc(r.lbl)+'</bdi>':T[r.t],codes=accCodes();
  // the month is written once above its notes, not on every row
  const order=P.cur.slice().sort((a,b)=>a-b).map(lab),at=m=>{const n=order.indexOf(m);return n<0?order.length:n};
  const months=[...new Set(out.map(r=>r.m))].sort((a,b)=>at(a)-at(b));
  const head='<tr>'+pickHead()+'<th class="tl">رقم الحساب</th><th class="tl">اسم الحساب</th><th class="tl">أساس المقارنة</th><th>الفعلي</th><th>المرجع</th><th>الفرق</th><th>نسبة الفرق</th></tr>';
  const single=months.length===1,when=single?months[0]:P.cur.length?lab(Math.min(...P.cur))+' – '+lab(Math.max(...P.cur)):'';
  $('#an').dataset.note=out.length?`${tr(single?'الشهر':'الفترة')}: ${when}`:'';
  let h=head;
  // inside each department: revenue accounts first, then expense accounts
  const rev=new Set([...Object.values(BACC),...Object.values(ACC)].filter(a=>a.g==='Revenue').map(a=>a.dept+'|'+a.name));
  const side=r=>rev.has(r.dept+'|'+r.acct)?0:1;
  { // each type appears once, also when several months are shown
    const byKind=new Map();out.forEach(r=>(byKind.get(kind(r))||byKind.set(kind(r),[]).get(kind(r))).push(r));
    for(const [name,list] of byKind){
      h+=`<tr class="grp tg"><td colspan="8">${name} <span class="mut">(${list.length})</span></td></tr>`;
      const by={};list.forEach(r=>(by[r.dept]=by[r.dept]||[]).push(r));
      for(const d of Object.keys(by).sort((a,b)=>(a===HOTEL?-1:b===HOTEL?1:by[b].length-by[a].length||a.localeCompare(b)))){
        h+=`<tr class="grp"><td colspan="8">${d===HOTEL?HOTEL:'<bdi>'+htmlEsc(d)+'</bdi>'} <span class="mut">(${by[d].length})</span></td></tr>`;
        let shown=-1;
        by[d].sort((a,b)=>side(a)-side(b)||String(a.acct).localeCompare(String(b.acct))).forEach(r=>{
          if(d!==HOTEL&&side(r)!==shown){shown=side(r);h+=`<tr class="grp ts"><td colspan="8">${shown?'حسابات المصروفات':'حسابات الإيراد'} <span class="mut">(${by[d].filter(x=>side(x)===shown).length})</span></td></tr>`}
          const k=[r.t,r.dept,r.acct,r.m,r.basis,r.lbl].join('|');
  h+=`<tr${pickRow(k)} data-v="${r.act??''}">${pickCell(k)}<td class="tl"><bdi>${htmlEsc(codes[r.dept+'|'+r.acct]||'—')}</bdi></td><td class="ac">${r.ui?r.acct:'<bdi>'+htmlEsc(r.acct)+'</bdi>'}</td><td class="tl">${r.basis||'—'}</td><td>${f(r.act)}</td><td>${f(r.ref)}</td><td class="${cls(r)}">${sg(r.diff)}</td><td class="${cls(r)}">${r.pct==null?'—':(r.pct>0?'+':'')+r.pct.toFixed(1)+'%'}</td></tr>`});
      }
    }
  }
  $('#an').innerHTML=h;
  pickSync();
}
// each department's revenue, expenses and profit for the selected month against the month before
function drawDeptChange(P){
  const i=P.cur[P.cur.length-1],has_=i!=null&&M[i]&&M[i-1],card=$('#md-card');card.hidden=!has_;if(!has_)return;
  const acc=Object.values(ACC).filter(a=>a.g==='Revenue'||OPX.includes(a.g));
  const calc=(list,m)=>{let r=0,e=0;for(const a of list){const v=a.s[m]||0;if(a.g==='Revenue')r+=v;else e+=v}return[r,e,r-e]};
  const row=(name,list,cls)=>{const c=calc(list,i),p=calc(list,i-1);
    return `<tr${cls}><td class="tl">${name}</td>`+c.map((v,n)=>{const d=dl(v,p[n]),big=d!=null&&Math.abs(d)>=AUDIT_RULES.pl.monthChange.percent&&Math.abs(v-p[n])>=AUDIT_RULES.pl.monthChange.minDiff;
      return `<td>${k0(v)}</td><td>${k0(p[n])}</td><td>${d==null?'—':big?`<span class="chip ${(d>0)===(n!==1)?'pos':'neg'}">${d>0?'+':''}${d.toFixed(1)}%</span>`:(d>0?'+':'')+d.toFixed(1)+'%'}</td>`}).join('')+'</tr>'};
  const deps=[...new Set(acc.map(a=>a.dept))].map(d=>[d,acc.filter(a=>a.dept===d)]).filter(([,l])=>calc(l,i).concat(calc(l,i-1)).some(v=>v));
  $('#md-h').textContent=`${lab(i)} / ${lab(i-1)}`;
  $('#md-t').innerHTML='<tr><th class="tl">القسم</th>'+['الإيراد','المصروفات','الربح'].map(h=>`<th>${h}</th><th>الشهر السابق</th><th>التغير</th>`).join('')+'</tr>'
    +deps.map(([d,l])=>row(`<bdi>${htmlEsc(d)}</bdi>`,l,'')).join('')+row('الإجمالي',acc,' class="b"');
}
Object.assign(EN,{"تغير الحساب عن الشهر السابق":"Account change from previous month","مقارنة الأقسام بالشهر السابق":"Departments against the previous month","المصروفات":"Expenses","الربح":"Profit","تغير أي حساب 30% أو أكثر عن الشهر السابق بفارق 5 آلاف على الأقل.":"Any account moving 30% or more from the previous month, by at least 5,000."});
$('#an-more').addEventListener('click',e=>{if(!e.target.closest('[data-an-showall]'))return;const c=$('#an-all');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))});
Object.assign(EN,{"المعروض":"Shown","أكبر 12 من كل نوع":"largest 12 of each type"});
// account number for a note, looked up by department and name (the file's numbers are the keys of ACC)
const accCodes=()=>Object.fromEntries(Object.entries(ACC).filter(([k])=>/^\d+$/.test(k)).map(([k,a])=>[a.dept+'|'+a.name,k]));
Object.assign(EN,{"رقم الحساب":"Account no."});
