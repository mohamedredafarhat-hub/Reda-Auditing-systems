// one quarterly chart per restaurant and ballroom (food + beverage accounts together), same style as the performance page
let fbqAll={res:false,ball:false};
function drawFbQuarters(){
  if(!$('#fbq-res'))return;
  Object.keys(qCharts).filter(id=>id.startsWith('fbq-')).forEach(id=>{qCharts[id].destroy();delete qCharts[id]});
  const y=+$('#fb-y').value||+$('#y').value,m=+$('#fb-y').value?+$('#fb-m').value:+$('#m').value;
  const months=(IDX||[]).filter(i=>Math.floor(i/12)===y&&(!m||i%12<m));
  const qs=[0,1,2,3].map(q=>months.filter(i=>Math.floor((i%12)/3)===q)).filter(q=>q.length),qn=qs.map(q=>tr('الربع')+' '+(Math.floor((q[0]%12)/3)+1));
  const outlet=n=>n.replace(/\s+bev(erage)?$/i,'').trim(),isFB=a=>a.g==='Revenue'&&/^f\s*&\s*b|food/i.test(a.dept);
  const skip=/allowance|rental|misc|cigar|other|talabat|package/i;
  const group=(acc)=>{const o={};for(const a of Object.values(acc||{}))if(isFB(a)&&!skip.test(a.name)){const k=outlet(a.name);(o[k]=o[k]||[]).push(a)}return o};
  const act=group(ACC),bud=group(BACC),sum=(list,ix)=>ix.reduce((t,i)=>t+(list||[]).reduce((s,a)=>s+(a.s[i]||0),0),0);
  for(const [key,ball] of [['res',false],['ball',true]]){
    const all=Object.keys(act).filter(n=>(/room(?!\s*service)|ballroom/i.test(n))===ball&&sum(act[n],months)).sort((a,b)=>sum(act[b],months)-sum(act[a],months));
    const names=fbqAll[key]?all:all.slice(0,4),box=$('#fbq-'+key);
    box.closest('.card').hidden=!all.length;
    box.innerHTML=names.map((n,j)=>`<div><h3><bdi>${htmlEsc(n)}</bdi></h3><div class="cv"><canvas id="fbq-${key}${j}"></canvas></div></div>`).join('');
    names.forEach((n,j)=>qDraw(`fbq-${key}${j}`,qn,
      qs.map(q=>{const p=q.map(i=>i-12);return p.every(i=>M[i])?sum(act[n],p):null}),
      qs.map(q=>sum(act[n],q)),
      qs.map(q=>HASB&&bud[n]&&q.every(i=>BM[i])?sum(bud[n],q):null),y));
    const more=$(`[data-fbq="${key}"]`);more.hidden=all.length<=4;more.textContent=tr(fbqAll[key]?'عرض الأعلى فقط':'عرض الكل');
  }
}
document.querySelectorAll('[data-fbq]').forEach(b=>b.addEventListener('click',()=>{fbqAll[b.dataset.fbq]=!fbqAll[b.dataset.fbq];drawFbQuarters()}));
Object.assign(EN,{"المطاعم بالأرباع":"Restaurants by quarter","القاعات بالأرباع":"Ballrooms by quarter","عرض الأعلى فقط":"Show top only","عرض الكل":"Show all"});
