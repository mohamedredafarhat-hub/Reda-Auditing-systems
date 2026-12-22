// Usage: node tests/smoke_test.js <folder with P_L_Data_Base.xlsx, Account_details.xlsx, Budget_P_L_Data_Base.xlsx> [fb-workbook.xlsx]
const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),path=require('path');
const dir=process.argv[2]||'.',fbFile=process.argv[3];
const html=fs.readFileSync(path.join(__dirname,'..','..','hotel_pl_dashboard.html'),'utf8');
const errs=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(e.message));
const dom=new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g,''),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://x.test/',virtualConsole:vc}),w=dom.window;
w.XLSX=require('xlsx');w.__ch={};w.Chart=function(c,cfg){w.__ch[c.id||'?']=cfg;this.update=()=>{};this.destroy=()=>{}};w.Chart.defaults={};w.scrollTo=()=>{};w.matchMedia=()=>({matches:false});
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
try{w.eval(js.replace(/^const /gm,'var ').replace(/^let /gm,'var '))}catch(e){errs.push('EVAL '+e.stack)}
const mk=p=>({name:path.basename(p),size:1,arrayBuffer:async()=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}});
const d=w.document,$=s=>d.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms)),AR=/[\u0600-\u06FF]/;
const go=async pg=>{$('.nav [data-go='+pg+']').click();await sleep(100)};
const left=()=>{const o=[],t=d.createTreeWalker(d.body,4);let n;while(n=t.nextNode()){if(/^(SCRIPT|STYLE|BDI)$/.test(n.parentNode.nodeName))continue;if(AR.test(n.nodeValue)&&n.nodeValue.trim()!=='عربي')o.push(n.nodeValue.trim())}return o};
(async()=>{try{
  const files=['P_L_Data_Base.xlsx','Account_details.xlsx','Budget_P_L_Data_Base.xlsx'].map(f=>mk(path.join(dir,f)));if(fbFile)files.push(mk(fbFile));
  await w.load(files);await sleep(100);$('#m').value=0;$('#m').dispatchEvent(new w.Event('change'));await sleep(80);
  console.log('status:',$('#st').textContent.slice(0,200));
  console.log([...d.querySelectorAll('#kp .card')].slice(0,5).map(c=>c.textContent.replace(/\s+/g,' ').trim().slice(0,90)).join('\n'));
  const pages=[...new Set([...d.querySelectorAll('.nav [data-go]')].map(b=>b.dataset.go))];
  for(const p of pages)await go(p);
  $('[data-lang=en]').click();await sleep(150);for(const p of pages)await go(p);
  for(const p of pages){await go(p)}
  const l=left();console.log('English mode: untranslated Arabic strings =',l.length,l.slice(0,5));
}catch(e){errs.push('TEST '+e.stack)}
console.log('script errors:',errs.length?errs.join('\n').slice(0,800):'none');})();
