function drawHist(){
  drawYearComparison(periods());
  ['h1','h2','h3','h4'].forEach(k=>ch[k]&&ch[k].destroy());
  const cs=getComputedStyle(document.documentElement),acc=cs.getPropertyValue('--acc').trim(),bd=cs.getPropertyValue('--bd').trim();
  Chart.defaults.color=cs.getPropertyValue('--mut').trim();Chart.defaults.borderColor=bd;
  const k=LAST%12+1,ys=[...new Set(IDX.map(i=>Math.floor(i/12)))];
  const lf=y=>Array.from({length:k},(_,j)=>y*12+j).filter(i=>M[i]),fl=y=>IDX.filter(i=>Math.floor(i/12)===y);
  const F=ys.map(y=>kp(fl(y))),L=ys.map(y=>kp(lf(y))),pal=['#8b5cf6','#06b6d4','#d97706','#ef4444','#059669','#94a3b8'];
  ch.h1=new Chart($('#h1'),{type:'bar',data:{labels:ys.map(String),datasets:[
    {label:tr('الربح الإجمالي')+' ('+tr('السنة كاملة')+')',data:F.map(x=>x.pr/1e6),backgroundColor:acc+'55',order:2,borderRadius:4},
    {label:tr('الربح الإجمالي')+' ('+tr('نفس الأشهر')+')',data:L.map(x=>x.pr/1e6),backgroundColor:acc,order:2,borderRadius:4},
    {type:'line',label:tr('هامش الربح الإجمالي')+' % ('+tr('نفس الأشهر')+')',data:L.map(x=>x.mg),yAxisID:'y2',borderColor:'#d97706',backgroundColor:'#d97706',order:1,tension:.2}]},
    options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y2:{position:'right',grid:{drawOnChartArea:false},ticks:{callback:v=>v+'%'}}}}});
  ch.h2=new Chart($('#h2'),{type:'line',data:{labels:MN.map((_,i)=>mshort(i)),datasets:ys.map((y,j)=>({label:String(y),data:Array.from({length:12},(_,m)=>M[y*12+m]?kp([y*12+m]).pr/1e6:null),borderColor:pal[j%pal.length],backgroundColor:pal[j%pal.length],tension:.25,pointRadius:3}))},options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y:{grid:{color:bd}}}}});
  ch.h3=new Chart($('#h3'),{type:'bar',data:{labels:ys.slice(1).map(String),datasets:[
    {label:tr('نمو الإيراد')+' %',data:ys.slice(1).map((y,j)=>dl(L[j+1].rev,L[j].rev)),backgroundColor:acc,borderRadius:4},
    {label:tr('نمو الربح الإجمالي')+' %',data:ys.slice(1).map((y,j)=>dl(L[j+1].pr,L[j].pr)),backgroundColor:'#20B486',borderRadius:4}]},options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y:{grid:{color:bd}}}}});

  // h4: Cumulative YTD Gross Profit Pace for selected year vs prior year & budget
  const selY=+$('#y').value;
  const cumSeries=(yr,S=M)=>{let s=0;return Array.from({length:12},(_,m)=>{const i=yr*12+m;if(!S[i])return null;s+=kp([i],S).pr/1e6;return s})};
  const h4Ds=[{label:String(selY)+' ('+tr('الفعلي')+')',data:cumSeries(selY,M),borderColor:acc,backgroundColor:acc,borderWidth:3,tension:.2,pointRadius:3}];
  if(ys.includes(selY-1))h4Ds.push({label:String(selY-1)+' ('+tr('السنة السابقة')+')',data:cumSeries(selY-1,M),borderColor:'#8b5cf6',backgroundColor:'#8b5cf6',borderWidth:2,tension:.2,pointRadius:2});
  ch.h4=new Chart($('#h4'),{type:'line',data:{labels:MN.map((_,i)=>mshort(i)),datasets:h4Ds},options:{maintainAspectRatio:false,scales:{x:{grid:{display:false}},y:{grid:{color:bd}}}}});
}