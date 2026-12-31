// accounts that have an amount this month but had nothing the month before (no percentage can be worked out for them)
function drawNewAccounts(P){
  const rows=[];
  for(const a of Object.values(ACC)){if(a.g==='Alloc'||a.g==='Unmapped')continue;
    for(const i of P.cur){const v=a.s[i]||0;if(M[i-1]&&v&&!(a.s[i-1]||0))rows.push({a,i,v})}}
  rows.sort((x,y)=>y.i-x.i||Math.abs(y.v)-Math.abs(x.v));
  $('#nz-card').hidden=!rows.length;if(!rows.length)return;
  const sum=rows.reduce((t,r)=>t+r.v,0);
  $('#nz-sum').innerHTML=`${tr('عدد الحسابات')}: <b>${new Set(rows.map(r=>r.a)).size}</b> | ${tr('إجمالي المبلغ')}: <b>${k0(sum)}</b>`;
  $('#nz-t').innerHTML=`<tr>${pickHead()}<th class="tl">رقم الحساب</th><th class="tl">اسم الحساب</th><th class="tl">القسم</th><th class="tl">الشهر</th><th>المبلغ</th></tr>`
    +rows.map(r=>{const k=['nz',r.a.dept,r.a.name,r.i].join('|');return `<tr${pickRow(k)} data-v="${r.v}">${pickCell(k)}<td class="tl"><bdi>${htmlEsc(accCodes()[r.a.dept+'|'+r.a.name]||'—')}</bdi></td><td class="tl"><bdi>${htmlEsc(r.a.name)}</bdi></td><td class="tl"><bdi>${htmlEsc(r.a.dept)}</bdi></td><td class="tl">${lab(r.i)}</td><td>${k0(r.v)}</td></tr>`}).join('')
    +`<tr class="b"><td class="an-pick-c no-print"></td><td class="tl">الإجمالي</td><td></td><td></td><td></td><td id="nz-total">${k0(sum)}</td></tr>`;
  pickSync();
}

// follow one account: search by name or code, choose the months, see the chart and the figures
let avKey=null,avChart=null;
const avCode=k=>/^\d+$/.test(k)?k:'';
const avNorm=s=>String(s).toLowerCase().replace(/[أإآ]/g,'ا').replace(/\s+/g,' ').trim();
function avFill(){
  if(!IDX||!IDX.length)return;
  const sig=IDX[0]+'-'+LAST+LANG,f=$('#av-from'),t=$('#av-to');
  if(f.dataset.sig!==sig){
    const o=IDX.map(i=>`<option value="${i}">${lab(i)}</option>`).join('');f.innerHTML=o;t.innerHTML=o;f.dataset.sig=sig;
    f.value=IDX[Math.max(0,IDX.length-12)];t.value=LAST;
  }
}
function avSearch(){
  const q=avNorm($('#av-q').value),box=$('#av-list');
  if(!q||!ACC){box.innerHTML='';return}
  const hit=Object.entries(ACC).filter(([k,a])=>avNorm(`${avCode(k)} ${a.name} ${a.dept}`).includes(q));
  box.innerHTML=hit.slice(0,12).map(([k,a])=>`<button type="button" class="fb-slicer" data-av="${htmlEsc(k)}"><bdi>${avCode(k)?k+' · ':''}${htmlEsc(a.name)} · ${htmlEsc(a.dept)}</bdi></button>`).join('')
    ||`<span class="sm mut">${tr('لا توجد نتائج')}</span>`;
  if(hit.length>12)box.innerHTML+=`<span class="sm mut">${tr('اكتب أكثر لتضييق النتائج')}</span>`;
}
function drawAccountView(){
  avFill();
  if(avChart){avChart.destroy();avChart=null}
  const a=avKey&&ACC&&ACC[avKey];$('#av-out').hidden=!a;if(!a)return;
  const from=Math.min(+$('#av-from').value,+$('#av-to').value),to=Math.max(+$('#av-from').value,+$('#av-to').value);
  const ix=IDX.filter(i=>i>=from&&i<=to),b=BACC[avKey],v=i=>a.s[i]||0,bv=i=>HASB&&BM[i]&&b?b.s[i]||0:null;
  const groups=gran==='m'?ix.map(i=>({ix:[i],label:lab(i)}))
    :[...new Set(ix.map(i=>Math.floor(i/3)))].map(q=>({ix:ix.filter(i=>Math.floor(i/3)===q),label:`${tr('الربع')} ${q%4+1} ${Math.floor(q/4)}`}));
  const act=groups.map(g=>g.ix.reduce((s,i)=>s+v(i),0)),bud=groups.map(g=>g.ix.every(i=>bv(i)!=null)?g.ix.reduce((s,i)=>s+bv(i),0):null);
  const total=act.reduce((s,x)=>s+x,0),posted=ix.filter(i=>v(i)).length;
  $('#av-name').innerHTML=`<bdi>${avCode(avKey)?avKey+' · ':''}${htmlEsc(a.name)}</bdi> <span class="mut">· <bdi>${htmlEsc(a.dept)}</bdi></span>`;
  $('#av-sum').innerHTML=`${tr('إجمالي المبلغ')}: <b>${k0(total)}</b> | ${tr('متوسط الشهر')}: <b>${k0(ix.length?total/ix.length:0)}</b> | ${tr('شهور بحركة')}: <b>${posted} / ${ix.length}</b>`;
  const k=qColors(),rtl=document.documentElement.dir==='rtl';
  const sets=[{type:'bar',label:tr('الفعلي'),data:act,backgroundColor:k.cur,order:2}];
  if(bud.some(x=>x!=null))sets.push({type:'line',label:tr('الميزانية'),data:bud,borderColor:k.bud,backgroundColor:k.bud,order:1});
  if(typeof Chart!=='undefined')avChart=new Chart($('#av-c'),{data:{labels:groups.map(g=>g.label),datasets:sets},plugins:[qLabels],
    options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:14}},
      scales:{x:{reverse:rtl,grid:{display:false},ticks:{color:k.mut}},y:{beginAtZero:true,position:rtl?'right':'left',grid:{color:k.bd},ticks:{color:k.mut,callback:qShort}}},
      plugins:{qLabels:{},legend:{rtl,labels:{color:k.mut}},tooltip:{rtl,callbacks:{label:c=>`${c.dataset.label}: ${k0(c.raw)}`}}}}});
  $('#av-t').innerHTML=`<tr><th class="tl">الفترة</th><th>الفعلي</th><th>الفرق</th><th>التغير</th><th>الميزانية</th></tr>`
    +groups.map((g,n)=>{const p=n?act[n-1]:null,d=p==null?null:act[n]-p,pc=p?dl(act[n],p):null;
      return `<tr><td class="tl">${g.label}</td><td>${k0(act[n])}</td><td>${d==null?'—':(d>0?'+':'')+k0(d)}</td><td>${pc==null?'—':(pc>0?'+':'')+pc.toFixed(1)+'%'}</td><td>${bud[n]==null?'—':k0(bud[n])}</td></tr>`}).join('')
    +`<tr class="b"><td class="tl">الإجمالي</td><td>${k0(total)}</td><td></td><td></td><td>${bud.every(x=>x!=null)?k0(bud.reduce((s,x)=>s+x,0)):'—'}</td></tr>`;
}
$('#av-q').addEventListener('input',avSearch);
$('#av-list').addEventListener('click',e=>{const b=e.target.closest('[data-av]');if(!b)return;avKey=b.dataset.av;$('#av-q').value='';$('#av-list').innerHTML='';drawAccountView()});
['#av-from','#av-to'].forEach(id=>$(id).addEventListener('change',drawAccountView));
Object.assign(EN,{"حسابات لم يكن عليها حركة الشهر السابق":"Accounts with nothing posted the month before","عدد الحسابات":"Accounts","إجمالي المبلغ":"Total amount","متابعة حساب":"Follow an account","اكتب اسم الحساب أو الكود":"Type the account name or code","من شهر":"From","إلى شهر":"To","لا توجد نتائج":"No results","اكتب أكثر لتضييق النتائج":"Type more to narrow the results","متوسط الشهر":"Monthly average","شهور بحركة":"Months with entries"});

// every note has a "print" box; unticked notes are left out of Print / PDF. The choice lasts until the page is closed.
const pickOff=new Set();
const pickHead=()=>`<th class="an-pick-c no-print"><label>${tr('طباعة')}<br><input type="checkbox" class="an-pick" data-pick-all checked></label></th>`;
const pickCell=k=>`<td class="an-pick-c no-print"><input type="checkbox" class="an-pick" data-pick="${htmlEsc(k)}" aria-label="${tr('طباعة')}"${pickOff.has(k)?'':' checked'}></td>`;
const pickRow=k=>pickOff.has(k)?' class="px-skip"':'';
function pickSync(){
  document.querySelectorAll('#pg-review table').forEach(t=>{
    const all=t.querySelector('[data-pick-all]');if(!all)return;
    const boxes=[...t.querySelectorAll('[data-pick]')],on=boxes.filter(b=>b.checked).length;
    all.checked=on===boxes.length;all.indeterminate=on>0&&on<boxes.length;
    // a department heading is left out when none of its notes is printed
    t.querySelectorAll('tr.grp').forEach(g=>{let any=false;for(let n=g.nextElementSibling;n&&!n.matches(g.classList.contains('tg')?'.tg':'.grp');n=n.nextElementSibling)if(!n.classList.contains('grp')&&!n.classList.contains('px-skip'))any=true;g.classList.toggle('px-skip',!any)});
  });
  const nz=$('#nz-total');if(nz)nz.textContent=k0([...document.querySelectorAll('#nz-t tr[data-v]:not(.px-skip)')].reduce((s,r)=>s+ +r.dataset.v,0));
}
$('#pg-review').addEventListener('change',e=>{
  const b=e.target.closest('.an-pick');if(!b)return;
  const list=b.hasAttribute('data-pick-all')?[...b.closest('table').querySelectorAll('[data-pick]')]:[b];
  for(const x of list){x.checked=b.checked;b.checked?pickOff.delete(x.dataset.pick):pickOff.add(x.dataset.pick);x.closest('tr').classList.toggle('px-skip',!b.checked)}
  pickSync();
});
Object.assign(EN,{"طباعة":"Print"});

// accounts used for the first time, or used again after 12 months with no entries
function drawFreshAccounts(P){
  // a month can only be judged when the 12 months before it are all loaded
  const can=P.cur.filter(i=>[...Array(12)].every((_,n)=>M[i-n-1])).sort((a,b)=>a-b),rows=[];
  for(const a of Object.values(ACC)){if(a.g==='Alloc')continue;
    for(const i of can){
      if(!a.s[i]||[...Array(12)].some((_,n)=>a.s[i-n-1]))continue;
      const before=IDX.filter(j=>j<i&&a.s[j]);
      rows.push({a,i,v:a.s[i],last:before.length?before[before.length-1]:null,total:P.cur.reduce((t,j)=>t+(a.s[j]||0),0)});break;
    }}
  $('#fr-card').hidden=!P.cur.length;
  const skipped=P.cur.length-can.length,codes=accCodes();
  $('#fr-sum').innerHTML=(can.length?`${tr('عدد الحسابات')}: <b>${rows.length}</b>`:'')
    +(skipped?` <span class="warn">${tr('شهور لا يمكن فحصها لأن الاثني عشر شهرًا السابقة غير متاحة')}: ${skipped}</span>`:'');
  if(!rows.length){$('#fr-t').innerHTML=can.length?`<tr><td class="mut">${tr('لا توجد حسابات.')}</td></tr>`:'';return}
  rows.sort((x,y)=>y.i-x.i||Math.abs(y.v)-Math.abs(x.v));
  $('#fr-t').innerHTML=`<tr>${pickHead()}<th class="tl">رقم الحساب</th><th class="tl">اسم الحساب</th><th class="tl">القسم</th><th class="tl">الحالة</th><th class="tl">آخر استخدام سابق</th><th class="tl">أول شهر استخدام</th><th>مبلغ أول شهر</th><th>إجمالي الفترة</th></tr>`
    +rows.map(r=>{const k=['fr',r.a.dept,r.a.name,r.i].join('|');return `<tr${pickRow(k)}>${pickCell(k)}<td class="tl"><bdi>${htmlEsc(codes[r.a.dept+'|'+r.a.name]||'—')}</bdi></td><td class="tl"><bdi>${htmlEsc(r.a.name)}</bdi></td><td class="tl"><bdi>${htmlEsc(r.a.dept)}</bdi></td><td class="tl">${tr(r.last==null?'حساب جديد':'عاد بعد 12 شهرًا أو أكثر')}</td><td class="tl">${r.last==null?'—':lab(r.last)}</td><td class="tl">${lab(r.i)}</td><td>${k0(r.v)}</td><td>${k0(r.total)}</td></tr>`}).join('');
  pickSync();
}
Object.assign(EN,{"حسابات جديدة أو عادت للاستخدام":"New or reactivated accounts","حسابات استُخدمت لأول مرة، أو بعد 12 شهرًا بدون حركة.":"Accounts used for the first time, or after 12 months with no entries.","شهور لا يمكن فحصها لأن الاثني عشر شهرًا السابقة غير متاحة":"Months that cannot be checked because the 12 months before them are not loaded","لا توجد حسابات.":"No accounts.","الحالة":"Status","حساب جديد":"New account","عاد بعد 12 شهرًا أو أكثر":"Back after 12 months or more","آخر استخدام سابق":"Last used before","أول شهر استخدام":"First month used","مبلغ أول شهر":"First month amount","إجمالي الفترة":"Period total"});
