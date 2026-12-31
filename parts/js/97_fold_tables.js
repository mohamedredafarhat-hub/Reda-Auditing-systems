// every other table also folds behind one row stating its total (or its row count when it has no total row)
const foldOpen=new Set();
function foldTotal(t){
  const rows=[...t.rows],data=rows.filter(r=>!r.classList.contains('grp')&&[...r.cells].some(c=>c.tagName==='TD'));
  const tot=[...data].reverse().find(r=>/^\s*[▾▸]?\s*(الإجمالي|إجمالي|المجموع|total|grand total)/i.test(r.cells[0].textContent))||[...data].reverse().find(r=>r.classList.contains('b'));
  if(tot){
    const i=[...tot.cells].findIndex((c,n)=>n&&/\d/.test(c.textContent));
    if(i>0){
      const head=rows[0]!==tot&&rows[0].cells.length===tot.cells.length?rows[0].cells[i].textContent.trim():'';
      return `${tot.cells[0].textContent.trim()}: ${tot.cells[i].textContent.trim()}${head?` (${head})`:''}`;
    }
  }
  return `${tr('عدد الصفوف')}: ${data.length}`;
}
function foldTables(){
  document.querySelectorAll('#app table').forEach(t=>{
    if(t.parentElement.closest('table')||t.querySelector('input:not(.an-pick),select,textarea'))return;
    const host=t.closest('.sc')||t;
    let d=host.closest('details');
    if(d&&!d.classList.contains('auto'))return; // already folded by its own section
    if(!d){
      const box=t.closest('[id]');
      d=document.createElement('details');d.className='fold auto';
      d.dataset.key=t.id||`${box.id}:${[...box.querySelectorAll('table')].indexOf(t)}`;
      d.innerHTML='<summary><span><span class="sl-dept-caret">▾</span> <span></span></span><b></b></summary>';
      const bar=host.previousElementSibling;
      host.before(d);
      if(bar&&bar.classList.contains('px-bar'))d.append(bar);
      d.append(host);
      d.open=foldOpen.has(d.dataset.key);
      d.addEventListener('toggle',()=>{d.open?foldOpen.add(d.dataset.key):foldOpen.delete(d.dataset.key)});
    }
    const hide=!t.querySelector('td')||host.hidden||host.style.display==='none';
    if(d.hidden!==hide)d.hidden=hide;
    const label=d.querySelector('summary>span>span:last-child'),total=d.querySelector('summary>b'),text=hide?'':(t.dataset.note?t.dataset.note+' · ':'')+foldTotal(t),sig=LANG+text;
    if(d.dataset.sig!==sig){d.dataset.sig=sig;label.textContent=tr('عرض الجدول');total.textContent=text}
  });
}
Object.assign(EN,{"عدد الصفوف":"Rows","عرض الجدول":"Show table"});
let foldTimer=null;
new MutationObserver(()=>{if(!foldTimer)foldTimer=setTimeout(()=>{foldTimer=null;foldTables()},150)}).observe(document.getElementById('app'),{childList:true,subtree:true,attributes:true,attributeFilter:['style','hidden']});
foldTables();
