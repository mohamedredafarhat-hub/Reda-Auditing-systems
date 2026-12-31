// "Print / PDF" button above every table, chart and department list. Prints only that item.
const PX_SEL='#app table,#app canvas,#sl-gdepts,#sl-jl-depts';
const pxHost=el=>el.matches('table,canvas')?el.closest('.sc,.cv')||el:el;
function pxLabel(){return LANG==='en'?'🖨️ Print / PDF':'🖨️ طباعة / PDF'}
function pxAdd(){
  document.querySelectorAll(PX_SEL).forEach(el=>{
    if(el.closest('.bs-detail')||el.closest('#av-out'))return;
    const host=pxHost(el),prev=host.previousElementSibling;
    if(prev&&prev.classList.contains('px-bar')){const b=prev.firstChild;if(b.textContent!==pxLabel())b.textContent=pxLabel();return}
    const bar=document.createElement('div');bar.className='px-bar no-print';
    const b=document.createElement('button');b.type='button';b.textContent=pxLabel();
    b.addEventListener('click',()=>pxPrint(host));bar.append(b);
    // Inside a side-by-side layout, keep the button and its item in one cell
    const par=host.parentElement;
    if(par.matches('.two,.grid')||/grid|flex/.test(getComputedStyle(par).display)){
      const w=document.createElement('div');w.className='px-wrap';host.before(w);w.append(bar,host);
    }else host.before(bar);
  });
}
function pxTitle(host){
  for(let n=host;n&&n.id!=='app';n=n.parentElement){
    for(let p=n.previousElementSibling;p;p=p.previousElementSibling){
      const h=p.matches('h1,h2,h3,h4')?p:p.querySelector('h1,h2,h3,h4');if(h)return h.textContent.trim();
    }
  }
  return document.title;
}
function pxFilters(){
  return [...document.querySelectorAll('label')].filter(l=>l.querySelector('select')&&l.getClientRects().length).map(l=>{
    const s=l.querySelector('select'),o=s.options[s.selectedIndex];
    const name=[...l.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
    return o?`${name}: ${o.textContent}`:'';
  }).filter(Boolean).join(' | ');
}
function pxDone(){document.body.classList.remove('px-on');const a=document.getElementById('px-area');if(a)a.remove()}
function pxPrint(host){
  pxDone();
  const area=document.createElement('div');area.id='px-area';
  const h=document.createElement('h2');h.textContent=pxTitle(host);
  const f=document.createElement('div');f.className='sm';f.textContent=[pxFilters(),new Date().toLocaleDateString('en-GB')].filter(Boolean).join(' | ');
  const copy=host.cloneNode(true),from=host.matches('canvas')?[host]:host.querySelectorAll('canvas');
  const to=copy.matches('canvas')?[copy]:copy.querySelectorAll('canvas');
  let out=copy;
  from.forEach((c,i)=>{
    const t=document.createElement('canvas');t.width=c.width;t.height=c.height;
    const x=t.getContext('2d');x.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--card').trim()||'#fff';
    x.fillRect(0,0,t.width,t.height);x.drawImage(c,0,0);
    const img=document.createElement('img');img.src=t.toDataURL('image/png');img.className='px-img';
    if(to[i]===out){out=img}else to[i].replaceWith(img);
  });
  if(from.length&&out.classList.contains('cv')){out.removeAttribute('style');out.className=''}
  out.querySelectorAll('.px-bar').forEach(e=>e.remove());
  out.querySelectorAll('details').forEach(d=>d.open=true);
  out.querySelectorAll('.px-skip,.an-pick-c').forEach(e=>e.remove());
  const note=host.querySelector('table[data-note]')?.dataset.note;
  if(note){const n=document.createElement('p');n.textContent=note;out.prepend(n)}
  area.append(h,f,out);document.body.append(area);document.body.classList.add('px-on');
  const img=area.querySelector('img');
  (img&&img.decode?img.decode().catch(()=>{}):Promise.resolve()).then(()=>window.print());
}
window.addEventListener('afterprint',pxDone);
let pxTimer=null;
new MutationObserver(()=>{if(!pxTimer)pxTimer=setTimeout(()=>{pxTimer=null;pxAdd()},200)}).observe(document.getElementById('app'),{childList:true,subtree:true});
pxAdd();
