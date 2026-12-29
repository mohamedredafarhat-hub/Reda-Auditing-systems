// A table wider than its box is compacted, keeping its columns: headers wrap, values stay on one line.
// Smaller text first, then long names may wrap, and only then the whole table is scaled down.
function fitTables(){
  [...document.querySelectorAll('#app table')].reverse().forEach(t=>{ // inner tables first
    const box=t.parentElement,over=()=>t.scrollWidth>box.clientWidth+1;
    t.classList.remove('tfit','tfit-wrap');t.style.removeProperty('--tfs');t.style.zoom='';
    if(!box.clientWidth||!over())return; // hidden or already fits
    t.classList.add('tfit');
    const keep=t.classList.contains('sl-exp'); // salary growth tables stay readable: scroll instead of tiny text
    for(const size of keep?[14,13,12]:[14,13,12,11,10,9]){t.style.setProperty('--tfs',size+'px');if(!over())return}
    t.classList.add('tfit-wrap');
    // only long names and notes may take a second line; numbers and months never do
    for(const r of t.rows)for(const c of r.cells)c.classList.toggle('tfit-long',c.textContent.trim().length>14&&/\p{L}{3}/u.test(c.textContent));
    if(!keep&&over())t.style.zoom=(box.clientWidth/t.scrollWidth).toFixed(3);
  });
}
let fitTimer=null;
const fitLater=()=>{clearTimeout(fitTimer);fitTimer=setTimeout(fitTables,120)};
new MutationObserver(fitLater).observe(document.getElementById('app'),{childList:true,subtree:true});
window.addEventListener('resize',fitLater);
document.addEventListener('click',fitLater);   // tabs and pages that only show or hide
document.addEventListener('change',fitLater);
fitLater();
