const SECTIONS=[
  {t:'الأداء المالي',ic:'📊',p:['overview','history','budget']},
  {t:'تحليلات الأغذية والمشروبات',ic:'🍽️',p:['fb']},
  {t:'تحليلات الرواتب',ic:'👥',p:['salaries']},
  {t:'الميزانية العمومية',ic:'⚖️',p:['bs']},
  {t:'إدارة الأصول',ic:'📦',p:['assets']},
  {t:'التدقيق والاستثناءات',ic:'🔎',p:['review']}];
function homeStat(id){
  const pl=typeof IDX!=='undefined'&&IDX&&IDX.length>0;
  if(id==='overview')return pl?['إيرادات آخر شهر',k0((M[LAST]||{}).Revenue||0)]:null;
  if(id==='fb'){if(!FBR.length)return null;const l=Math.max(...FBR.map(r=>r.i));return['إيرادات F&B آخر شهر',k0(FBR.reduce((a,r)=>a+(r.i===l?r.revenue:0),0))]}
  if(id==='salaries'){if(!SAL.rows.length)return null;const l=SAL.months[SAL.months.length-1];return['إجمالي مرتبات آخر شهر',k0(SAL.rows.reduce((a,r)=>a+(r.i===l?r.earn:0),0))]}
  if(id==='bs')return BS.ok?['إجمالي الأصول',k0(BS.assets[BS.assets.length-1])]:null;
  if(id==='assets')return AST.ok?['سطور الإدخال',k0(AST.entry.length)]:null;
  return pl?['ملاحظات تحتاج مراجعة',k0(AN_TOTAL)]:null;
}
function drawHomeKpi(){
  const el=$('#home-kpi');
  if(!(typeof IDX!=='undefined'&&IDX&&IDX.length)){el.innerHTML='';$('#home-period').textContent='';return}
  const P=periods(),A=kp(P.cur),Pb=P.cur.filter(i=>BM[i]),gap=HASB&&Pb.length?kp(Pb).net-kp(Pb,BM).net:null;
  $('#home-period').textContent=lab(P.cur[0])+' – '+lab(P.cur[P.cur.length-1]);
  el.innerHTML=[['إجمالي الإيراد',k0(A.rev),'k-rev'],['إجمالي المصروفات',k0(A.exp+A.no),'k-exp'],['الربح الصافي',k0(A.net),'k-pr'],
    ['فرق صافي الربح عن الميزانية',gap==null?'—':(gap>0?'+':'')+k0(gap),gap==null?'':gap<0?'k-bad':'k-pr'],['ملاحظات المراجعة',k0(AN_TOTAL),'k-mg']]
    .map(([t,v,k])=>`<div class="card ${k}"><div class="mut">${tr(t)}</div><div class="big">${v}</div></div>`).join('');
}
function drawHome(){
  drawHomeKpi();
  $('#home-grid').innerHTML=SECTIONS.map(s=>{const st=homeStat(s.p[0]);return `<button type="button" class="card home-card" data-home="${s.p[0]}"${st?'':' disabled'}><span class="home-ic">${s.ic}</span><span class="home-t">${tr(s.t)}</span>${st?`<span class="big">${st[1]}</span><span class="sm mut">${tr(st[0])}</span>`:`<span class="sm mut">${tr('حمّل ملف البيانات لفتح هذا القسم')}</span>`}</button>`}).join('');
}
$('#home-grid').addEventListener('click',e=>{const b=e.target.closest('[data-home]');if(b)go(b.dataset.home)});
let PAGE='';
function show(v){const pages={{PAGE_IDS}},pg=pages.includes(v)?v:'home';PAGE=pg;for(const k of pages)$('#pg-'+k).style.display=k===pg?'block':'none';document.querySelectorAll('.nav [data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===pg));$('#pl-period-filter').style.display=(pg==='home'||pg==='fb'||pg==='salaries'||pg==='assets'||pg==='bs')?'none':'';$('#fb-period-filter').style.display=pg==='fb'?'':'none';$('#sl-period-filter').style.display=pg==='salaries'?'':'none';if(pg==='salaries')drawSalaries();if(pg==='assets')drawAssets();if(pg==='bs')drawBS();if(pg==='history'&&typeof IDX!=='undefined'&&IDX&&IDX.length)drawHist();if(pg==='budget'&&typeof IDX!=='undefined'&&IDX&&IDX.length)drawBudget(periods());if(pg==='fb'&&typeof IDX!=='undefined'&&IDX&&IDX.length)drawFB();$('#dz').style.display=pg==='home'?'':'none';if(pg==='home')drawHome();if(pg==='overview'&&typeof IDX!=='undefined'&&IDX&&IDX.length)drawCharts()}
function go(v){try{location.hash=v}catch(e){}show(v);window.scrollTo(0,0)}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
addEventListener('hashchange',()=>{if($('#app').style.display!=='block')return;const h=location.hash.slice(1);if(h!==PAGE)show(h)});
$('#fd').addEventListener('change',async e=>{
  const fs=[...e.target.files].filter(f=>/\.xls[xm]?$/i.test(f.name)&&!f.name.startsWith('~$'));
  try{await load(fs)}catch(x){$('#st').innerHTML='<span class="neg">تعذر قراءة الفولدر: '+x.message+'</span>'}
});
