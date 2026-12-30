/* ===== Balance sheet page. Rules live in 05_audit_rules.js ===== */
const BS={ok:false};let bsTab='summary',bsPicked=new Set(),bsY='all',bsM='all';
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
  BS.ok=false;bsY=bsM='all';bsPicked.clear();if(!tx||!ac)return;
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
  const extra=T.map((x,k)=>k).filter(k=>T[k]!=null&&!Object.values(t).includes(k));
  for(const r of rows){const d=ym(r[t.date]),i=months.indexOf(d.key),no=String(r[t.no]),dr=+r[t.dr]||0,cr=+r[t.cr]||0,k=no+'|'+d.key+'|'+d.day,a=by[no];
    net[i]+=dr-cr;
    if(seen.has(k))issue(a?a.label:no,i,dr-cr,'قيد مكرر لنفس اليوم','Duplicate entry for the same day');seen.add(k);
    if(!d.end)issue(a?a.label:no,i,dr-cr,'تاريخ ليس آخر الشهر (يوم '+d.day+')','Not dated month end (day '+d.day+')');
    if(!a){issue(no,i,dr-cr,'حساب غير موجود في الدليل','Account not in the list');continue}
    a.dr[i]+=dr;a.cr[i]+=cr;
    // keep each entry, with any other column the file has (description, voucher…), for the zeroed-accounts tab
    (a.tx=a.tx||[]).push({i,day:d.day,dr,cr,extra:extra.map(x=>r[x]??'')})}
  const accounts=Object.values(by),assets=zero(),liab=zero();
  for(const a of accounts){let b=a.open;a.bal=a.dr.map((dr,i)=>b+=(a.asset?1:-1)*(dr-a.cr[i]));a.bal.forEach((v,i)=>(a.asset?assets:liab)[i]+=v)}
  Object.assign(BS,{ok:true,extraHead:extra.map(k=>String(T[k])),months,accounts,assets,liab,net,issues,m:n-1});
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
  [['summary','الملخص','Summary'],['accounts','الحسابات','Accounts'],['audit','المراجعة','Audit'],['zero','الحسابات المصفّرة','Zeroed accounts']].forEach(([k,ar,en])=>{const b=document.querySelector(`[data-bs-tab="${k}"]`);b.textContent=A2(ar,en);b.classList.toggle('on',k===bsTab)});
  if(bsTab==='summary'){const g={};BS.accounts.forEach(a=>{const k=(a.asset?'0':'1')+a.group,x=g[k]=g[k]||{a,v:0,p:0};x.v+=a.bal[m];x.p+=before(a)});
    el.innerHTML=`<div class="grid">${card(A2('إجمالي الأصول','Total assets'),f(BS.assets[m]))}${card(A2('إجمالي الالتزامات','Total liabilities'),f(BS.liab[m]))}${card(A2('الفرق','Difference'),f(BS.assets[m]-BS.liab[m]))}${card(A2('ملاحظات المراجعة','Audit findings'),k0(total))}</div><div class="card">`+
    tbl([A2('النوع','Type'),A2('المجموعة','Group'),A2('الرصيد','Balance'),A2('التغير خلال الفترة','Change in period')],Object.keys(g).sort().map(k=>{const x=g[k];return`<tr>${td(x.a.asset?A2('أصول','Assets'):A2('التزامات','Liabilities'))}${td(htmlEsc(x.a.group))}${td(f(x.v))}${td(f(x.v-x.p))}</tr>`}))+'</div>';}
  else if(bsTab==='accounts'){
    el.innerHTML=`<div class="card"><input type="search" id="bs-q" placeholder="${A2('ابحث بالاسم أو الرقم أو المجموعة','Search name, number or group')}">`+
    tbl([A2('الحساب','Account'),A2('المجموعة','Group'),A2('أول المدة','Opening'),A2('مدين','Debit'),A2('دائن','Credit'),A2('الرصيد','Closing')],BS.accounts.map(a=>`<tr data-q="${htmlEsc((a.label+' '+a.group).toLowerCase())}">${td('<bdi>'+htmlEsc(a.label)+'</bdi>','tl')}${td(htmlEsc(a.group))}${td(f(before(a)))}${td(f(sum(a.dr)))}${td(f(sum(a.cr)))}${td(f(a.bal[m]),a.bal[m]<-1?'neg':'')}</tr>`))+'</div>';
    $('#bs-q').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();el.querySelectorAll('tr[data-q]').forEach(r=>r.style.display=r.dataset.q.includes(q)?'':'none')});}
  else if(bsTab==='zero')el.innerHTML=bsZeroed();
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
    const line=(x,r)=>{const n=shown.push({x,r})-1,open=!x.fixed&&(byLabel.has(x.acct)||BS.months.includes(x.month));return`<tr${open?` class="bs-row" data-bs-row="${n}" tabindex="0" aria-expanded="false"`:''}>${td(`<input type="checkbox" class="bs-pick" data-key="${htmlEsc(bsKey(x,r))}"${bsPicked.has(bsKey(x,r))?' checked':''} aria-label="${A2('أضف للطباعة','Add to print')}"> `+'<bdi>'+htmlEsc(x.acct)+'</bdi>','tl')}${td(x.fixed?'—':x.from!==x.month?ml(x.from)+' → '+ml(x.month):ml(x.month))}${td(f(x.value))}${td(f(x.avg))}${td(sg(x.diff))}${td(x.pct==null?'—':'<bdi dir="ltr">'+sg(x.pct)+'%</bdi>')}${td(htmlEsc(x.ar?A2(x.ar,x.en):x.note||''),'tl')}</tr>`};
    const size=m=>[...m.values()].reduce((n,v)=>n+v.length,0);
    const rows=res.filter(x=>x.error).map(x=>title(`${htmlEsc(A2(x.r.ar,x.r.en))} — ${A2('القاعدة بها خطأ','Rule error')}: ${htmlEsc(x.error)}`));
    for(const side of Object.keys(tree).sort()){
      const groups=tree[side];
      rows.push(title(`${names[side]} (${Object.values(groups).reduce((n,m)=>n+size(m),0)})`,'bs-side'));
      for(const grp of Object.keys(groups).sort()){
        if(grp)rows.push(title(`${htmlEsc(grp)} (${size(groups[grp])})`,'bs-grp'));
        for(const r of AUDIT_RULES.bs){const list=groups[grp].get(r);if(!list)continue;
          list.sort((x,y)=>x.acct.localeCompare(y.acct)||x.month.localeCompare(y.month));
          rows.push(title(`${htmlEsc(A2(r.ar,r.en))} (${list.length}) <span class="bs-why">— ${htmlEsc(bsWhy(r))}</span>`,'bs-rule'),...list.map(x=>line(x,r)));}
      }
    }
    const clean=res.filter(x=>!x.rows.length&&!x.error).map(x=>A2(x.r.ar,x.r.en));
    el.innerHTML='<div class="card">'+(rows.length?`<div class="bs-pickbar no-print"><button type="button" id="bs-print-sel"></button> <button type="button" id="bs-clear-sel">${A2('إلغاء التحديد','Clear selection')}</button></div>`:'')+(rows.length?tbl(head,rows):`<div class="sm mut">${A2('لا توجد ملاحظات','No findings')}</div>`)+(clean.length?`<div class="sm mut">${A2('قواعد بدون ملاحظات','Rules with no findings')}: ${htmlEsc(clean.join('، '))}</div>`:'')+'</div>';
    bsCount();
  }
}
$('#bs-year').addEventListener('change',e=>{bsY=e.target.value;bsM='all';drawBS()});
$('#bs-month').addEventListener('change',e=>{bsM=e.target.value;drawBS()});
document.querySelectorAll('[data-bs-tab]').forEach(b=>b.addEventListener('click',()=>{bsTab=b.dataset.bsTab;drawBS()}));
new MutationObserver(()=>{if(PAGE==='bs')drawBS()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});

const bsWhy=r=>A2(r.why[0],r.why[1]).replace(/\{(\w+)\}/g,(t,k)=>{const v=r.limits[k];return v==null?t:/ratio/i.test(k)?Math.round(v*100)+'%':v.toLocaleString('en-US')});
function bsDetail({x,r}){
  const f=v=>v==null?'—':v.toLocaleString('en-US',{maximumFractionDigits:2}),ml=k=>lab(+k.slice(0,4)*12+ +k.slice(5)-1);
  const a=BS.accounts.find(a=>a.label===x.acct),end=BS.months.indexOf(x.month),first=BS.months.indexOf(x.from||x.month);
  let h='';
  if(a){
    const start=Math.max(0,end-11,first-Math.max(3,r.limits.months||0));
    h+=`<div class="sc"><table><tr><th>${A2('الشهر','Month')}</th><th>${A2('أول الشهر','Opening')}</th><th>${A2('مدين','Debit')}</th><th>${A2('دائن','Credit')}</th><th>${A2('آخر الشهر','Closing')}</th></tr>${a.bal.slice(start,end+1).map((v,k)=>{const i=start+k;return`<tr class="${i>=first?'bs-hit':''}"><td>${ml(BS.months[i])}</td><td>${f(i?a.bal[i-1]:a.open)}</td><td>${f(a.dr[i])}</td><td>${f(a.cr[i])}</td><td>${f(v)}</td></tr>`}).join('')}</table></div>`;
  }else h=`<div class="sc"><table><tr><th>${A2('الأصول','Assets')}</th><th>${A2('الالتزامات','Liabilities')}</th><th>${A2('مدين − دائن الشهر','Month debit − credit')}</th></tr><tr><td>${f(BS.assets[end])}</td><td>${f(BS.liab[end])}</td><td>${f(BS.net[end])}</td></tr></table></div>`;
  return h;
}
function bsToggle(row){
  const next=row.nextElementSibling,open=!(next&&next.classList.contains('bs-detail'));
  if(open){const d=document.createElement('tr');d.className='bs-detail';d.innerHTML=`<td colspan="7">${bsDetail(BS.shown[+row.dataset.bsRow])}</td>`;row.after(d)}else next.remove();
  row.setAttribute('aria-expanded',String(open));
}
$('#bs-body').addEventListener('click',e=>{if(e.target.closest('#bs-print-sel'))return bsPrintSel();
  if(e.target.closest('#bs-clear-sel')){bsPicked.clear();$('#bs-body').querySelectorAll('.bs-pick').forEach(c=>c.checked=false);return bsCount()}
  if(e.target.closest('.bs-pick'))return;
  const r=e.target.closest('tr[data-bs-row]');if(r)bsToggle(r)});
$('#bs-body').addEventListener('change',e=>{const c=e.target.closest('.bs-pick');if(!c)return;c.checked?bsPicked.add(c.dataset.key):bsPicked.delete(c.dataset.key);bsCount()});
$('#bs-body').addEventListener('keydown',e=>{const r=e.target.closest('tr[data-bs-row]');if(r&&!e.target.closest('.bs-pick')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();bsToggle(r)}});
const bsKey=(x,r)=>[r.en,x.acct,x.from||'',x.month,x.ar||''].join('|');
function bsCount(){
  const b=$('#bs-print-sel');if(!b)return;
  const n=$('#bs-body').querySelectorAll('.bs-pick:checked').length;
  b.textContent=`🖨️ ${A2('طباعة المحدد','Print selected')} (${n})`;b.disabled=!n;
}
// Header, the titles above each ticked finding, the finding and its details if open
function bsPrintSel(){
  const src=$('#bs-body').querySelector('.sc table'),out=document.createElement('table'),titles={};
  out.append(src.rows[0].cloneNode(true));
  const level=t=>t.classList.contains('bs-side')?0:t.classList.contains('bs-grp')?1:2;
  let picked=false;
  for(const row of src.rows){
    const t=row.querySelector('th.bs-title');
    if(t){const l=level(t);titles[l]=row;for(let i=l+1;i<3;i++)delete titles[i];picked=false;continue}
    if(row.classList.contains('bs-detail')){if(picked)out.append(row.cloneNode(true));continue}
    const c=row.querySelector('.bs-pick');picked=!!(c&&c.checked);
    if(picked){for(const l of [0,1,2])if(titles[l]){out.append(titles[l].cloneNode(true));delete titles[l]}out.append(row.cloneNode(true))}
  }
  const wrap=document.createElement('div');wrap.className='sc';wrap.append(out);pxPrint(wrap);
}

// Accounts that had entries during the year and ended it at zero. Uses the whole chosen year (the latest one when all years are shown).
const bsZero=v=>Math.abs(v)<0.01,bsMl=k=>lab(+k.slice(0,4)*12+ +k.slice(5)-1),bsNum=v=>bsZero(v)?'0':v.toLocaleString('en-US',{maximumFractionDigits:2});
function bsZeroYear(){
  const y=bsY==='all'?BS.months[BS.months.length-1].slice(0,4):bsY;
  return{y,idx:BS.months.map((k,i)=>i).filter(i=>BS.months[i].startsWith(y))};
}
const bsOpenAt=(a,i)=>i?a.bal[i-1]:a.open;
// month from which the balance stayed at zero to the end of the year
function bsClosedAt(a,idx){let c=idx[idx.length-1];for(let n=idx.length-1;n>=0&&bsZero(a.bal[idx[n]]);n--)c=idx[n];return c}
function bsZeroed(){
  const{y,idx}=bsZeroYear(),first=idx[0],last=idx[idx.length-1],sum=v=>idx.reduce((t,i)=>t+v[i],0);
  const hit=BS.accounts.filter(a=>idx.some(i=>a.dr[i]||a.cr[i])&&bsZero(a.bal[last]));
  const block=(title,note,list)=>{
    const rows=list.map(a=>{const moved=idx.filter(i=>a.dr[i]||a.cr[i]);
      return `<tr class="clk" data-bz="${htmlEsc(a.no)}" tabindex="0" aria-expanded="false"><td class="tl"><bdi>${htmlEsc(a.no)}</bdi></td><td class="tl"><bdi>${htmlEsc(a.name)}</bdi></td><td>${bsNum(bsOpenAt(a,first))}</td><td>${bsNum(sum(a.dr))}</td><td>${bsNum(sum(a.cr))}</td><td class="tl">${bsMl(BS.months[moved[0]])}</td><td class="tl">${bsMl(BS.months[bsClosedAt(a,idx)])}</td></tr>`}).join('');
    const head=[A2('رقم الحساب','Account no.'),A2('اسم الحساب','Account name'),A2('أول المدة','Opening'),A2('مدين','Debit'),A2('دائن','Credit'),A2('أول حركة','First entry'),A2('صفر من','Zero since')];
    return `<div class="card"><h2>${title} (${list.length})</h2><div class="sm">${note}</div>`+(list.length?`<div class="sc"><table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows}</table></div>`:`<div class="sm mut">${A2('لا توجد حسابات.','No accounts.')}</div>`)+'</div>';
  };
  return `<div class="sm">${A2('السنة','Year')} <b>${y}</b> (${bsMl(BS.months[first])} – ${bsMl(BS.months[last])}). ${A2('اضغط على الحساب لعرض حركته.','Press an account to see its entries.')}</div>`
    +block(A2('لها رصيد أول المدة واتصفرت','Had an opening balance and ended at zero'),A2('رصيد أول السنة ليس صفرًا، ورصيد آخر الفترة صفر.','Opening balance of the year is not zero and the closing balance is zero.'),hit.filter(a=>!bsZero(bsOpenAt(a,first))))
    +block(A2('فتحت واتقفلت خلال السنة','Opened and closed within the year'),A2('رصيد أول السنة صفر، واشتغلت، ورصيد آخر الفترة صفر.','Opening balance is zero, there were entries, and the closing balance is zero.'),hit.filter(a=>bsZero(bsOpenAt(a,first))));
}
function bsZeroDetail(a){
  const{idx}=bsZeroYear(),moved=idx.filter(i=>a.dr[i]||a.cr[i]),closed=bsClosedAt(a,idx),th=h=>`<tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>`;
  const monthly=moved.map(i=>{const tag=[i===moved[0]?A2(bsZero(bsOpenAt(a,i))?'فتح الحساب':'أول حركة',bsZero(bsOpenAt(a,i))?'Opened':'First entry'):'',i===closed?A2('اتقفل','Closed'):''].filter(Boolean).join(' / ');
    return `<tr><td class="tl">${bsMl(BS.months[i])}</td><td>${bsNum(bsOpenAt(a,i))}</td><td>${bsNum(a.dr[i])}</td><td>${bsNum(a.cr[i])}</td><td>${bsNum(a.bal[i])}</td><td class="tl">${tag}</td></tr>`}).join('');
  const entries=(a.tx||[]).filter(x=>idx.includes(x.i)).sort((p,q)=>p.i-q.i||p.day-q.day).map(x=>`<tr><td class="tl">${BS.months[x.i]}-${String(x.day).padStart(2,'0')}</td><td>${bsNum(x.dr)}</td><td>${bsNum(x.cr)}</td>${x.extra.map(v=>`<td class="tl"><bdi>${htmlEsc(String(v))}</bdi></td>`).join('')}</tr>`).join('');
  return `<h4>${A2('الحركة بالشهور','By month')}</h4><div class="sc"><table>${th([A2('الشهر','Month'),A2('رصيد البداية','Start'),A2('مدين','Debit'),A2('دائن','Credit'),A2('الرصيد','Balance'),''])}${monthly}</table></div>`
    +`<h4>${A2('القيود','Entries')}</h4><div class="sc"><table>${th([A2('التاريخ','Date'),A2('مدين','Debit'),A2('دائن','Credit'),...BS.extraHead.map(htmlEsc)])}${entries}</table></div>`;
}
function bsZeroToggle(row){
  const next=row.nextElementSibling,open=!(next&&next.classList.contains('bs-detail'));
  row.setAttribute('aria-expanded',open);
  if(!open)return next.remove();
  const d=document.createElement('tr');d.className='bs-detail';d.innerHTML=`<td colspan="7">${bsZeroDetail(BS.accounts.find(a=>a.no===row.dataset.bz))}</td>`;row.after(d);
}
$('#bs-body').addEventListener('click',e=>{const r=e.target.closest('tr[data-bz]');if(r)bsZeroToggle(r)});
$('#bs-body').addEventListener('keydown',e=>{const r=e.target.closest('tr[data-bz]');if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();bsZeroToggle(r)}});
