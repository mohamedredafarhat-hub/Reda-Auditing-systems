/* ===== Balance sheet page. Rules live in 05_audit_rules.js ===== */
const BS={ok:false};let bsTab='summary',bsY='all',bsM='all';
// Months inside the selected year / month
const bsRange=()=>BS.months.map((k,i)=>i).filter(i=>(bsY==='all'||BS.months[i].slice(0,4)===bsY)&&(bsM==='all'||BS.months[i].slice(5)===bsM));
// Run the rules on every month in the range, then keep one row per account with first and latest month
function bsFindings(idx){
  const inR=new Set(idx.map(i=>BS.months[i])),keep=BS.m,map=AUDIT_RULES.bs.filter(r=>r.on!==false).map(r=>({r,rows:new Map()}));
  for(const i of idx){BS.m=i;for(const x of runBSRules()){const g=map.find(y=>y.r===x.r);if(x.error){g.error=x.error;continue}
    for(const row of x.rows){const fixed=row.value===null;if(!fixed&&!inR.has(row.month))continue;
      const k=row.acct+'|'+(row.en||''),o=g.rows.get(k);
      if(!o)g.rows.set(k,{...row,fixed,seen:new Map([[row.month,row]])});else o.seen.set(row.month,row)}}}
  BS.m=keep;
  return map.map(g=>{
    const out=[];
    for(const o of g.rows.values()){
      if(o.fixed){out.push(o);continue}
      const at=[...o.seen.keys()].map(k=>BS.months.indexOf(k)).sort((x,y)=>x-y);
      let start=at[0];
      at.forEach((i,n)=>{if(g.r.perMonth||at[n+1]!==i+1){out.push({...o.seen.get(BS.months[i]),from:BS.months[g.r.perMonth?i:start]});start=at[n+1]}});
    }
    return{r:g.r,error:g.error,rows:out};
  });
}
function parseBS(tx,ac){
  BS.ok=false;bsY=bsM='all';if(!tx||!ac)return;
  const col=(h,n)=>h.findIndex(x=>String(x||'').trim().toLowerCase()===n),H=ac[0].map(x=>x),T=tx[0];
  const c={no:col(H,'account number'),name:col(H,'account name'),open:col(H,'opening balance'),type:col(H,'type'),group:col(H,'group')};
  const t={no:col(T,'account number'),dr:col(T,'debit'),cr:col(T,'credit'),date:col(T,'date')};
  if(Object.values(c).concat(Object.values(t)).some(x=>x<0))return;
  const ym=v=>{const p=typeof v==='number'?XLSX.SSF.parse_date_code(v):null;return p?{key:p.y+'-'+String(p.m).padStart(2,'0'),end:p.d===new Date(p.y,p.m,0).getDate(),day:p.d}:null};
  const rows=tx.slice(1).filter(r=>r&&r[t.no]!=null&&ym(r[t.date]));
  const months=[...new Set(rows.map(r=>ym(r[t.date]).key))].sort(),n=months.length;if(!n)return;
  const issues=[],by={},zero=()=>Array(n).fill(0),net=zero(),seen=new Set();
  const issue=(acct,i,value,ar,en)=>issues.push({acct,i,month:months[i],value,ar,en});
  for(const r of ac.slice(1)){if(!r||r[c.no]==null)continue;const no=String(r[c.no]),name=String(r[c.name]||'').trim(),type=String(r[c.type]||'').trim();
    if(by[no]){issue(no+' '+name,0,null,'حساب مكرر في الدليل','Account listed twice');continue}
    const a=by[no]={no,name,label:no+' '+name,group:String(r[c.group]||'—').trim(),asset:/^a/i.test(type),open:+r[c.open]||0,dr:zero(),cr:zero()};
    if(r[c.open]==null||r[c.open]==='')issue(a.label,0,null,'رصيد افتتاحي فارغ (اعتُبر صفرًا)','Blank opening balance (treated as zero)');
    if(!/^(a|li)/i.test(type))issue(a.label,0,null,'نوع حساب غير معروف','Unknown account type')}
  for(const r of rows){const d=ym(r[t.date]),i=months.indexOf(d.key),no=String(r[t.no]),dr=+r[t.dr]||0,cr=+r[t.cr]||0,k=no+'|'+d.key+'|'+d.day,a=by[no];
    net[i]+=dr-cr;
    if(seen.has(k))issue(a?a.label:no,i,dr-cr,'قيد مكرر لنفس اليوم','Duplicate entry for the same day');seen.add(k);
    if(!d.end)issue(a?a.label:no,i,dr-cr,'تاريخ ليس آخر الشهر (يوم '+d.day+')','Not dated month end (day '+d.day+')');
    if(!a){issue(no,i,dr-cr,'حساب غير موجود في الدليل','Account not in the list');continue}
    a.dr[i]+=dr;a.cr[i]+=cr}
  const accounts=Object.values(by),assets=zero(),liab=zero();
  for(const a of accounts){let b=a.open;a.bal=a.dr.map((dr,i)=>b+=(a.asset?1:-1)*(dr-a.cr[i]));a.bal.forEach((v,i)=>(a.asset?assets:liab)[i]+=v)}
  Object.assign(BS,{ok:true,months,accounts,assets,liab,net,issues,m:n-1});
}
function runBSRules(){
  return AUDIT_RULES.bs.filter(r=>r.on!==false).map(r=>{try{return{r,rows:r.check(BS,r.limits)}}catch(e){return{r,rows:[],error:e.message}}});
}
function drawBS(){
  const el=$('#bs-body');if(!BS.ok){el.innerHTML='';return}
  const idx=bsRange(),s0=idx[0],m=idx[idx.length-1],before=a=>s0?a.bal[s0-1]:a.open,sum=v=>idx.reduce((t,i)=>t+v[i],0),f=v=>v==null?'—':Math.round(v*100)/100===0?'0':v.toLocaleString('en-US',{maximumFractionDigits:2}),ml=k=>lab(+k.slice(0,4)*12+ +k.slice(5)-1);
  const tbl=(h,rows)=>`<div class="sc"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.join('')}</table></div>`;
  const td=(v,cl)=>`<td class="${cl||''}">${v}</td>`,card=(t,v)=>`<div class="card"><div class="mut">${t}</div><div class="big">${v}</div></div>`;
  const res=bsFindings(idx),total=res.reduce((s,x)=>s+x.rows.length,0);
  const opt=(v,t)=>`<option value="${v}">${t}</option>`;
  $('#bs-year').innerHTML=opt('all',A2('كل السنوات','All years'))+[...new Set(BS.months.map(k=>k.slice(0,4)))].map(y=>opt(y,y)).join('');$('#bs-year').value=bsY;
  $('#bs-month').innerHTML=opt('all',A2('كل الشهور','All months'))+(bsY==='all'?[]:BS.months.filter(k=>k.startsWith(bsY))).map(k=>opt(k.slice(5),ml(k))).join('');$('#bs-month').value=bsM;$('#bs-month').disabled=bsY==='all';
  $('#bs-year-l').textContent=A2('السنة','Year');$('#bs-month-l').textContent=A2('الشهر','Month');
  $('#bs-note').textContent=A2('الأرصدة في نهاية ','Balances at the end of ')+ml(BS.months[m]);
  [['summary','الملخص','Summary'],['accounts','الحسابات','Accounts'],['audit','المراجعة','Audit']].forEach(([k,ar,en])=>{const b=document.querySelector(`[data-bs-tab="${k}"]`);b.textContent=A2(ar,en);b.classList.toggle('on',k===bsTab)});
  if(bsTab==='summary'){const g={};BS.accounts.forEach(a=>{const k=(a.asset?'0':'1')+a.group,x=g[k]=g[k]||{a,v:0,p:0};x.v+=a.bal[m];x.p+=before(a)});
    el.innerHTML=`<div class="grid">${card(A2('إجمالي الأصول','Total assets'),f(BS.assets[m]))}${card(A2('إجمالي الالتزامات','Total liabilities'),f(BS.liab[m]))}${card(A2('الفرق','Difference'),f(BS.assets[m]-BS.liab[m]))}${card(A2('ملاحظات المراجعة','Audit findings'),k0(total))}</div><div class="card">`+
    tbl([A2('النوع','Type'),A2('المجموعة','Group'),A2('الرصيد','Balance'),A2('التغير خلال الفترة','Change in period')],Object.keys(g).sort().map(k=>{const x=g[k];return`<tr>${td(x.a.asset?A2('أصول','Assets'):A2('التزامات','Liabilities'))}${td(htmlEsc(x.a.group))}${td(f(x.v))}${td(f(x.v-x.p))}</tr>`}))+'</div>';}
  else if(bsTab==='accounts'){
    el.innerHTML=`<div class="card"><input type="search" id="bs-q" placeholder="${A2('ابحث بالاسم أو الرقم أو المجموعة','Search name, number or group')}">`+
    tbl([A2('الحساب','Account'),A2('المجموعة','Group'),A2('أول المدة','Opening'),A2('مدين','Debit'),A2('دائن','Credit'),A2('الرصيد','Closing')],BS.accounts.map(a=>`<tr data-q="${htmlEsc((a.label+' '+a.group).toLowerCase())}">${td('<bdi>'+htmlEsc(a.label)+'</bdi>','tl')}${td(htmlEsc(a.group))}${td(f(before(a)))}${td(f(sum(a.dr)))}${td(f(sum(a.cr)))}${td(f(a.bal[m]),a.bal[m]<-1?'neg':'')}</tr>`))+'</div>';
    $('#bs-q').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();el.querySelectorAll('tr[data-q]').forEach(r=>r.style.display=r.dataset.q.includes(q)?'':'none')});}
  else{
    const head=[A2('الحساب','Account'),A2('الشهر','Month'),A2('الرصيد / القيمة','Balance / value'),A2('متوسط 3 شهور','3-month average'),A2('الفرق','Difference'),A2('التغير','Change'),A2('ملاحظة','Note')];
    const sg=v=>v==null?'—':(v>0?'+':'')+Math.round(v).toLocaleString('en-US');
    const title=(t,c)=>`<tr><th colspan="7" class="bs-title ${c||''}">${t}</th></tr>`;
    // Assets / Liabilities → account group → rule
    const shown=BS.shown=[];
    const byLabel=new Map(BS.accounts.map(a=>[a.label,a])),tree={};
    for(const{r,rows}of res)for(const x of rows){
      const a=byLabel.get(x.acct),side=a?(a.asset?'0':'1'):'2',grp=a?a.group:'';
      const g=((tree[side]=tree[side]||{})[grp]=tree[side][grp]||new Map());
      if(!g.has(r))g.set(r,[]);g.get(r).push(x);
    }
    const names=[A2('الأصول','Assets'),A2('الالتزامات','Liabilities'),A2('عام (غير مرتبط بحساب)','General (not tied to an account)')];
    const line=(x,r)=>{const n=shown.push({x,r})-1;return`<tr>${td('<bdi>'+htmlEsc(x.acct)+'</bdi>','tl')}${td(x.fixed?'—':x.from!==x.month?ml(x.from)+' → '+ml(x.month):ml(x.month))}${td(f(x.value))}${td(f(x.avg))}${td(sg(x.diff))}${td(x.pct==null?'—':'<bdi dir="ltr">'+sg(x.pct)+'%</bdi>')}${td(htmlEsc(x.ar?A2(x.ar,x.en):x.note||''),'tl')}</tr><tr class="no-print"><td colspan="7" class="bs-more"><button type="button" data-bs-row="${n}">▸ ${A2('عرض التفاصيل','Show details')}</button></td></tr>`};
    const size=m=>[...m.values()].reduce((n,v)=>n+v.length,0);
    const rows=res.filter(x=>x.error).map(x=>title(`${htmlEsc(A2(x.r.ar,x.r.en))} — ${A2('القاعدة بها خطأ','Rule error')}: ${htmlEsc(x.error)}`));
    for(const side of Object.keys(tree).sort()){
      const groups=tree[side];
      rows.push(title(`${names[side]} (${Object.values(groups).reduce((n,m)=>n+size(m),0)})`,'bs-side'));
      for(const grp of Object.keys(groups).sort()){
        if(grp)rows.push(title(`${htmlEsc(grp)} (${size(groups[grp])})`,'bs-grp'));
        for(const r of AUDIT_RULES.bs){const list=groups[grp].get(r);if(!list)continue;
          list.sort((x,y)=>x.acct.localeCompare(y.acct)||x.month.localeCompare(y.month));
          rows.push(title(`${htmlEsc(A2(r.ar,r.en))} (${list.length})`,'bs-rule'),...list.map(x=>line(x,r)));}
      }
    }
    const clean=res.filter(x=>!x.rows.length&&!x.error).map(x=>A2(x.r.ar,x.r.en));
    el.innerHTML='<div class="card">'+(rows.length?tbl(head,rows):`<div class="sm mut">${A2('لا توجد ملاحظات','No findings')}</div>`)+(clean.length?`<div class="sm mut">${A2('قواعد بدون ملاحظات','Rules with no findings')}: ${htmlEsc(clean.join('، '))}</div>`:'')+'</div>';
  }
}
$('#bs-year').addEventListener('change',e=>{bsY=e.target.value;bsM='all';drawBS()});
$('#bs-month').addEventListener('change',e=>{bsM=e.target.value;drawBS()});
document.querySelectorAll('[data-bs-tab]').forEach(b=>b.addEventListener('click',()=>{bsTab=b.dataset.bsTab;drawBS()}));
new MutationObserver(()=>{if(PAGE==='bs')drawBS()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});

function bsDetail({x,r}){
  const f=v=>v==null?'—':v.toLocaleString('en-US',{maximumFractionDigits:2}),ml=k=>lab(+k.slice(0,4)*12+ +k.slice(5)-1);
  const why=A2(r.why[0],r.why[1]).replace(/\{(\w+)\}/g,(t,k)=>{const v=r.limits[k];return v==null?t:/ratio/i.test(k)?Math.round(v*100)+'%':v.toLocaleString('en-US')});
  const a=BS.accounts.find(a=>a.label===x.acct),end=BS.months.indexOf(x.month),first=BS.months.indexOf(x.from||x.month);
  let h=`<div>${htmlEsc(why)}</div>`;
  if(a&&!x.fixed){
    const start=Math.max(0,end-11,first-Math.max(3,r.limits.months||0));
    h+=`<div class="sm mut">${htmlEsc(a.group)} | ${a.asset?A2('أصول','Assets'):A2('التزامات','Liabilities')} | ${A2('رصيد أول المدة','Opening balance')}: ${f(a.open)}</div>`;
    if(x.avg!=null)h+=`<div class="sm">(${a.bal.slice(end-r.limits.months,end).map(f).join(' + ')}) ÷ ${r.limits.months} = ${f(x.avg)}</div>`;
    h+=`<div class="sc"><table><tr><th>${A2('الشهر','Month')}</th><th>${A2('أول الشهر','Opening')}</th><th>${A2('مدين','Debit')}</th><th>${A2('دائن','Credit')}</th><th>${A2('آخر الشهر','Closing')}</th></tr>${a.bal.slice(start,end+1).map((v,k)=>{const i=start+k;return`<tr class="${i>=first?'bs-hit':''}"><td>${ml(BS.months[i])}</td><td>${f(i?a.bal[i-1]:a.open)}</td><td>${f(a.dr[i])}</td><td>${f(a.cr[i])}</td><td>${f(v)}</td></tr>`}).join('')}</table></div>`;
  }else if(!a&&end>=0&&!x.fixed)h+=`<div class="sm">${A2('الأصول','Assets')}: ${f(BS.assets[end])} | ${A2('الالتزامات','Liabilities')}: ${f(BS.liab[end])} | ${A2('مدين − دائن الشهر','Month debit − credit')}: ${f(BS.net[end])}</div>`;
  return h;
}
$('#bs-body').addEventListener('click',e=>{
  const b=e.target.closest('[data-bs-row]');if(!b)return;
  const row=b.closest('tr'),next=row.nextElementSibling;
  if(next&&next.classList.contains('bs-detail')){next.remove();row.classList.add('no-print');b.textContent='▸ '+A2('عرض التفاصيل','Show details');return}
  const tr_=document.createElement('tr');tr_.className='bs-detail';tr_.innerHTML=`<td colspan="7">${bsDetail(BS.shown[+b.dataset.bsRow])}</td>`;
  row.after(tr_);b.textContent='▾ '+A2('إخفاء التفاصيل','Hide details');
});
