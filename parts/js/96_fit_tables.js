// A table wider than its box is shown as stacked rows (label + value), so there is no sideways scrolling.
function fitTables(){
  document.querySelectorAll('#app table').forEach(t=>{
    const box=t.parentElement;
    t.classList.remove('tfit');
    if(!box.clientWidth||t.scrollWidth<=box.clientWidth+1)return; // hidden or already fits
    const rows=[...t.rows],head=rows.find(r=>r.cells.length>1&&[...r.cells].every(c=>c.tagName==='TH'&&c.colSpan===1));
    const labels=head?[...head.cells].map(c=>c.textContent.trim()):[];
    for(const r of rows){
      if(r===head){r.classList.add('tfit-head');continue}
      [...r.cells].forEach((c,i)=>{if(c.colSpan===1&&labels[i])c.dataset.l=labels[i]});
    }
    t.classList.add('tfit');
  });
}
let fitTimer=null;
const fitLater=()=>{clearTimeout(fitTimer);fitTimer=setTimeout(fitTables,120)};
new MutationObserver(fitLater).observe(document.getElementById('app'),{childList:true,subtree:true});
window.addEventListener('resize',fitLater);
document.addEventListener('click',fitLater);   // tabs and pages that only show or hide
document.addEventListener('change',fitLater);
fitLater();
