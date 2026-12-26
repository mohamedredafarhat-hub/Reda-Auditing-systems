// Theme toggle & print
function setTheme(t){
  document.documentElement.setAttribute('data-theme',t);
  try{localStorage.setItem('theme',t)}catch(e){}
  if($('#pg-salaries').style.display==='block'&&SAL.rows.length)drawSalaries();
  if(typeof IDX!=='undefined'&&IDX&&IDX.length){drawCharts();if($('#pg-history').style.display==='block')drawHist();if($('#pg-budget').style.display==='block')drawBudget(periods());if($('#pg-fb').style.display==='block')drawFB()}
}
try{const st=localStorage.getItem('theme');document.documentElement.setAttribute('data-theme',st==='light'?'light':'dark')}catch(e){}
$('#theme-btn').addEventListener('click',()=>{
  const cur=document.documentElement.getAttribute('data-theme');
  const isDark=cur==='dark'||(!cur&&matchMedia('(prefers-color-scheme:dark)').matches);
  setTheme(isDark?'light':'dark');
});

// Dropzone collapse & drag/drop
const dz=$('#dz'),dzToggle=$('#dz-toggle');
dzToggle.addEventListener('click',()=>{
  const c=dz.classList.toggle('collapsed');
  dzToggle.textContent=tr(c?'تغيير الملفات':'إخفاء');
});
['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));
['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('over')}));
dz.addEventListener('drop',async e=>{
  const fs=[...e.dataTransfer.files].filter(f=>/\.xls[xm]?$/i.test(f.name)&&!f.name.startsWith('~$'));
  if(fs.length){try{await load(fs)}catch(x){$('#st').innerHTML='<span class="neg">تعذر قراءة الملفات: '+x.message+'</span>'}}
});

// Premium theme: chart defaults and the sidebar "data management" entry
try{Chart.defaults.locale='en-US';Object.assign(Chart.defaults.plugins.tooltip,{backgroundColor:'#0B1220',titleColor:'#D6AD60',bodyColor:'#F1F5F9',borderColor:'#29374B',borderWidth:1,padding:10});Object.assign(Chart.defaults.plugins.legend.labels,{usePointStyle:true,boxWidth:8})}catch(e){}
$('#data-btn').addEventListener('click',()=>{go('home');dz.classList.remove('collapsed');dzToggle.textContent=tr('إخفاء');dz.scrollIntoView({block:'start'})});
