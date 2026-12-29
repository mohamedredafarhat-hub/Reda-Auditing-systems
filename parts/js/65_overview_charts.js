function drawCharts(){
  if($('#pg-overview').style.display!=='block'||!IDX||!IDX.length)return; // hidden charts are drawn when the page opens
  ['a','b','c3','c4','c5'].forEach(k=>ch[k]&&ch[k].destroy());
  const cs=getComputedStyle(document.documentElement),acc=cs.getPropertyValue('--acc').trim(),bd=cs.getPropertyValue('--bd').trim();
  Chart.defaults.color=cs.getPropertyValue('--mut').trim();Chart.defaults.borderColor=bd;
  const Lb=SEL.map(mshort),B=buckets(SEL),Bl=B.map(b=>b.label);
  ch.a=new Chart($('#c1'),{type:'bar',data:{labels:Lb,datasets:[
    {label:tr('الإيراد'),data:SEL.map(i=>sm([i],'Revenue')/1e6),order:2,backgroundColor:acc,borderRadius:4},
    {type:'line',label:tr('الربح التشغيلي'),data:SEL.map(i=>kp([i]).pr/1e6),order:1,borderColor:'#20B486',backgroundColor:'#20B486',tension:.25,pointRadius:3},...(HASB?[{type:'line',label:tr('إيراد الميزانية'),data:SEL.map(i=>BM[i]?sm([i],'Revenue',BM)/1e6:null),order:0,borderColor:'#94a3b8',borderDash:[5,4],pointRadius:0,tension:.25}]:[])]},
    options:{maintainAspectRatio:false,scales:{x:{ticks:{maxTicksLimit:10},grid:{display:false}},y:{grid:{color:bd}}}}});
  const cl=['#d97706','#8b5cf6','#ef4444','#06b6d4'];
  ch.b=new Chart($('#c2'),{type:'line',data:{labels:Bl,datasets:OPX.map((g,j)=>({label:tr(GL[g]),data:B.map(b=>{const r=sm(b.ix,'Revenue');return r?sm(b.ix,g)/r*100:null}),borderColor:cl[j],backgroundColor:cl[j],tension:.25,pointRadius:B.length>1?2:4}))},
    options:{maintainAspectRatio:false,scales:{x:{ticks:{maxTicksLimit:10},grid:{display:false}},y:{grid:{color:bd}}}}});

  // c3: Gross Profit Waterfall Bridge
  const P=periods(),Pb=P.cur.filter(i=>BM[i]),hBd=HASB&&Pb.length>0,hB=has(P.c1);
  const mode=$('#wf-mode').value;
  const useBud=(mode==='bud'&&hBd)||(mode==='auto'&&hBd);
  let baseIx=useBud?Pb:(hB?P.c1:null),baseS=useBud?BM:M,actIx=useBud?Pb:P.cur;
  if(baseIx&&baseIx.length){
    const bRev=sm(baseIx,'Revenue',baseS)/1e6,aRev=sm(actIx,'Revenue',M)/1e6;
    const bCost=sm(baseIx,'Cost',baseS)/1e6,aCost=sm(actIx,'Cost',M)/1e6;
    const bPay=sm(baseIx,'Payroll',baseS)/1e6,aPay=sm(actIx,'Payroll',M)/1e6;
    const bPt=sm(baseIx,'P.T & others',baseS)/1e6,aPt=sm(actIx,'P.T & others',M)/1e6;
    const bOth=sm(baseIx,'Other Expensess',baseS)/1e6,aOth=sm(actIx,'Other Expensess',M)/1e6;
    const bPr=bRev-(bCost+bPay+bPt+bOth),aPr=aRev-(aCost+aPay+aPt+aOth);
    const dRev=aRev-bRev,dCost=-(aCost-bCost),dPay=-(aPay-bPay),dPt=-(aPt-bPt),dOth=-(aOth-bOth);
    const steps=[bPr,dRev,dCost,dPay,dPt,dOth];
    let run=bPr;
    const bars=[[0,bPr]];
    for(let idx=1;idx<steps.length;idx++){const nxt=run+steps[idx];bars.push([run,nxt]);run=nxt}
    bars.push([0,aPr]);
    const wfLabels=[tr(useBud?'ربح الميزانية':'ربح الأساس'),tr('أثر الإيراد'),tr('أثر التكلفة'),tr('أثر الرواتب'),tr('أثر P.T & others'),tr('أثر مصروفات أخرى'),tr('الربح الفعلي')];
    const wfColors=[useBud?'#64748b':'#3b82f6',...steps.slice(1).map(v=>v>=0?'#059669':'#dc2626'),'#1d4ed8'];
    ch.c3=new Chart($('#c3'),{type:'bar',data:{labels:wfLabels,datasets:[{label:tr('الربح الإجمالي'),data:bars,backgroundColor:wfColors,borderRadius:5,borderSkipped:false}]},
      options:{maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>{const r=ctx.raw;const d=r[1]-r[0];return (ctx.dataIndex===0||ctx.dataIndex===6?r[1]:d).toFixed(2)+' M'}}}},scales:{x:{grid:{display:false}},y:{grid:{color:bd}}}}});
  }

  // c4: Stacked Cost & Gross Profit Composition vs Revenue
  ch.c4=new Chart($('#c4'),{type:'bar',data:{labels:Bl,datasets:[
    ...OPX.map((g,j)=>({label:tr(GL[g]),data:B.map(b=>sm(b.ix,g)/1e6),backgroundColor:cl[j],stack:'s',borderRadius:2})),
    {label:tr('الربح الإجمالي'),data:B.map(b=>kp(b.ix).pr/1e6),backgroundColor:'#20B486',stack:'s',borderRadius:3},
    {type:'line',label:tr('الإيراد'),data:B.map(b=>sm(b.ix,'Revenue')/1e6),borderColor:acc,backgroundColor:acc,borderDash:[4,3],pointRadius:2,tension:.2}
  ]},options:{maintainAspectRatio:false,scales:{x:{stacked:true,ticks:{maxTicksLimit:10},grid:{display:false}},y:{stacked:true,grid:{color:bd}}}}});

  // c5: Top Departments Horizontal Comparison
  const ds=(ix,d)=>ix.reduce((a,i)=>a+((DR[i]||{})[d]||0),0),dsb=(ix,d)=>ix.reduce((a,i)=>a+((BDR[i]||{})[d]||0),0);
  const topDp=[...new Set(IDX.flatMap(i=>Object.keys(DR[i]||{})))].filter(d=>Math.abs(ds(P.cur,d))>1).sort((a,b)=>ds(P.cur,b)-ds(P.cur,a)).slice(0,7);
  const c5Datasets=[{label:tr('الفعلي'),data:topDp.map(d=>ds(P.cur,d)/1e6),backgroundColor:acc,borderRadius:4}];
  if(hBd)c5Datasets.push({label:tr('الميزانية'),data:topDp.map(d=>dsb(Pb,d)/1e6),backgroundColor:'#94a3b8',borderRadius:4});
  if(hB)c5Datasets.push({label:tr(P.l1),data:topDp.map(d=>ds(P.c1,d)/1e6),backgroundColor:'#05966999',borderRadius:4});
  ch.c5=new Chart($('#c5'),{type:'bar',data:{labels:topDp,datasets:c5Datasets},options:{indexAxis:'y',maintainAspectRatio:false,scales:{x:{grid:{color:bd}},y:{grid:{display:false}}}}});
}
