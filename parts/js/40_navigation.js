function show(v){const pages={{PAGE_IDS}},pg=pages.includes(v)?v:'overview';for(const k of pages)$('#pg-'+k).style.display=k===pg?'block':'none';document.querySelectorAll('.nav [data-go]').forEach(b=>b.classList.toggle('on',b.dataset.go===pg));$('#pl-period-filter').style.display=(pg==='fb'||pg==='salaries'||pg==='assets')?'none':'';$('#fb-period-filter').style.display=pg==='fb'?'':'none';$('#sl-period-filter').style.display=pg==='salaries'?'':'none';if(pg==='salaries')drawSalaries();if(pg==='assets')drawAssets();if(pg==='history'&&typeof IDX!=='undefined'&&IDX&&IDX.length)drawHist();if(pg==='budget'&&typeof IDX!=='undefined'&&IDX&&IDX.length)drawBudget(periods());if(pg==='fb'&&typeof IDX!=='undefined'&&IDX&&IDX.length)drawFB()}
function go(v){try{location.hash=v}catch(e){}show(v);window.scrollTo(0,0)}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
addEventListener('hashchange',()=>{if($('#app').style.display==='block')show(location.hash.slice(1))});
$('#fd').addEventListener('change',async e=>{
  const fs=[...e.target.files].filter(f=>/\.xls[xm]?$/i.test(f.name)&&!f.name.startsWith('~$'));
  try{await load(fs)}catch(x){$('#st').innerHTML='<span class="neg">تعذر قراءة الفولدر: '+x.message+'</span>'}
});
document.querySelectorAll('[data-sl-jump]').forEach(b=>b.addEventListener('click',()=>{
  const section=document.getElementById(b.dataset.slJump);
  if(section) section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
}));
