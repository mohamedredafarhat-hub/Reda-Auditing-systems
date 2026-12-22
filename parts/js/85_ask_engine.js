/* ================= Ask / search box ================= */
const A2=(a,e)=>LANG==='en'?e:a;
const nA=s=>String(s).toLowerCase().replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^a-z0-9\u0600-\u06FF&]+/g,' ').trim();
const MON={jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12,'يناير':1,'فبراير':2,'مارس':3,'ابريل':4,'مايو':5,'يونيو':6,'يوليو':7,'اغسطس':8,'سبتمبر':9,'اكتوبر':10,'نوفمبر':11,'ديسمبر':12};
const bgm=s=>{const o=[];for(let i=0;i<s.length-1;i++)o.push(s.slice(i,i+2));return o};
const dice=(a,b)=>{if(a===b)return 1;if(a.length<3||b.length<3)return 0;const x=bgm(a),y=bgm(b),m={};let n=0;y.forEach(t=>m[t]=(m[t]||0)+1);x.forEach(t=>{if(m[t]>0){n++;m[t]--}});return 2*n/(x.length+y.length)};
const STOPW=new Set(['and','the','for','all','dept']);
let ENT=null,ENTS=null,PL=[],LASTQ='',SAMPLE=null,DICT=null,CTL=null;
function ents(){
  if(ENT&&ENTS===ACC)return ENT;const m={};
  for(const S of [ACC,BACC])for(const no in S){const a=S[no],k=a.dept+'|'+a.name;
    const e=m[k]=m[k]||{dept:a.dept,name:a.name,g:a.g,nos:new Set(),toks:nA(a.name).split(/[ &]+/).filter(t=>t.length>=3&&!STOPW.has(t))};e.nos.add(no)}
  ENTS=ACC;return ENT=Object.values(m)}
const sumEnt=(e,ix,b)=>{const S=b?BACC:ACC;let t=0;e.nos.forEach(no=>{const a=S[no];if(a)ix.forEach(i=>t+=a.s[i]||0)});return t};
const sumDept=(d,kind,ix,b)=>{const S=b?BACC:ACC;let t=0;for(const no in S){const a=S[no];if(a.dept!==d)continue;const rv=a.g==='Revenue',ox=OPX.includes(a.g);if((kind==='rev'&&rv)||(kind==='opx'&&ox))ix.forEach(i=>t+=a.s[i]||0)}return t};
const sumDGp=(d,gs,ix,b)=>{const S=b?BACC:ACC;let t=0;for(const no in S){const a=S[no];if(a.dept===d&&gs.includes(a.g))ix.forEach(i=>t+=a.s[i]||0)}return t};
const HM={
  rev:[ 'إيراد الفندق','Hotel revenue',(ix,b)=>kp(ix,b?BM:M).rev,0,0],
  opx:[ 'المصروفات التشغيلية','Operating expenses',(ix,b)=>kp(ix,b?BM:M).exp,1,0],
  gp:[ 'الربح الإجمالي','Gross profit',(ix,b)=>kp(ix,b?BM:M).pr,0,0],
  nonop:[ 'المصروفات غير التشغيلية','Non-operating expenses',(ix,b)=>kp(ix,b?BM:M).no,1,0],
  np:[ 'الربح الصافي','Net profit',(ix,b)=>kp(ix,b?BM:M).net,0,0],
  payroll:[ 'الرواتب','Payroll',(ix,b)=>sm(ix,'Payroll',b?BM:M),1,0],
  cost:[ 'التكلفة المباشرة (أغذية ومشروبات)','Direct cost (food and beverage)',(ix,b)=>sm(ix,'Cost',b?BM:M),1,0],
  gm:[ 'هامش الربح الإجمالي','Gross profit margin',(ix,b)=>kp(ix,b?BM:M).mg,0,1],
  nm:[ 'هامش الربح الصافي','Net profit margin',(ix,b)=>kp(ix,b?BM:M).ng,0,1]};
const DEPT_AL=[[/\brooms?\b|غرف/,/^rooms$/],[/\bf ?& ?b\b|\bfnb\b|food and beverage|اغذيه|مطاعم/,/^f ?& ?b$/],[/\ba ?& ?g\b|administrative|ادار/,/^a ?& ?g$/],[/marketing|مبيعات|تسويق/,/sales/],[/\bp ?o ?m ?i ?c\b|pomic|engineering|maintenance|هندس|صيان/,/p o m i c|pomic/],[/\benergy\b|طاق/,/^energy/],[/\bhr\b|human resources|موارد بشري/,/^hr$/],[/\blaundry\b(?! ?&? ?dry)|غسيل/,/^laundry$/],[/\btelephone\b|هاتف/,/^telephone$/],[/cafeteria|كافتيريا/,/^cafeteria$/],[/other income|ايرادات اخري/,/^other income$/]];
function detectDepts(text){const all=[...new Set(ents().map(e=>e.dept))],out=new Set();
  all.forEach(d=>{const n=nA(d);if(n.length>=3&&new RegExp('(^| )'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'( |$)').test(text))out.add(d)});
  DEPT_AL.forEach(([q,d])=>{if(q.test(text))all.forEach(x=>{if(d.test(nA(x)))out.add(x)})});return [...out]}
function parsePer(text,words){
  const yrs=(text.match(/\b20\d\d\b/g)||[]).map(Number),selY=+$('#y').value,last=IDX[IDX.length-1];
  const y=yrs.length?yrs[yrs.length-1]:selY,ms=[];words.forEach(w=>{if(MON[w])ms.push(MON[w])});let ix=null,label='';
  if(/\bytd\b|year to date|بدايه السنه/.test(text)){const yy=yrs.length?y:Math.floor(last/12);ix=IDX.filter(i=>Math.floor(i/12)===yy);label=yy+' YTD'}
  else if(/last month|latest month|الشهر الماضي|اخر شهر/.test(text)){ix=[last];label=lab(last)}
  else if(/\bq[1-4]\b/.test(text)){const q=+text.match(/\bq([1-4])\b/)[1];ix=[0,1,2].map(j=>y*12+(q-1)*3+j).filter(i=>M[i]);label='Q'+q+' '+y}
  else if(ms.length>=2){const a=Math.min(...ms),b=Math.max(...ms);ix=[];for(let m=a;m<=b;m++)ix.push(y*12+m-1);ix=ix.filter(i=>M[i]);label=lab(y*12+a-1)+' – '+lab(y*12+b-1)}
  else if(ms.length===1){ix=[y*12+ms[0]-1].filter(i=>M[i]);label=lab(y*12+ms[0]-1)}
  else if(yrs.length){ix=IDX.filter(i=>Math.floor(i/12)===y);label=String(y)}
  return ix?{ix,label}:null}
function mk(label,fn,ix,o){o=o||{};const ixB=HASB?ix.filter(i=>BM[i]):[],ixL=ix.filter(i=>M[i-12]);
  return {label,html:o.html,inv:!!o.inv,pct:!!o.pct,a:fn(ix,0),b:ixB.length?fn(ixB,1):null,aB:ixB.length?fn(ixB,0):null,l:ixL.length?fn(ixL.map(i=>i-12),0):null,aL:ixL.length?fn(ixL,0):null,part:ixB.length&&ixB.length<ix.length}}
function tbl(rows){
  if(!rows.length)return '';const hb=HASB&&rows.some(r=>r.b!=null);
  const f=(r,v)=>v==null?'—':(r.pct?v.toFixed(2)+'%':k0(v));
  const vr=(r,a,b)=>{if(a==null||b==null)return '<td>—</td><td>—</td>';const d=a-b,p=r.pct?null:dl(a,b),c=(d>=0)!==r.inv?'pos':'neg';return `<td class="${c}">${d>0?'+':''}${r.pct?d.toFixed(2)+' pts':k0(d)}</td><td class="${c}">${p==null?'—':(p>0?'+':'')+p.toFixed(1)+'%'}</td>`};
  let h='<div class="sc"><table><tr><th class="tl">'+A2('البند','Item')+'</th><th>'+A2('الفعلي','Actual')+'</th>'+(hb?'<th>'+A2('الميزانية','Budget')+'</th><th>'+A2('الفرق','Var.')+'</th><th>%</th>':'')+'<th>'+A2('العام الماضي','Last year')+'</th><th>'+A2('الفرق','Var.')+'</th><th>%</th></tr>';
  rows.forEach(r=>{const B=hb?vr(r,r.aB,r.b):'',L=vr(r,r.aL,r.l);
    h+=`<tr><td class="tl">${r.html||htmlEsc(r.label)}</td><td>${f(r,r.a)}</td>`+(hb?`<td>${f(r,r.b)}</td>${B}`:'')+`<td>${f(r,r.l)}</td>${L}</tr>`;
    PL.push(r.label+': '+A2('الفعلي','actual')+' '+f(r,r.a)+(r.b!=null?', '+A2('الميزانية','budget')+' '+f(r,r.b):'')+(r.l!=null?', '+A2('العام الماضي','last year')+' '+f(r,r.l):''))});
  h+='</table></div>';if(rows.some(r=>r.part))h+='<div class="sm">'+A2('الميزانية متاحة لبعض أشهر الفترة فقط، والفرق محسوب على نفس الأشهر.','The budget covers only some months of the period; variances use the same months.')+'</div>';return h}
function rankTbl(items,refLabel){
  let h='<div class="sc"><table><tr><th class="tl">'+A2('القسم','Department')+'</th><th class="tl">'+A2('الحساب','Account')+'</th><th>'+A2('الفعلي','Actual')+'</th><th>'+refLabel+'</th><th>'+A2('الفرق','Var.')+'</th><th>%</th></tr>';
  items.forEach(o=>{const c=(o.d>=0)!==o.inv?'pos':'neg',p=dl(o.a,o.r);
    h+=`<tr><td class="tl"><bdi>${htmlEsc(o.e.dept)}</bdi></td><td class="tl"><bdi>${htmlEsc(o.e.name)}</bdi></td><td>${k0(o.a)}</td><td>${o.r==null?'—':k0(o.r)}</td><td class="${c}">${o.r==null?'—':(o.d>0?'+':'')+k0(o.d)}</td><td class="${c}">${p==null?'—':(p>0?'+':'')+p.toFixed(1)+'%'}</td></tr>`;
    PL.push(o.e.dept+' / '+o.e.name+': '+k0(o.a)+(o.r==null?'':' vs '+k0(o.r)))});
  return h+'</table></div>'}
function answer(q){
  PL=[];const text=nA(q),words=text.split(/[ &]+/).filter(Boolean),P0=periods();
  const per=parsePer(text,words);
  if(per&&!per.ix.length)return {html:`<div class="ask-und">${A2('لا توجد بيانات للفترة','No data for the period')}: <b>${htmlEsc(per.label)}</b></div>`,plain:''};
  const ix=per?per.ix:P0.cur.filter(i=>M[i]),label=per?per.label:(ix.length>1?lab(ix[0])+' – '+lab(ix[ix.length-1]):lab(ix[0]));
  const wantB=/budget|ميزاني/.test(text),wantL=/last year|previous year|prior year|\byoy\b|العام الماضي|السنه الماضيه|السنه السابقه|العام السابق/.test(text);
  const topN=/\btop\b|biggest|largest|highest|most|اعلي|اكبر|ابرز|اكثر/.test(text),up=/increase|rise|rose|overrun|over budget|above|exceed|زياد|ارتفاع|تجاوز|زاد/.test(text),down=/decrease|drop|fell|below|under|shortfall|lowest|انخفاض|نقص|اقل|هبوط/.test(text);
  const stopped=/stopp|not posting|inactive|توقف/.test(text),monthly=/monthly|by month|each month|per month|trend|month by month|شهري|كل شهر|اتجاه/.test(text),listing=/breakdown|details|list|accounts|items|بنود|تفاصيل|حسابات/.test(text),summary=/summary|overview|how are we|performance|ملخص|نظره عامه|الاداء/.test(text);
  const revScope=/revenue|income|outlet|sales|ايراد|منافذ/.test(text),nN=(text.match(/(?:top|اعلي|اكبر)\s*(\d+)/)||[])[1],N=Math.min(+nN||10,30);
  const depts=detectDepts(text);let accs=ents().filter(e=>e.toks.length&&e.toks.every(t=>words.some(w=>w===t||dice(w,t)>=0.8)));
  if(depts.length)accs=accs.filter(e=>depts.includes(e.dept));
  if(accs.length){const mx=Math.max(...accs.map(e=>e.toks.join('').length));accs=accs.filter(e=>e.toks.join('').length>=mx*0.6)}
  const und=[per?label:label+' ('+A2('الفترة المحددة في الصفحة','page selection')+')'];const undD=[];let body='',kind='';
  const ixL=ix.filter(i=>M[i-12]),ixB=HASB?ix.filter(i=>BM[i]):[];
  if(stopped){kind=A2('منافذ إيراد توقف ترحيلها','Revenue outlets that stopped posting');
    const rows=Object.values(ACC).filter(a=>a.g==='Revenue'&&(!depts.length||depts.includes(a.dept))).map(a=>({a,nz:IDX.filter(i=>(a.s[i]||0)!==0)})).filter(o=>o.nz.length>=6&&o.nz[o.nz.length-1]<=LAST-2);
    body=rows.length?'<div class="sc"><table><tr><th class="tl">'+A2('القسم','Department')+'</th><th class="tl">'+A2('الحساب','Account')+'</th><th class="tl">'+A2('آخر ترحيل','Last posting')+'</th></tr>'+rows.map(o=>{PL.push(o.a.dept+' / '+o.a.name+': '+lab(o.nz[o.nz.length-1]));return `<tr><td class="tl"><bdi>${htmlEsc(o.a.dept)}</bdi></td><td class="tl"><bdi>${htmlEsc(o.a.name)}</bdi></td><td class="tl">${lab(o.nz[o.nz.length-1])}</td></tr>`}).join('')+'</table></div>':'<div class="sm">'+A2('لا توجد منافذ متوقفة.','No stopped outlets.')+'</div>'}
  else if(!accs.length&&/by outlet|per outlet|outlets|منافذ|حسب المنفذ|by department|per department|حسب القسم|بالقسم|الاقسام/.test(text)&&!topN){
    if(/by department|per department|حسب القسم|بالقسم|الاقسام/.test(text)){const gs=/payroll|الرواتب|رواتب/.test(text)?['Payroll']:(/food cost|direct cost|التكلفه المباشره/.test(text)?['Cost']:null),rv=!gs&&(revScope||!/expens|مصروف/.test(text));
      kind=A2('حسب القسم','By department')+' — '+(gs?(gs[0]==='Payroll'?A2('الرواتب','Payroll'):A2('التكلفة المباشرة','Direct cost')):(rv?A2('الإيراد','Revenue'):A2('المصروفات','Expenses')));
      body=tbl([...new Set(ents().map(e=>e.dept))].map(d=>mk(d,gs?(x,b)=>sumDGp(d,gs,x,b):(x,b)=>sumDept(d,rv?'rev':'opx',x,b),ix,{inv:!rv})).filter(r=>r.a!==0||r.b))}
    else{kind=A2('حسب المنفذ','By outlet');if(depts.length)undD.push(depts.join(', '));
      body=tbl(ents().filter(e=>e.g==='Revenue'&&(!depts.length||depts.includes(e.dept))).map(e=>({e,a:sumEnt(e,ix,0)})).filter(o=>o.a!==0).sort((x,y)=>Math.abs(y.a)-Math.abs(x.a)).slice(0,25).map(o=>mk(o.e.dept+' / '+o.e.name,(x,b)=>sumEnt(o.e,x,b),ix,{html:'<bdi>'+htmlEsc(o.e.dept)+' / '+htmlEsc(o.e.name)+'</bdi>'})))}}
  else if(!accs.length&&(topN||listing)&&(topN||depts.length)){
    const pool=ents().filter(e=>(!depts.length||depts.includes(e.dept))&&(revScope?e.g==='Revenue':OPX.includes(e.g)));
    const varMode=up||down||(topN&&(wantB||wantL));
    if(depts.length)undD.push(depts.join(', '));und.push(revScope?A2('إيرادات','revenue'):A2('مصروفات','expenses'));
    if(varMode){const basis=wantL?'l':(wantB&&HASB?'b':(wantB?'l':'l')),bx=basis==='b'?ixB:ixL;
      if(!bx.length){body='<div class="sm">'+A2('لا توجد بيانات للمقارنة في هذه الفترة.','No comparison data for this period.')+'</div>'}
      else{const items=pool.map(e=>{const a=basis==='b'?sumEnt(e,bx,0):sumEnt(e,bx,0),r=basis==='b'?sumEnt(e,bx,1):sumEnt(e,bx.map(i=>i-12),0);return {e,a,r,d:a-r,inv:!revScope}}).filter(o=>o.d!==0);
        const dir=down&&!up?-1:1;items.sort((x,y)=>dir*(y.d-x.d));
        und.push(basis==='b'?A2('مقابل الميزانية','vs budget'):A2('مقابل العام الماضي','vs last year'));kind=(dir>0?A2('أكبر زيادة','Largest increases'):A2('أكبر انخفاض','Largest decreases'))+' ('+N+')';
        body=rankTbl(items.slice(0,N),basis==='b'?A2('الميزانية','Budget'):A2('العام الماضي','Last year'))}}
    else{const items=pool.map(e=>({e,a:sumEnt(e,ix,0),r:null,d:0,inv:!revScope})).filter(o=>o.a!==0).sort((x,y)=>Math.abs(y.a)-Math.abs(x.a)).slice(0,topN?N:30);
      kind=(topN?A2('الأعلى','Top')+' '+N:A2('تفاصيل الحسابات','Account breakdown'));
      body='<div class="sc"><table><tr><th class="tl">'+A2('القسم','Department')+'</th><th class="tl">'+A2('الحساب','Account')+'</th><th>'+A2('الفعلي','Actual')+'</th></tr>'+items.map(o=>{PL.push(o.e.dept+' / '+o.e.name+': '+k0(o.a));return `<tr><td class="tl"><bdi>${htmlEsc(o.e.dept)}</bdi></td><td class="tl"><bdi>${htmlEsc(o.e.name)}</bdi></td><td>${k0(o.a)}</td></tr>`}).join('')+'</table></div>'}}
  else if(accs.length){undD.push(...accs.slice(0,3).map(e=>e.dept+' / '+e.name));kind=A2('حساب','Account');
    const fn=e=>(x,b)=>sumEnt(e,x,b);
    if(monthly&&accs.length<=3){body=accs.map(e=>'<div class="t"><bdi>'+htmlEsc(e.dept+' / '+e.name)+'</bdi></div>'+tbl(ix.map(i=>mk(lab(i),fn(e),[i],{inv:e.g!=='Revenue'})).concat(ix.length>1?[mk(A2('الإجمالي','Total'),fn(e),ix,{inv:e.g!=='Revenue'})]:[]))).join('')}
    else body=tbl(accs.slice(0,15).map(e=>mk('',fn(e),ix,{inv:e.g!=='Revenue',html:'<bdi>'+htmlEsc(e.dept)+' / '+htmlEsc(e.name)+'</bdi>'})).map((r,k)=>(r.label=accs[k].dept+' / '+accs[k].name,r)))}
  else if(depts.length&&!/profit|margin|ربح|هامش/.test(text)){undD.push(depts.join(', '));kind=A2('قسم','Department');
    const grp=/payroll|الرواتب|رواتب/.test(text)?['Payroll']:(/food cost|direct cost|التكلفه المباشره/.test(text)?['Cost']:null),sumDG=(d,x,b)=>{const S=b?BACC:ACC;let t=0;for(const no in S){const a=S[no];if(a.dept===d&&grp.includes(a.g))x.forEach(i=>t+=a.s[i]||0)}return t};
    const mdl=d=>[mk(A2('الإيراد','Revenue'),(x,b)=>sumDept(d,'rev',x,b),ix),mk(A2('المصروفات','Expenses'),(x,b)=>sumDept(d,'opx',x,b),ix,{inv:1}),mk(A2('ربح القسم','Department profit'),(x,b)=>sumDept(d,'rev',x,b)-sumDept(d,'opx',x,b),ix)];
    if(grp){const gl=grp[0]==='Payroll'?A2('الرواتب','Payroll'):A2('التكلفة المباشرة','Direct cost');body=depts.map(d=>'<div class="t"><bdi>'+htmlEsc(d)+'</bdi> — '+gl+'</div>'+tbl(monthly?ix.map(i=>mk(lab(i),(x,b)=>sumDG(d,x,b),[i],{inv:1})):[mk(d+' — '+gl,(x,b)=>sumDG(d,x,b),ix,{inv:1})])).join('')}
    else if(monthly){const d=depts[0],fn=revScope||!/expens|مصروف/.test(text)?(x,b)=>sumDept(d,'rev',x,b):(x,b)=>sumDept(d,'opx',x,b);body='<div class="t"><bdi>'+htmlEsc(d)+'</bdi></div>'+tbl(ix.map(i=>mk(lab(i),fn,[i],{inv:!(revScope||!/expens|مصروف/.test(text))})))}
    else body=depts.map(d=>'<div class="t"><bdi>'+htmlEsc(d)+'</bdi></div>'+tbl(mdl(d))).join('')}
  else{
    const has=(re)=>re.test(text);let ks=[];
    if(has(/net margin|هامش الربح الصافي/))ks.push('nm');else if(has(/gross margin|margin|هامش/))ks.push('gm');
    if(has(/gross profit|\bgop\b|الربح الاجمالي|ربح اجمالي/))ks.push('gp');
    if(has(/net profit|ngop|net income|الربح الصافي|صافي الربح/))ks.push('np');
    if(has(/non ?operating|غير تشغيليه/))ks.push('nonop');else if(has(/operating expenses?|opex|total expenses|اجمالي المصروفات|المصروفات التشغيليه|مصروفات تشغيليه|expenses?\b|مصروفات/))ks.push('opx');
    if(has(/payroll|الرواتب|رواتب/))ks.push('payroll');if(has(/food cost|cost of sales|direct cost|التكلفه المباشره/))ks.push('cost');
    if(has(/revenue|income|sales|ايراد/)&&!ks.includes('gp')&&!ks.includes('np'))ks.push('rev');
    if(!ks.length&&(summary||per||monthly))ks=['rev','opx','gp','nonop','np','gm'];
    if(!ks.length)return {html:'',plain:'',miss:true};
    kind=A2('إجماليات الفندق','Hotel totals');
    const row=(k,ixx,lbl)=>{const h=HM[k];return mk(lbl||A2(h[0],h[1]),h[2],ixx,{inv:!!h[3],pct:!!h[4]})};
    if(monthly){const k=ks[0],h=HM[k];body='<div class="t">'+A2(h[0],h[1])+'</div>'+tbl(ix.map(i=>row(k,[i],lab(i))).concat(ix.length>1&&!h[4]?[row(k,ix,A2('الإجمالي','Total'))]:[]))}
    else body=tbl(ks.map(k=>row(k,ix)))}
  const say=PL.slice(0,3).join('. ');
  return {html:`<div class="ask-und">${A2('فهمت السؤال كالتالي','I understood')}: ${[...und.map(u=>'<b>'+htmlEsc(u)+'</b>'),...undD.map(u=>'<b><bdi>'+htmlEsc(u)+'</bdi></b>')].join(' · ')}${kind?' — '+htmlEsc(kind):''} <button type="button" class="icon-btn say" data-say="${htmlEsc(tr(label+'. '+say))}" style="padding:2px 8px;font-size:12px">🔊</button></div>`+body,plain:PL.join('\n'),say:say};
}