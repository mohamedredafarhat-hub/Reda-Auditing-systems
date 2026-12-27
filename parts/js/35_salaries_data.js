// Salaries: parsing the "Data" sheet (+ titles from "Employes"), filters, joiners / leavers / transfers.
let SAL={basic:{},rows:[],emp:{},months:[],J:[],L:[],T:[],aliased:0,dups:0,bad:0,noTitle:0,fname:''};
let slCharts={},slGroup='pl',slMetric='gross',slEmpMode='up',slSelEmp=null,slFType='';
const slOpenDeps=new Set();
let slRankBy='pct',slRankAll=false;
const SLN=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();
const SL_ALIAS={'food & beverage':'F&B','administration & general':'A&G','human resources':'HR'};
const slDepName=d=>{const t=SLN(d);return SL_ALIAS[t.toLowerCase()]||t};
const slLab=i=>fbMonthName(((i%12)+12)%12)+' '+Math.floor(i/12);
const slCur=()=>LANG==='en'?'EGP':'ج.م.';
const slNum=v=>{const n=+v;return isFinite(n)?n:0};

// Read only the first row of a sheet (cheap check before parsing a whole sheet)
function sheetHeaderRow(ws){
  if(!ws||!ws['!ref'])return[];
  const rg=XLSX.utils.decode_range(ws['!ref']),out=[];
  for(let c=rg.s.c;c<=Math.min(rg.e.c,rg.s.c+40);c++){const cell=ws[XLSX.utils.encode_cell({r:rg.s.r,c})];out.push(cell?cell.v:null)}
  return out;
}
// Is this sheet the salaries "Data" sheet? (header has Net Salary + Insurance + Code)
function isSalariesHeader(h){
  const t=(h||[]).map(x=>SLN(x).toLowerCase());
  return t.includes('net salary')&&t.includes('insurance')&&t.includes('code')&&t.includes('total earnings');
}

function parseSalaries(dataRows,empRows,fname,basicRows){
  SAL={basic:{},rows:[],emp:{},months:[],J:[],L:[],T:[],aliased:0,dups:0,bad:0,noTitle:0,fname:fname||''};
  if(!dataRows)return;
  const h=(dataRows[0]||[]).map(x=>SLN(x).toLowerCase()),ix=n=>h.indexOf(n);
  const c={code:ix('code'),name:ix('name'),earn:ix('total earnings'),ded:ix('total deductions'),loan:ix('total loans'),tax:ix('tax'),ins:ix('insurance'),net:ix('net salary'),date:ix('date'),sec:ix('section'),dep:ix('department'),pl:ix('p&l dep')};
  if([c.code,c.name,c.earn,c.net,c.date,c.sec].some(v=>v<0))throw new Error('أعمدة ناقصة في شيت Data الخاص بالرواتب');
  const titles={};
  if(empRows&&empRows.length){
    const eh=empRows[0].map(x=>SLN(x).toLowerCase()),ec=eh.indexOf('code'),et=eh.indexOf('title');
    if(ec>=0&&et>=0)for(const r of empRows.slice(1)){if(r&&r[ec]!=null&&r[et])titles[SLN(r[ec])]=SLN(r[et])}
  }
  if(basicRows){const bh=(basicRows[0]||[]).map(x=>SLN(x).toLowerCase()),bc=bh.indexOf('code'),bs=bh.indexOf('salary'),bd=bh.indexOf('date');
    if(bc>=0&&bs>=0&&bd>=0)for(const r of basicRows.slice(1)){const i=r&&ymOf(r[bd]);if(i!=null&&r[bc]!=null&&+r[bs])SAL.basic[SLN(r[bc])+'|'+i]=+r[bs]}}
  const seen={};
  for(const r of dataRows.slice(1)){
    if(!r||r[c.code]==null||SLN(r[c.code])==='')continue;
    const i=ymOf(r[c.date]);if(i==null){SAL.bad++;continue}
    const code=SLN(r[c.code]),rawDep=c.dep>=0?SLN(r[c.dep]):'',dep=slDepName(rawDep);if(dep!==rawDep)SAL.aliased++;
    const row={code,name:SLN(r[c.name]),i,earn:slNum(r[c.earn]),ded:c.ded>=0?slNum(r[c.ded]):0,loan:c.loan>=0?slNum(r[c.loan]):0,tax:c.tax>=0?slNum(r[c.tax]):0,ins:c.ins>=0?slNum(r[c.ins]):0,net:slNum(r[c.net]),sec:SLN(r[c.sec]),dep,pl:(c.pl>=0&&SLN(r[c.pl]))||dep};
    const k=code+'|'+i;
    if(seen[k]){const o=seen[k];['earn','ded','loan','tax','ins','net'].forEach(f=>o[f]+=row[f]);SAL.dups++;continue}
    seen[k]=row;SAL.rows.push(row);
  }
  const ms=new Set();
  for(const r of SAL.rows){
    ms.add(r.i);
    const e=SAL.emp[r.code]=SAL.emp[r.code]||{code:r.code,name:r.name,title:titles[r.code]||'',byMonth:{},months:[]};
    e.byMonth[r.i]=r;
  }
  SAL.months=[...ms].sort((a,b)=>a-b);
  for(const e of Object.values(SAL.emp)){
    e.months=Object.keys(e.byMonth).map(Number).sort((a,b)=>a-b);
    e.name=e.byMonth[e.months[e.months.length-1]].name;
    if(!e.title)SAL.noTitle++;
  }
  slEvents();
}

// Joiner = present in a month, absent in the previous month of the dataset (not for the first month: unknown).
// Leaver = present in a month, absent in the next month of the dataset (not for the last month: unknown).
function slEvents(){
  const ms=SAL.months,pos={};ms.forEach((m,k)=>pos[m]=k);
  const J=[],L=[],T=[];
  for(const e of Object.values(SAL.emp)){
    const set=new Set(e.months);let prev=null;
    for(const i of e.months){
      const k=pos[i],row=e.byMonth[i];
      if(k>0&&!set.has(ms[k-1]))J.push({e,i,row,rejoin:e.months.some(x=>x<i)});
      if(k<ms.length-1&&!set.has(ms[k+1]))L.push({e,i,row,n:e.months.length});
      if(prev&&prev.sec!==row.sec)T.push({e,i,row,from:prev.sec,fromDep:prev.dep});
      prev=row;
    }
  }
  SAL.J=J;SAL.L=L;SAL.T=T;
}

// ---- filters ----
function slSel(){
  const v=id=>($(id)||{}).value||'';
  return{year:+v('#sl-from')||0,month:+v('#sl-to')||0,pl:v('#sl-pl'),dep:v('#sl-dep'),sec:v('#sl-sec'),emp:v('#sl-en')};
}
const slMatchAttr=(r,S)=>(!S.pl||r.pl===S.pl)&&(!S.dep||r.dep===S.dep)&&(!S.sec||r.sec===S.sec)&&(!S.emp||r.code===S.emp);
const slInRange=(i,S)=>(!S.year||Math.floor(i/12)===S.year)&&(!S.month||i%12+1===S.month);
const slRows=S=>SAL.rows.filter(r=>slInRange(r.i,S)&&slMatchAttr(r,S));

function slOpts(sel,vals,keep,allLabel){
  const el=$(sel);if(!el)return;
  const cur=keep!=null?keep:el.value;
  el.innerHTML=`<option value="">${tr(allLabel||'عرض الكل')}</option>`+vals.map(v=>`<option value="${htmlEsc(v)}">${htmlEsc(v)}</option>`).join('');
  el.value=vals.includes(cur)?cur:'';
}
const slUniq=a=>[...new Set(a)].filter(Boolean).sort((x,y)=>x.localeCompare(y));

function slFillMonths(keepYear,keepMonth){
  const years=[...new Set(SAL.months.map(i=>Math.floor(i/12)))].sort((a,b)=>a-b);
  $('#sl-from').innerHTML='<option value="0">'+tr('كل السنوات')+'</option>'+years.map(y=>'<option value="'+y+'">'+y+'</option>').join('');
  $('#sl-to').innerHTML='<option value="0">'+tr('كل الشهور المتاحة')+'</option>'+Array.from({length:12},(_,m)=>'<option value="'+(m+1)+'">'+fbMonthName(m)+'</option>').join('');
  $('#sl-from').value=years.includes(+keepYear)?String(keepYear):'0';
  $('#sl-to').value=+keepMonth>=1&&+keepMonth<=12?String(keepMonth):'0';
}
// Cascading dropdowns: P&L dept -> department -> section
function slFillFilters(first){
  if(first)slFillMonths();
  slOpts('#sl-pl',slUniq(SAL.rows.map(r=>r.pl)));
  const plv=$('#sl-pl').value;
  slOpts('#sl-dep',slUniq(SAL.rows.filter(r=>!plv||r.pl===plv).map(r=>r.dep)));
  const dv=$('#sl-dep').value;
  slOpts('#sl-sec',slUniq(SAL.rows.filter(r=>(!plv||r.pl===plv)&&(!dv||r.dep===dv)).map(r=>r.sec)));
  slFillEmp();
}
// Employee name / code dropdowns: only employees of the selected sector, department and section
function slFillEmp(){
  const S=slSel(),cur=$('#sl-en').value,m={};
  SAL.rows.forEach(r=>{if((!S.pl||r.pl===S.pl)&&(!S.dep||r.dep===S.dep)&&(!S.sec||r.sec===S.sec))m[r.code]=SAL.emp[r.code]});
  const es=Object.values(m).sort((a,b)=>a.name.localeCompare(b.name)),cnt={};es.forEach(e=>cnt[e.name]=(cnt[e.name]||0)+1);
  const keep=es.some(e=>e.code===cur)?cur:'';
  $('#sl-en').innerHTML=`<option value="">${tr('كل الموظفين')}</option>`+es.map(e=>`<option value="${htmlEsc(e.code)}">${htmlEsc(e.name)}${cnt[e.name]>1?' ('+htmlEsc(e.code)+')':''}</option>`).join('');
  $('#sl-ec').innerHTML=`<option value="">${tr('كل الأكواد')}</option>`+es.slice().sort((a,b)=>a.code.localeCompare(b.code,undefined,{numeric:true})).map(e=>`<option value="${htmlEsc(e.code)}">${htmlEsc(e.code)}</option>`).join('');
  $('#sl-en').value=keep;$('#sl-ec').value=keep;slComboSync();
}
function initSalaries(){
  if(!SAL.rows.length){drawSalaries();return}
  slSelEmp=null;slFType='';$('#sl-en').innerHTML='';$('#sl-ec').innerHTML='';
  $('#sl-pl').innerHTML='';$('#sl-dep').innerHTML='';$('#sl-sec').innerHTML='';
  slFillFilters(true);
  // default: all months of the latest year in the file
  $('#sl-from').value=String(Math.floor(SAL.months[SAL.months.length-1]/12));
  if($('#pg-salaries').style.display==='block')drawSalaries();
}

// Search boxes over the employee name / code dropdowns. The hidden <select> stays the source of truth.
const slCombos=[];
function slComboSync(){slCombos.forEach(c=>c())}
['#sl-en','#sl-ec'].forEach(id=>{
  const sel=$(id),box=document.createElement('span'),inp=document.createElement('input'),list=document.createElement('div');
  box.className='sl-combo';inp.type='search';inp.autocomplete='off';inp.setAttribute('role','combobox');list.className='sl-combo-list';list.setAttribute('role','listbox');list.style.display='none';
  sel.style.display='none';sel.before(box);box.append(inp,list,sel);
  const label=()=>{const o=sel.options[sel.selectedIndex];return o?o.textContent:''};
  const sync=()=>{inp.value=sel.value?label():'';inp.placeholder=sel.options[0]?sel.options[0].textContent:''};
  const close=()=>{list.style.display='none';sync()};
  const draw=q=>{q=q.trim().toLowerCase();
    const hit=[...sel.options].filter(o=>!q||(o.value&&(o.textContent+' '+o.value).toLowerCase().includes(q)));
    list.innerHTML=hit.map(o=>`<div role="option" class="sl-combo-opt${o.value===sel.value?' on':''}" data-v="${htmlEsc(o.value)}">${htmlEsc(o.textContent)}</div>`).join('')||`<div class="sl-combo-none">${tr('لا توجد نتائج')}</div>`;
    list.style.display='block'};
  const pick=v=>{sel.value=v;list.style.display='none';inp.blur();sel.dispatchEvent(new Event('change',{bubbles:true}));slComboSync()};
  inp.addEventListener('focus',()=>{inp.value='';draw('')});
  inp.addEventListener('input',()=>draw(inp.value));
  inp.addEventListener('blur',close);
  inp.addEventListener('keydown',e=>{if(e.key==='Escape')inp.blur();if(e.key==='Enter'){e.preventDefault();const f=list.querySelector('[data-v]');if(f)pick(f.dataset.v)}});
  list.addEventListener('mousedown',e=>e.preventDefault());
  list.addEventListener('click',e=>{e.preventDefault();const o=e.target.closest('[data-v]');if(o)pick(o.dataset.v)});
  slCombos.push(sync);
});
