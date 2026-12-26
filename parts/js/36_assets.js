// Assets page: current stock = Entry - Out (sold) +/- Transfers. Transfers = file sheet "Transfers" + page log (db).
let AST={ok:false,entry:[],out:[],places:{},names:{},fileTr:[],dbTr:[],stock:{},fname:'',dups:0,tr:[]},astItem='',astPlace='',astIQ='',astPQ='',astCombos={},astTimer=0;
const astNorm=s=>String(s==null?'':s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
const astId=v=>v==null?'':String(v).trim();
const astPN=p=>(AST.places[p]||{}).name||p;
function astRows(arr,map){const h=(arr&&arr[0]||[]).map(SLN),ix={};for(const k in map)ix[k]=h.indexOf(map[k]);return(arr||[]).slice(1).filter(r=>r&&r.some(v=>v!=null&&v!=='')).map(r=>{const o={};for(const k in ix)o[k]=ix[k]>=0?r[ix[k]]:null;return o})}
function isAssetsWb(wb){const h=sheetHeaderRow(wb.Sheets['Entry']).map(SLN);return !!wb.Sheets['Places']&&h.includes('رقم الصنف')&&h.includes('رقم المكان')}
function parseAssets(raw,fname){
  AST={ok:false,entry:[],out:[],places:{},names:{},fileTr:[],dbTr:AST.dbTr||[],stock:{},fname:fname||'',dups:0,tr:[]};
  if(!raw)return;
  AST.entry=astRows(raw.entry,{name:'اسم الصنف',no:'رقم الصنف',qty:'العدد',floor:'الدور',place:'المكان',pno:'رقم المكان'}).filter(r=>r.no!=null&&r.pno!=null).map(r=>({...r,no:astId(r.no),pno:astId(r.pno),qty:+r.qty||0}));
  AST.out=astRows(raw.out,{no:'رقم الأصل',pno:'رقم المكان',sold:'العدد المباع'}).filter(r=>r.no!=null&&r.pno!=null).map(r=>({no:astId(r.no),pno:astId(r.pno),sold:+r.sold||0}));
  astRows(raw.places,{name:'Description',floor:'Floor number',no:'Place Number',dep:'Dep name'}).forEach(r=>{if(r.no!=null)AST.places[astId(r.no)]={name:SLN(r.name),floor:SLN(r.floor),dep:SLN(r.dep)}});
  const seen={};
  AST.entry.forEach(r=>{AST.names[r.no]=AST.names[r.no]||SLN(r.name);if(!AST.places[r.pno])AST.places[r.pno]={name:SLN(r.place),floor:SLN(r.floor),dep:''};const k=r.no+'|'+r.pno;if(seen[k])AST.dups++;seen[k]=1});
  AST.fileTr=astRows(raw.transfers,{ref:'Ref',date:'Date',no:'Item No',from:'From',to:'To',qty:'Qty',note:'Note'}).filter(r=>r.ref!=null&&r.no!=null).map(r=>({ref:astId(r.ref),date:SLN(r.date),no:astId(r.no),from:astId(r.from),to:astId(r.to),qty:+r.qty||0,note:SLN(r.note),src:'file'}));
  AST.ok=AST.entry.length>0;astCompute();
}
function astCompute(){
  const st={},add=(i,p,q)=>{const m=st[i]=st[i]||{};m[p]=(m[p]||0)+q};
  AST.entry.forEach(r=>add(r.no,r.pno,r.qty));AST.out.forEach(r=>add(r.no,r.pno,-r.sold));
  const byRef={};AST.dbTr.forEach(t=>byRef[t.ref]=t);AST.fileTr.forEach(t=>byRef[t.ref]=t);
  AST.tr=Object.values(byRef).sort((a,b)=>(a.date+a.ref).localeCompare(b.date+b.ref));
  AST.tr.forEach(t=>{const have=(st[t.no]||{})[t.from]||0;t.ok=t.qty>0&&t.from!==t.to&&have>=t.qty;if(t.ok){add(t.no,t.from,-t.qty);add(t.no,t.to,t.qty)}});
  AST.stock=st;
  const tot={},ptot={};for(const i in st)for(const p in st[i]){tot[i]=(tot[i]||0)+st[i][p];ptot[p]=(ptot[p]||0)+st[i][p]}
  AST.ik={};AST.pk={};
  AST.itemOpts=Object.keys(AST.names).map(c=>({c,l:AST.names[c],k:astNorm(c+' '+AST.names[c]),s:`[${tot[c]||0}]`}));
  AST.placeOpts=Object.keys(AST.places).map(c=>({c,l:AST.places[c].name,k:astNorm(c+' '+AST.places[c].name+' '+AST.places[c].floor),s:`[${ptot[c]||0}] ${AST.places[c].floor}`}));
  AST.itemOpts.forEach(o=>AST.ik[o.c]=o.k);AST.placeOpts.forEach(o=>AST.pk[o.c]=o.k);
}
function astCombo(id,getOpts,onPick){
  const inp=$('#'+id),box=$('#'+id+'-l');
  const show=()=>{const t=astNorm(inp.value).split(' ').filter(Boolean),o=getOpts().filter(x=>t.every(w=>x.k.includes(w))).slice(0,40);
    box.innerHTML=o.map(x=>`<div class="as-opt" data-c="${htmlEsc(x.c)}"><b>${htmlEsc(x.c)}</b> ${htmlEsc(x.l)} <span class="mut">${htmlEsc(x.s||'')}</span></div>`).join('')||`<div class="as-opt mut">${tr('لا توجد نتائج')}</div>`;box.style.display='block'};
  const pick=c=>{const o=getOpts().find(x=>x.c===c);inp.value=o?`${o.l} (${o.c})`:c;box.style.display='none';onPick(c)};
  inp.addEventListener('input',()=>{onPick('',inp.value);show()});inp.addEventListener('focus',show);
  box.addEventListener('mousedown',e=>{const d=e.target.closest('[data-c]');if(d){e.preventDefault();pick(d.dataset.c)}});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();box.style.display='none'}});
  document.addEventListener('click',e=>{if(!e.target.closest('#'+id+'-w'))box.style.display='none'});
  return{set:pick,clear:()=>{inp.value='';box.style.display='none'}};
}
function drawAssets(){
  ['#as-kpi','#as-floor','#as-topp','#as-topi','#as-neg','#as-sel-t','#as-log','#as-rep'].forEach(s=>$(s).innerHTML='');$('#as-form').style.display='none';
  if(!AST.ok){$('#as-note').textContent=tr('لم يتم تحميل ملف الأصول بعد. اختر ملف الأصول (شيتات Entry و Places) مع باقي الملفات.');$('#as-sel-h').textContent='';$('#as-sel-n').textContent='';return}
  const st=AST.stock,items=Object.keys(st),n0=v=>k0(v);
  const ptot={},itot={};let units=0,multi=0;
  items.forEach(i=>{let c=0;for(const p in st[i]){const q=st[i][p];if(q>0){ptot[p]=(ptot[p]||0)+q;itot[i]=(itot[i]||0)+q;units+=q;c++}}if(c>1)multi++});
  const fl={};Object.keys(ptot).forEach(p=>{const f=(AST.places[p]||{}).floor||'—',x=fl[f]=fl[f]||{p:0,u:0,i:new Set()};x.p++;x.u+=ptot[p]});
  items.forEach(i=>{for(const p in st[i])if(st[i][p]>0){const f=(AST.places[p]||{}).floor||'—';fl[f].i.add(i)}});
  const neg=[];items.forEach(i=>{for(const p in st[i])if(st[i][p]<0)neg.push([i,p,st[i][p]])});
  const sold=AST.out.reduce((a,r)=>a+r.sold,0),applied=AST.tr.filter(t=>t.ok).length;
  $('#as-note').textContent=`${tr('بيانات الأصول')}: ${AST.entry.length.toLocaleString('en-US')} ${tr('سطر إدخال')} | ${AST.out.length} ${tr('سطر بيع')} | ${Object.keys(AST.names).length} ${tr('صنف')} | ${Object.keys(AST.places).length} ${tr('مكان')}`+(AST.dups?` | ${AST.dups} ${tr('تكرارًا لنفس الصنف والمكان تم جمعه')}`:'');
  const kp=[[tr('الأصناف الموجودة حاليًا'),n0(Object.keys(itot).length),'k-rev'],[tr('إجمالي الوحدات الحالية'),n0(units),'k-pr'],[tr('الأماكن المستخدمة'),n0(Object.keys(ptot).length),'k-mg'],[tr('الوحدات المباعة'),n0(sold),'k-exp'],[tr('أصناف في أكثر من مكان'),n0(multi),'k-no'],[tr('عمليات النقل المطبقة'),n0(applied),'k-ng'],[tr('أرصدة سالبة'),n0(neg.length),'k-exp']];
  $('#as-kpi').innerHTML=kp.map(([t,v,k])=>`<div class="card ${k}"><div class="mut">${t}</div><div class="big">${v}</div></div>`).join('');
  const mx=Math.max(1,...Object.values(fl).map(x=>x.u));
  $('#as-floor').innerHTML=slTbl([tr('الدور'),tr('عدد الأماكن'),tr('عدد الأصناف'),tr('عدد الوحدات'),''],Object.entries(fl).sort((a,b)=>b[1].u-a[1].u).map(([f,x])=>`<tr>${slTd(htmlEsc(f),'tl')}${slTd(x.p)}${slTd(x.i.size)}${slTd(n0(x.u))}${slTd(`<div class="as-bar" style="width:${(x.u/mx*100).toFixed(1)}%"></div>`,'tl')}</tr>`));
  const top=(o,ch)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([c,q])=>ch(c,q));
  $('#as-topp').innerHTML=slTbl([tr('كود المكان'),tr('المكان'),tr('الكمية الحالية')],top(ptot,(c,q)=>`<tr class="clk" data-as-pl="${htmlEsc(c)}">${slTd(htmlEsc(c),'tl')}${slTd(htmlEsc(astPN(c)),'tl')}${slTd(n0(q))}</tr>`));
  $('#as-topi').innerHTML=slTbl([tr('كود الصنف'),tr('الصنف'),tr('الكمية الحالية')],top(itot,(c,q)=>`<tr class="clk" data-as-it="${htmlEsc(c)}">${slTd(htmlEsc(c),'tl')}${slTd(htmlEsc(AST.names[c]),'tl')}${slTd(n0(q))}</tr>`));
  $('#as-neg').innerHTML=slTbl([tr('كود الصنف'),tr('الصنف'),tr('المكان'),tr('الكمية الحالية')],neg.map(([i,p,q])=>`<tr class="clk" data-as-it="${htmlEsc(i)}">${slTd(htmlEsc(i),'tl')}${slTd(htmlEsc(AST.names[i]||''),'tl')}${slTd(htmlEsc(astPN(p)),'tl')}${slTd(k0(q))}</tr>`));
  astDrawSel();astDrawReport();astDrawLog();
}
function astSearch(){
  if(!AST.ok)return;
  $('#as-sel-t').innerHTML='';$('#as-form').style.display='none';
  clearTimeout(astTimer);astTimer=setTimeout(()=>{astDrawSel();astDrawReport()},150);
}
function astDrawSel(){
  const st=AST.stock,h=$('#as-sel-h'),nt=$('#as-sel-n'),t=$('#as-sel-t');
  if(astItem){
    const rows=Object.entries(st[astItem]||{}).filter(([p,q])=>q>0).sort((a,b)=>b[1]-a[1]),tot=rows.reduce((a,[,q])=>a+q,0);
    h.textContent=`${AST.names[astItem]||astItem} (${astItem})`;nt.textContent=`${tr('الأماكن التي يوجد بها هذا الصنف')}: ${rows.length} | ${tr('الإجمالي')}: ${k0(tot)}`;
    t.innerHTML=slTbl([tr('كود المكان'),tr('المكان'),tr('الدور'),tr('الكمية الحالية')],rows.map(([p,q])=>`<tr class="clk${p===astPlace?' grp':''}" data-as-pl="${htmlEsc(p)}">${slTd(htmlEsc(p),'tl')}${slTd(htmlEsc(astPN(p)),'tl')}${slTd(htmlEsc((AST.places[p]||{}).floor||''),'tl')}${slTd(k0(q))}</tr>`));
    const from=$('#as-from'),to=$('#as-to'),cf=from.dataset.item===astItem?from.value:'';
    from.innerHTML=rows.map(([p,q])=>`<option value="${htmlEsc(p)}">${htmlEsc(astPN(p))} (${htmlEsc(p)}) — ${k0(q)}</option>`).join('');
    from.dataset.item=astItem;from.value=rows.some(([p])=>p===cf)?cf:(rows.some(([p])=>p===astPlace)?astPlace:(rows[0]||[''])[0]);
    astFillTo();$('#as-form').style.display=rows.length?'block':'none';
  }else if(astPlace&&!astIQ){
    const rows=Object.keys(st).map(i=>[i,st[i][astPlace]||0]).filter(([,q])=>q>0).sort((a,b)=>b[1]-a[1]),pl=AST.places[astPlace]||{};
    h.textContent=`${astPN(astPlace)} (${astPlace})`;nt.textContent=`${tr('الدور')}: ${pl.floor||'—'} | ${tr('الأصناف الموجودة في هذا المكان')}: ${rows.length} | ${tr('الإجمالي')}: ${k0(rows.reduce((a,[,q])=>a+q,0))}`;
    t.innerHTML=slTbl([tr('كود الصنف'),tr('الصنف'),tr('الكمية الحالية')],rows.map(([i,q])=>`<tr class="clk" data-as-it="${htmlEsc(i)}">${slTd(htmlEsc(i),'tl')}${slTd(htmlEsc(AST.names[i]||''),'tl')}${slTd(k0(q))}</tr>`));
  }else if(astIQ||astPQ){
    const mt=(k,q)=>!q||q.split(' ').every(w=>k.includes(w)),rows=[],is=new Set(),ps=new Set();let tot=0;
    for(const i in st){if(astIQ&&!mt(AST.ik[i]||'',astIQ))continue;for(const p in st[i]){const q=st[i][p];if(q<=0||(astPlace&&p!==astPlace)||(astPQ&&!mt(AST.pk[p]||'',astPQ)))continue;rows.push([i,p,q]);is.add(i);ps.add(p);tot+=q}}
    rows.sort((a,b)=>(AST.names[a[0]]||'').localeCompare(AST.names[b[0]]||'')||b[2]-a[2]);
    h.textContent=tr('نتائج البحث');const lim=300;
    if(astPQ||astPlace){
      nt.textContent=`${tr('الأصناف المطابقة')}: ${is.size} | ${tr('الأماكن المطابقة')}: ${ps.size} | ${tr('الإجمالي')}: ${k0(tot)}`+(rows.length>lim?` | ${tr('المعروض أول')} ${lim}`:'');
      t.innerHTML=slTbl([tr('كود الصنف'),tr('الصنف'),tr('كود المكان'),tr('المكان'),tr('الدور'),tr('الكمية الحالية')],rows.slice(0,lim).map(([i,p,q])=>`<tr class="clk" data-as-it="${htmlEsc(i)}">${slTd(htmlEsc(i),'tl')}${slTd(htmlEsc(AST.names[i]||''),'tl')}${slTd(htmlEsc(p),'tl')}${slTd(htmlEsc(astPN(p)),'tl')}${slTd(htmlEsc((AST.places[p]||{}).floor||''),'tl')}${slTd(k0(q))}</tr>`));
    }else{
      const g={};rows.forEach(([i,p,q])=>(g[i]=g[i]||[]).push([p,q]));const gi=Object.keys(g);
      nt.textContent=`${tr('الأصناف المطابقة')}: ${gi.length} | ${tr('الإجمالي')}: ${k0(tot)}`+(gi.length>lim?` | ${tr('المعروض أول')} ${lim}`:'')+` | ${tr('اضغط على أي صنف لنقله أو لعرض تفاصيله.')}`;
      t.innerHTML=slTbl([tr('كود الصنف'),tr('الصنف'),tr('إجمالي الكمية'),tr('عدد الأماكن'),tr('الأماكن والكميات')],gi.slice(0,lim).map(i=>{const a=g[i],sum=a.reduce((x,y)=>x+y[1],0),sh=a.slice(0,4).map(([p,q])=>`${htmlEsc(astPN(p))} (${k0(q)})`).join(' · ')+(a.length>4?` · +${a.length-4}`:'');return`<tr class="clk" data-as-it="${htmlEsc(i)}">${slTd(htmlEsc(i),'tl')}${slTd(htmlEsc(AST.names[i]||''),'tl')}${slTd(k0(sum))}${slTd(a.length)}${slTd(sh,'tl')}</tr>`}));
    }
  }else{h.textContent=tr('اختر صنفًا أو مكانًا');nt.textContent=tr('اكتب في أي حقل أو اختر من القائمة لمعرفة المكان الحالي للصنف أو محتويات المكان ولنقل صنف.')}
}
function astFillTo(){
  const to=$('#as-to'),cur=to.value,f=$('#as-from').value;
  to.innerHTML=Object.keys(AST.places).filter(p=>p!==f).sort((a,b)=>astPN(a).localeCompare(astPN(b))).map(p=>`<option value="${htmlEsc(p)}">${htmlEsc(astPN(p))} (${htmlEsc(p)})</option>`).join('');
  if(cur&&cur!==f)to.value=cur;
}
function astDrawLog(){
  const lab={file:'في الملف',db:'محفوظ'};
  $('#as-log').innerHTML=slTbl([tr('التاريخ'),tr('كود الصنف'),tr('الصنف'),tr('من مكان'),tr('إلى مكان'),tr('الكمية'),tr('ملاحظة'),tr('حالة النقل'),''],AST.tr.slice().reverse().map(t=>`<tr>${slTd(htmlEsc(t.date),'tl')}${slTd(htmlEsc(t.no),'tl')}${slTd(htmlEsc(AST.names[t.no]||''),'tl')}${slTd(htmlEsc(astPN(t.from)),'tl')}${slTd(htmlEsc(astPN(t.to)),'tl')}${slTd(t.qty)}${slTd(htmlEsc(t.note),'tl')}${slTd(t.ok?tr(lab[t.src]||lab.db):`<span class="warn">${tr('غير مطبق (الكمية غير كافية)')}</span>`,'tl')}${slTd(t.src!=='file'?`<button type="button" class="icon-btn" data-as-del="${htmlEsc(t.ref)}">${tr('حذف')}</button>`:'')}</tr>`));
}
async function astDb(){try{return typeof claude!=='undefined'?await claude.use('db'):null}catch(e){return null}}
// Outside Claude (e.g. GitHub Pages) there is no shared database: transfers are kept in this browser.
const astLocal=()=>{try{const a=JSON.parse(localStorage.getItem('as_transfers')||'[]');return Array.isArray(a)?a:[]}catch(e){return []}};
const astLocalSet=a=>{try{localStorage.setItem('as_transfers',JSON.stringify(a));return true}catch(e){return false}};
async function astLoadDb(){
  const db=await astDb();
  if(!db){AST.dbTr=astLocal().map(t=>({...t,src:'db'}));astCompute();if($('#pg-assets').style.display==='block')drawAssets();return}
  try{const s=await db.collection('transfers').get();AST.dbTr=s.docs.map(d=>({...d.data(),ref:d.id,src:'db'}));astCompute();if($('#pg-assets').style.display==='block')drawAssets()}catch(e){}
}
async function astSaveTransfer(){
  const no=astItem,from=$('#as-from').value,to=$('#as-to').value,qty=Math.floor(+$('#as-qty').value),have=((AST.stock[no]||{})[from])||0,msg=$('#as-msg');
  if(!to){msg.textContent=tr('اختر المكان المحول إليه');return}
  if(!(qty>=1)||qty>have){msg.textContent=tr('الكمية غير صحيحة أو أكبر من المتاح');return}
  const ref='T'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t={ref,date:new Date().toISOString().slice(0,10),no,from,to,qty,note:SLN($('#as-tnote').value),src:'db'};
  AST.dbTr.push(t);astCompute();let saved=false;
  const db=await astDb(),{src,...rec}=t;
  if(db){try{const{ref:r,...data}=rec;await db.collection('transfers').doc(ref).set(data);saved=true}catch(e){}}
  else saved=astLocalSet([...astLocal(),rec]);
  msg.textContent=saved?tr('تم تسجيل النقل وحفظه'):tr('تم تسجيل النقل مؤقتًا فقط (تعذر الحفظ)، نزّل السجل لحفظه');
  $('#as-qty').value=1;$('#as-tnote').value='';drawAssets();
}
async function astSave(rows,file,sheet,m){
  const dls=await(async()=>{try{return typeof claude!=='undefined'?await claude.use('downloads'):null}catch(e){return null}})();
  if(!dls){ // normal browser download
    try{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),sheet);XLSX.writeFile(wb,file+'.xlsx');m.textContent=tr('تم التنزيل')}catch(e){m.textContent=tr('لم يتم التنزيل')}
    return}
  try{const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),sheet);
    await dls.save({filename:file+'.xlsx',data:new Blob([XLSX.write(wb,{bookType:'xlsx',type:'array'})],{type:'application/octet-stream'})});m.textContent=tr('تم التنزيل')}
  catch(e){if(e&&(e.code==='rejected_extension'||e.code==='extension_not_enabled')){try{await dls.save({filename:file+'.csv',data:new Blob(['\ufeff'+rows.map(r=>r.map(c=>'"'+String(c==null?'':c).replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'})});m.textContent=tr('تم التنزيل')}catch(e2){m.textContent=tr('لم يتم التنزيل')}}else m.textContent=tr('لم يتم التنزيل')}
}
const astDownload=()=>astSave([['Ref','Date','Item No','From','To','Qty','Note'],...AST.tr.map(t=>[t.ref,t.date,t.no,t.from,t.to,t.qty,t.note])],'Transfers','Transfers',$('#as-dl-msg'));
// Report: every item matching the typed phrase / selection, with all its places (not limited)
function astReportRows(){
  const st=AST.stock,mt=(k,q)=>!q||q.split(' ').every(w=>k.includes(w)),g={};
  for(const i in st){if(astItem&&i!==astItem)continue;if(astIQ&&!mt(AST.ik[i]||'',astIQ))continue;
    for(const p in st[i]){const q=st[i][p];if(q<=0||(astPlace&&p!==astPlace)||(astPQ&&!mt(AST.pk[p]||'',astPQ)))continue;(g[i]=g[i]||[]).push([p,q])}}
  return Object.keys(g).sort((a,b)=>(AST.names[a]||'').localeCompare(AST.names[b]||'')).map(i=>{const a=g[i].sort((x,y)=>y[1]-x[1]);return{i,name:AST.names[i]||'',tot:a.reduce((s,x)=>s+x[1],0),pl:a}});
}
function astDrawReport(){
  const t=$('#as-rep'),n=$('#as-rep-n');t.innerHTML='';
  if(!(astItem||astPlace||astIQ||astPQ)){n.textContent=tr('اكتب عبارة بحث في حقل الصنف أو المكان لعرض التقرير.');return}
  const rows=astReportRows(),tot=rows.reduce((a,r)=>a+r.tot,0),iv=SLN($('#as-item').value),pv=SLN($('#as-place').value);
  n.textContent=[iv?`${tr('عبارة بحث الصنف')}: ${iv}`:'',pv?`${tr('عبارة بحث المكان')}: ${pv}`:'',`${tr('تاريخ التقرير')}: ${new Date().toISOString().slice(0,10)}`,`${tr('الأصناف المطابقة')}: ${rows.length}`,`${tr('الإجمالي')}: ${k0(tot)}`].filter(Boolean).join(' | ');
  const body=rows.map((r,k)=>`<tr>${slTd(k+1)}${slTd(htmlEsc(r.i),'tl')}${slTd(htmlEsc(r.name),'tl')}${slTd(k0(r.tot))}${slTd(r.pl.length)}${slTd(r.pl.map(([p,q])=>`${htmlEsc(astPN(p))} (${k0(q)})`).join(' · '),'tl')}</tr>`);
  body.push(`<tr class="grp">${slTd('')}${slTd('')}${slTd(tr('الإجمالي'),'tl')}${slTd(k0(tot))}${slTd('')}${slTd('')}</tr>`);
  t.innerHTML=slTbl(['#',tr('كود الصنف'),tr('الصنف'),tr('إجمالي الكمية'),tr('عدد الأماكن'),tr('الأماكن والكميات')],body);
}
$('#as-rep-dl').addEventListener('click',()=>astSave([['Item Code','Item','Total Qty','Places','Places and Quantities'],...astReportRows().map(r=>[r.i,r.name,r.tot,r.pl.length,r.pl.map(([p,q])=>`${astPN(p)} (${q})`).join(' | ')])],'Assets_report','Report',$('#as-rep-msg')));
function initAssets(){astItem='';astPlace='';astIQ='';astPQ='';astCombos.item&&astCombos.item.clear();astCombos.place&&astCombos.place.clear();if($('#pg-assets').style.display==='block'||!AST.ok)drawAssets();astLoadDb()}
astCombos.item=astCombo('as-item',()=>AST.itemOpts||[],(c,q)=>{astItem=c;astIQ=c?'':astNorm(q);astSearch()});
astCombos.place=astCombo('as-place',()=>AST.placeOpts||[],(c,q)=>{astPlace=c;astPQ=c?'':astNorm(q);astSearch()});
$('#as-clear').addEventListener('click',()=>{astItem='';astPlace='';astIQ='';astPQ='';astCombos.item.clear();astCombos.place.clear();drawAssets()});
$('#as-from').addEventListener('change',astFillTo);$('#as-go').addEventListener('click',astSaveTransfer);$('#as-dl').addEventListener('click',astDownload);
document.addEventListener('click',async e=>{
  const pl=e.target.closest('[data-as-pl]'),it=e.target.closest('[data-as-it]'),del=e.target.closest('[data-as-del]');
  if(pl){astPlace=pl.dataset.asPl;astCombos.place.set(astPlace)}
  else if(it){astItem=it.dataset.asIt;astCombos.item.set(astItem)}
  else if(del){const r=del.dataset.asDel;AST.dbTr=AST.dbTr.filter(t=>t.ref!==r);astCompute();drawAssets();const db=await astDb();if(db){try{await db.collection('transfers').doc(r).delete()}catch(x){}}else astLocalSet(astLocal().filter(t=>t.ref!==r))}
});
