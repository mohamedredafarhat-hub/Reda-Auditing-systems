// Usage: node tests/salaries_test.js <Salaries.xlsx>   (needs: npm i jsdom xlsx@0.18.5)
const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','..','hotel_pl_dashboard.html'),'utf8');
const errs=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(e.message));
const dom=new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g,''),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://x.test/',virtualConsole:vc}),w=dom.window;
w.XLSX=require('xlsx');w.__ch={};w.Chart=function(c,cfg){w.__ch[c.id||'?']=cfg;this.update=()=>{};this.destroy=()=>{}};w.Chart.defaults={};w.scrollTo=()=>{};w.matchMedia=()=>({matches:false});
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
try{w.eval(js.replace(/^const /gm,'var ').replace(/^let /gm,'var '))}catch(e){errs.push('EVAL '+e.stack)}
const mk=p=>({name:path.basename(p),size:1,arrayBuffer:async()=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}});
const d=w.document,$=s=>d.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms)),AR=/[\u0600-\u06FF]/;
const txt=s=>[...d.querySelectorAll(s)].map(e=>e.textContent.replace(/\s+/g,' ').trim());
const left=()=>{const o=[],t=d.createTreeWalker(d.body,4);let n;while(n=t.nextNode()){if(/^(SCRIPT|STYLE|BDI)$/.test(n.parentNode.nodeName))continue;if(AR.test(n.nodeValue)&&n.nodeValue.trim()!=='عربي')o.push(n.nodeValue.trim())}return o};
const sel=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new w.Event('change'));};
(async()=>{try{
  await w.load([mk(process.argv[2])]);await sleep(100);
  console.log('status:',$('#st').textContent.slice(0,200));
  console.log('badge ok:',$('#b-sal').classList.contains('ok'),'| months:',w.SAL.months.length,'| employees:',Object.keys(w.SAL.emp).length,'| rows:',w.SAL.rows.length,'| joiners:',w.SAL.J.length,'| leavers:',w.SAL.L.length,'| transfers:',w.SAL.T.length,'| aliased:',w.SAL.aliased);
  console.log('page visible:',$('#pg-salaries').style.display);
  console.log('KPI:\n '+txt('#sl-kpi .card').map(x=>x.slice(0,110)).join('\n '));
  console.log('months table rows:',d.querySelectorAll('#sl-month tbody tr').length,'| first:',txt('#sl-month tbody tr')[0].slice(0,120));
  console.log('last/total:',txt('#sl-month tbody tr').slice(-1)[0].slice(0,140));
  console.log('growth rows:',d.querySelectorAll('#sl-growth tbody tr').length,'|',txt('#sl-growth tbody tr')[0].slice(0,200));
  console.log('growth total:',txt('#sl-growth tbody tr').slice(-1)[0].slice(0,200));
  console.log('insights:\n '+txt('#sl-insights .fb-insight').map(x=>x.slice(0,200)).join('\n '));
  console.log('J/L kpi:',txt('#sl-jl-kpi .card').join(' | '));
  console.log('join rows:',d.querySelectorAll('#sl-join tbody tr').length,'| leave rows:',d.querySelectorAll('#sl-leave tbody tr').length,'| trf rows:',d.querySelectorAll('#sl-trf tbody tr').length);
  console.log('findings chips:',txt('#sl-fsum button').join(' | '));
  console.log('basic:',txt('#sl-bas-note')[0].slice(0,140),'|',txt('#sl-bas tbody tr')[0]);console.log('titles:',txt('#sl-ttl tbody tr').length,txt('#sl-ttl tbody tr')[0]);console.log('checks:',txt('#sl-chk-note')[0],'|',txt('#sl-chk tbody tr').map(x=>x.slice(0,90)).join(' // '));console.log('rec (no P&L):',txt('#sl-rec-note')[0].slice(0,90));
  // interactions
  $('[data-sl-group=sec]').click();await sleep(30);console.log('group=sec rows:',d.querySelectorAll('#sl-pivot tbody tr').length,'| heading:',$('#sl-s3-h').textContent);
  $('[data-sl-metric=avg]').click();await sleep(30);console.log('metric=avg first row:',txt('#sl-pivot tbody tr')[0].slice(0,140));
  $('[data-sl-emp=down]').click();await sleep(30);console.log('emp down:',$('#sl-emp-note').textContent,'|',txt('#sl-emp tbody tr')[0]?.slice(0,160));
  $('[data-sl-emp=up]').click();await sleep(30);console.log('emp up top:',txt('#sl-emp tbody tr')[0]?.slice(0,200));
  sel('#sl-pl','F&B');console.log('filter P&L=F&B -> dep options:',[...d.querySelectorAll('#sl-dep option')].map(o=>o.value).join(','),'| sec options:',d.querySelectorAll('#sl-sec option').length,'| headcount rows',txt('#sl-month tbody tr')[0].slice(0,60));
  sel('#sl-from',String(w.SAL.months[3]));console.log('from=Apr -> month rows:',d.querySelectorAll('#sl-month tbody tr').length-1);
  sel('#sl-from',String(w.SAL.months[0]));sel('#sl-pl','');
  const en0=[...d.querySelectorAll('#sl-en option')].find(o=>/hossam/i.test(o.textContent));sel('#sl-en',en0.value);
  console.log('pick name ->code synced:',$('#sl-ec').value===en0.value,'| detail:',$('#sl-edet').style.display,$('#sl-edet-h').textContent,'| month rows:',d.querySelectorAll('#sl-month tbody tr').length-1);
  sel('#sl-ec','');console.log('clear code -> name reset:',$('#sl-en').value===''||$('#sl-en').value==='');
  const all=d.querySelectorAll('#sl-en option').length;sel('#sl-pl','Rooms');const rooms=d.querySelectorAll('#sl-en option').length;sel('#sl-sec',d.querySelectorAll('#sl-sec option')[1].value);
  console.log('name list: all',all,'| Rooms',rooms,'| +section',d.querySelectorAll('#sl-en option').length,'| code list same size:',d.querySelectorAll('#sl-ec option').length===d.querySelectorAll('#sl-en option').length);
  $('#sl-reset').click();await sleep(50);console.log('after reset: name list',d.querySelectorAll('#sl-en option').length,'detail:',$('#sl-edet').style.display);
  $('[data-sl-ftype=neg]').click();await sleep(30);console.log('negative net rows:',d.querySelectorAll('#sl-find tbody tr').length);
  $('[data-sl-ftype=""]').click();
  $('[data-lang=en]').click();await sleep(200);
  $('[data-sl-metric=gross]').click();await sleep(30);
  const l=left();console.log('English mode: untranslated Arabic strings =',l.length,l.slice(0,12));
  console.log('EN sample:',txt('#sl-kpi .card')[0].slice(0,140),'|',$('#sl-note').textContent.slice(0,120));
  console.log('EN tables head:',txt('#sl-growth thead th').join(' / ').slice(0,300));
  $('[data-lang=ar]').click();await sleep(100);
  $('[data-go=overview]').click();await sleep(50);$('[data-go=salaries]').click();await sleep(50);
  console.log('charts built:',Object.keys(w.__ch).join(','));
}catch(e){errs.push('TEST '+e.stack)}
console.log('script errors:',errs.length?errs.join('\n').slice(0,1500):'none');})();
