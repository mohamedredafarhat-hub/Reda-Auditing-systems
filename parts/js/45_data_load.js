async function load(files){
  let fact=null,lk=null,fws=null,bud=null,bws=null,fbRaw=null,fbCalc=null,fbSummary=null,fbError='';let bsTx=null,bsAc=null,astRaw=null,astName='',salBasic=null,salData=null,salEmp=null,salName='',salError='';FILES=files.map(f=>f.name+' ('+Math.round(f.size/1024)+' KB)').join(' ، ');
  for(const f of files){
    const wb=XLSX.read(await f.arrayBuffer(),{type:'array',sheetStubs:true});
    if(wb.Sheets['P&L']){const w=wb.Sheets['P&L'],rw=XLSX.utils.sheet_to_json(w,{header:1,raw:true}),h=rw[0]||[];if(String(h[5]).trim()==='Amount'){fws=w;fact=rw}else if(String(h[4]).trim()==='Budget'){bws=w;bud=rw}}
    if(wb.Sheets['Entry']&&isAssetsWb(wb)){const J=n=>wb.Sheets[n]?XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null}):null;astRaw={entry:J('Entry'),out:J('Out'),places:J('Places'),transfers:J('Transfers')};astName=f.name}
    if(wb.Sheets['Data']){const hd=sheetHeaderRow(wb.Sheets['Data']);if(isSalariesHeader(hd)){salData=XLSX.utils.sheet_to_json(wb.Sheets['Data'],{header:1,raw:true,defval:null});salName=f.name;salBasic=wb.Sheets['Basic Salary']?XLSX.utils.sheet_to_json(wb.Sheets['Basic Salary'],{header:1,raw:true,defval:null}):null;salEmp=wb.Sheets['Employes']?XLSX.utils.sheet_to_json(wb.Sheets['Employes'],{header:1,raw:true,defval:null}):null}}
    if(wb.Sheets['Transactions']&&wb.Sheets['Accounts']){const J=n=>XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null});bsTx=J('Transactions');bsAc=J('Accounts')}
    if(wb.Sheets['PL'])lk=XLSX.utils.sheet_to_json(wb.Sheets['PL'],{header:1,raw:true});
    if(wb.Sheets['Date entry']&&wb.Sheets['Calculations']){fbRaw=XLSX.utils.sheet_to_json(wb.Sheets['Date entry'],{header:1,raw:true,defval:null});fbCalc=XLSX.utils.sheet_to_json(wb.Sheets['Calculations'],{header:1,raw:true,defval:null});if(wb.Sheets['Summary'])fbSummary=XLSX.utils.sheet_to_json(wb.Sheets['Summary'],{header:1,raw:true,defval:null})}
  }
  try{parseSalaries(salData,salEmp,salName,salBasic)}catch(e){salError=e.message||String(e);SAL.rows=[];SAL.emp={};SAL.months=[]}
  $('#b-sal').classList.toggle('ok',SAL.rows.length>0);
  initSalaries();
  try{parseAssets(astRaw,astName)}catch(e){AST.ok=false}
  $('#b-ast').classList.toggle('ok',AST.ok);initAssets();
  try{parseBS(bsTx,bsAc)}catch(e){BS.ok=false}
  try{parseFBSource(fbRaw,fbCalc,fbSummary);initFBFilters()}catch(e){fbError=e.message||String(e);FBR=[];initFBFilters()}
  $('#b-act').classList.toggle('ok',!!fact);
  $('#b-acc').classList.toggle('ok',!!lk);
  $('#b-bud').classList.toggle('ok',!!bud);
  $('#b-fb').classList.toggle('ok',FBR.length>0);
  if((!fact||!lk)&&(SAL.rows.length||AST.ok||BS.ok)){
    IDX=[];$('#st').innerHTML=`${tr('تم تحميل فقط')}: ${[SAL.rows.length?tr('بيانات الرواتب'):'',AST.ok?tr('بيانات الأصول'):'',BS.ok?tr('الميزانية العمومية'):''].filter(Boolean).join(' + ')} | <span class="warn">${tr('باقي الصفحات تحتاج ملف البيانات (P&L) ودليل الحسابات.')}</span>`;
    dzToggle.style.display='inline-flex';dzToggle.textContent=tr('إخفاء');$('#app').style.display='block';AN_TOTAL=0;go('home');return;
  }
  if(!fact||!lk){$('#st').innerHTML='<span class="neg">لازم تختار الملفين: شيت "P&amp;L" في ملف البيانات وشيت "PL" في ملف الحسابات.</span>';return}
  const LK={},LN={};
  for(const r of lk.slice(1)){const no=+r[4];const v={re:String(r[12]||'').trim(),rep:String(r[11]||'').trim()};if(no&&!(no in LK))LK[no]=v;const k=nk(r[2],r[5]);if(!(k in LN))LN[k]=v}
  M={};ACC={};DR={};NEG=[];let n=0,bad=0,unm=0,fb=0,REC=0,EMP=0;
  const r0=XLSX.utils.decode_range(fws['!ref']).s.r;let ri=0;
  for(const r of fact.slice(1)){ri++;
    let am=r?r[5]:null;
    if(r&&am==null){const c=fws[XLSX.utils.encode_cell({r:r0+ri,c:5})];if(c&&typeof c.f==='string'&&/^[0-9.+\-\s]+$/.test(c.f)){am=(c.f.match(/[+-]?\s*[0-9.]+/g)||[]).reduce((a,t)=>a+parseFloat(t.replace(/\s/g,'')),0);REC++}}
    if(!r||am==null){if(r&&r[1])EMP++;continue}
    const i=ymOf(r[6]);if(i==null){bad++;continue}
    const amt=+am||0,dept=String(r[1]||'').trim(),name=String(r[2]||'').trim();let no=+r[4],L=no?LK[no]:null;if(!L){const q=LN[nk(dept,name)];if(q){L=q;fb++;if(!no)no=nk(dept,name)}}
    let g;if(!L){g='Unmapped';unm++}else if(L.rep)g=L.rep;else g=L.re==='Non Operating Expensess'?'NonOp':'Alloc';
    n++;(M[i]=M[i]||{})[g]=((M[i]||{})[g]||0)+amt;
    const a=ACC[no]=ACC[no]||{name,dept,g,s:{}};a.s[i]=(a.s[i]||0)+amt;
    if(g==='Revenue'){(DR[i]=DR[i]||{})[dept]=((DR[i]||{})[dept]||0)+amt}
    if(amt<AUDIT_RULES.pl.negativeEntry.below&&g!=='Alloc')NEG.push({i,dept,name,amt});
  }
  NROWS=n;NFB=fb;NUNM=unm;
  BM={};BACC={};BDR={};let nb=0,bun=0,BREC=0;
  if(bud){const b0=XLSX.utils.decode_range(bws['!ref']).s.r;let bi=0;
    for(const r of bud.slice(1)){bi++;
      let am=r?r[4]:null;
      if(r&&am==null){const c=bws[XLSX.utils.encode_cell({r:b0+bi,c:4})];if(c&&typeof c.f==='string'&&/^[0-9.+\-\s]+$/.test(c.f)){am=(c.f.match(/[+-]?\s*[0-9.]+/g)||[]).reduce((a,t)=>a+parseFloat(t.replace(/\s/g,'')),0);BREC++}}
      if(!r||am==null)continue;const i=ymOf(r[5]);if(i==null)continue;
      const amt=+am||0,dept=String(r[1]||'').trim(),name=String(r[2]||'').trim();let no=+r[3],L=no?LK[no]:null;
      if(!L){const q=LN[nk(dept,name)];if(q){L=q;if(!no)no=nk(dept,name)}}
      if(!L){bun++;continue}
      const g=L.rep?L.rep:(L.re==='Non Operating Expensess'?'NonOp':'Alloc');
      nb++;(BM[i]=BM[i]||{})[g]=((BM[i]||{})[g]||0)+amt;
      const a=BACC[no]=BACC[no]||{name,dept,g,s:{}};a.s[i]=(a.s[i]||0)+amt;
      if(g==='Revenue'){(BDR[i]=BDR[i]||{})[dept]=((BDR[i]||{})[dept]||0)+amt}
    }}
  HASB=nb>0;
  IDX=Object.keys(M).map(Number).sort((a,b)=>a-b);LAST=IDX[IDX.length-1];
  if(!IDX.length){$('#st').innerHTML='<span class="neg">لم أجد صفوفًا صالحة في شيت P&amp;L (صفوف مقروءة: '+(fact.length-1)+'، بدون تاريخ صالح: '+bad+'). غالبًا عمود التاريخ أو المبلغ فاضي في هذه النسخة من الملف، تأكد إنك تختار ملف البيانات الأصلي. أول صف بيانات: '+JSON.stringify(fact[1]||[])+'</span>';$('#app').style.display='none';return}
  SP=[];
  for(const no in ACC){const a=ACC[no];if(['Revenue','Alloc','NonOp','Unmapped'].includes(a.g))continue;
    for(let k=0;k<IDX.length;k++){const i=IDX[k],v=a.s[i]||0,pr=[];
      for(let j=Math.max(0,k-AUDIT_RULES.pl.spike.months);j<k;j++)pr.push(a.s[IDX[j]]||0);
      const sr=AUDIT_RULES.pl.spike;if(pr.length<sr.minMonths)continue;const md=med(pr);
      if(md>0&&v>sr.upTimes*md&&v-md>sr.upMinDiff)SP.push({i,a,v,md,up:1});else if(md>sr.downMinMedian&&v<sr.downRatio*md)SP.push({i,a,v,md,up:0});}}
  $('#st').innerHTML=`تم تحميل ${n.toLocaleString('en-US')} صف | من ${lab(IDX[0])} إلى ${lab(LAST)}`+(fb?` | <span class="warn">${fb} صف اتربط بالاسم لأن رقم الحساب فاضي في الملف</span>`:'')+(unm?` | <span class="warn">${unm} صف أرقام حساباتها غير موجودة في دليل الحسابات (مستبعدة من الحسابات)</span>`:'')+(bad?` | <span class="warn">${bad} صف بدون تاريخ مستبعد</span>`:'')+(FBR.length?` | ${tr('بيانات إيرادات F&B')}: ${FBR.length.toLocaleString('en-US')} ${tr('صف')} `+(FBUNM?`(<span class="warn">${FBUNM} ${tr('صف غير مصنف')}</span>)`:'' ):` | <span class="warn">${fbError||tr('لم يتم اختيار ملف إيرادات F&B')}</span>`);
  const ys=[...new Set(IDX.map(i=>Math.floor(i/12)))];
  $('#y').innerHTML=ys.map(y=>`<option>${y}</option>`).join('');$('#y').value=ys[ys.length-1];
  fillM();$('#m').value=0;
  if(REC)$('#st').innerHTML+=` | <span class="warn">${REC} مبلغ اتحسب من معادلة لأن قيمتها المحفوظة مش موجودة في الملف</span>`;
  if(EMP)$('#st').innerHTML+=` | <span class="neg">${EMP} صف مبلغه فاضي ومستبعد — الأرقام ناقصة</span>`;
  $('#st').innerHTML+=HASB?` | الميزانية: ${nb.toLocaleString('en-US')} صف`+(BREC?` (${BREC} مبلغ اتحسب من معادلة)`:'')+(bun?` | <span class="warn">${bun} صف ميزانية غير مطابق للدليل</span>`:''):' | <span class="warn">لم يتم اختيار ملف الميزانية: بدون مقارنات بالميزانية</span>';
  if(AST.ok)$('#st').innerHTML+=` | ${tr('بيانات الأصول')}: ${AST.entry.length.toLocaleString('en-US')} ${tr('سطر إدخال')}`;
  if(SAL.rows.length)$('#st').innerHTML+=` | ${tr('بيانات الرواتب')}: ${SAL.rows.length.toLocaleString('en-US')} ${tr('سجل')}`;else if(salError)$('#st').innerHTML+=` | <span class="warn">${htmlEsc(tr(salError))}</span>`;
  dzToggle.style.display='inline-flex';
  dzToggle.textContent=tr('إخفاء');
  $('#app').style.display='block';render();go('home');
}