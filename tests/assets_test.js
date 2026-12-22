// Usage: node tests/assets_test.js <Assets.xlsx>   (needs: npm i jsdom xlsx@0.18.5)
const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','..','hotel_pl_dashboard.html'),'utf8');
const errs=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(e.message));
const dom=new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g,''),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://x.test/',virtualConsole:vc}),w=dom.window;
w.XLSX=require('xlsx');w.Chart=function(){this.destroy=()=>{}};w.Chart.defaults={};w.scrollTo=()=>{};w.matchMedia=()=>({matches:false});
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
try{w.eval(js.replace(/^const /gm,'var ').replace(/^let /gm,'var '))}catch(e){errs.push('EVAL '+e.stack)}
const d=w.document,$=s=>d.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms)),AR=/[\u0600-\u06FF]/;
const txt=s=>[...d.querySelectorAll(s)].map(e=>e.textContent.replace(/\s+/g,' ').trim());
const left=()=>{const o=[],t=d.createTreeWalker(d.body,4);let n;while(n=t.nextNode()){if(/^(SCRIPT|STYLE|BDI|TD|OPTION|B)$/.test(n.parentNode.nodeName)||/as-opt|as-sel/.test(n.parentNode.className+n.parentNode.id))continue;if(AR.test(n.nodeValue)&&n.nodeValue.trim()!=='عربي')o.push(n.nodeValue.trim())}return o};
(async()=>{try{
  const p=process.argv[2],b=fs.readFileSync(p);
  await w.load([{name:path.basename(p),size:1,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}]);await sleep(100);
  console.log('status:',$('#st').textContent.slice(0,160),'| page:',$('#pg-assets').style.display);
  console.log('note:',txt('#as-note')[0]);console.log('KPI:',txt('#as-kpi .card').join(' | '));
  console.log('floors:',txt('#as-floor tbody tr').slice(0,3).join(' // '));console.log('top places:',txt('#as-topp tbody tr')[0],'| top items:',txt('#as-topi tbody tr')[0]);
  const inp=$('#as-item');inp.value='كرسي حفلات';inp.dispatchEvent(new w.Event('input'));
  console.log('typed "كرسي حفلات" ->',d.querySelectorAll('#as-item-l [data-c]').length,'options; first:',txt('#as-item-l [data-c]')[0]);
  inp.value='1050014';inp.dispatchEvent(new w.Event('input'));console.log('by code 1050014 ->',txt('#as-item-l [data-c]')[0]);
  d.querySelector('#as-item-l [data-c]').dispatchEvent(new w.MouseEvent('mousedown',{bubbles:true,cancelable:true}));await sleep(30);
  console.log('selected:',$('#as-sel-h').textContent,'|',$('#as-sel-n').textContent,'| form:',$('#as-form').style.display);
  console.log('places holding:',txt('#as-sel-t tbody tr').slice(0,3).join(' // '));
  const pin=$('#as-place');pin.value='حمام سباحه';pin.dispatchEvent(new w.Event('input'));console.log('place approx "حمام سباحه" ->',txt('#as-place-l [data-c]').slice(0,2).join(' // '));
  const t2=async(a,b)=>{$('#as-clear').click();$('#as-item').value=a;$('#as-item').dispatchEvent(new w.Event('input'));$('#as-place').value=b;$('#as-place').dispatchEvent(new w.Event('input'));await sleep(30)};
  await t2('كرسي','');console.log('type "كرسي" only ->',$('#as-sel-h').textContent,'|',$('#as-sel-n').textContent,'| rows',d.querySelectorAll('#as-sel-t tbody tr').length,'|',txt('#as-sel-t tbody tr')[0]);
  await t2('','مطبخ');console.log('place text "مطبخ" only ->',$('#as-sel-n').textContent,'| rows',d.querySelectorAll('#as-sel-t tbody tr').length);
  await t2('كرسي','مطبخ');console.log('both ->',$('#as-sel-n').textContent,'| first:',txt('#as-sel-t tbody tr')[0]);
  await t2('كرسي حفلات','');d.querySelector('#as-item-l [data-c]').dispatchEvent(new w.MouseEvent('mousedown',{bubbles:true,cancelable:true}));await sleep(30);
  await t2('كرسي','');$('#as-item').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await sleep(30);
  console.log('after Enter: heading',$('#as-sel-h').textContent,'| rows',d.querySelectorAll('#as-sel-t tbody tr').length,'| list closed:',$('#as-item-l').style.display==='none');
  console.log('report:',txt('#as-rep-n')[0],'| rows',d.querySelectorAll('#as-rep tbody tr').length,'|',txt('#as-rep tbody tr')[0].slice(0,140));
  $('#as-rep-dl').click();await sleep(30);console.log('report download msg:',$('#as-rep-msg').textContent);
  await t2('كرسي حفلات','');d.querySelector('#as-item-l [data-c]').dispatchEvent(new w.MouseEvent('mousedown',{bubbles:true,cancelable:true}));await sleep(30);
  // transfer
  const from=$('#as-from'),have=+from.options[0].textContent.split('—').pop();const fromV=from.value,toOpts=[...$('#as-to').options].map(o=>o.value);
  console.log('from options',from.options.length,'| to options',toOpts.length,'| to excludes from:',!toOpts.includes(fromV));
  $('#as-to').value=toOpts[0];$('#as-qty').value=5;$('#as-go').click();await sleep(60);
  console.log('after transfer msg:',$('#as-msg').textContent,'| log rows:',d.querySelectorAll('#as-log tbody tr').length,'|',txt('#as-log tbody tr')[0]);
  console.log('item places now:',txt('#as-sel-t tbody tr').slice(0,3).join(' // '));
  $('#as-qty').value=99999;$('#as-go').click();await sleep(30);console.log('too many qty msg:',$('#as-msg').textContent);
  $('#as-dl').click();await sleep(30);console.log('download msg:',$('#as-dl-msg').textContent);
  $('#as-clear').click();await sleep(30);
  d.querySelector('#as-topp tbody tr').click();await sleep(30);console.log('click top place ->',$('#as-sel-h').textContent,'| items',d.querySelectorAll('#as-sel-t tbody tr').length);
  $('[data-lang=en]').click();await sleep(150);const l=left();console.log('English untranslated:',l.length,l.slice(0,8));
  console.log('neg rows:',d.querySelectorAll('#as-neg tbody tr').length,txt('#as-neg tbody tr')[0]);console.log('EN sel:',$('#as-sel-h').textContent,'|',txt('#as-kpi .card')[0]);
}catch(e){errs.push('TEST '+e.stack)}
console.log('script errors:',errs.length?errs.join('\n').slice(0,1200):'none');})();
