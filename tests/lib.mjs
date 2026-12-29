import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
// Gemeinsame Testhilfe: steuert Chrome oder Edge ohne Fenster und ohne Zusatzpakete.
export const S=(process.argv[2]??fs.mkdtempSync(path.join(os.tmpdir(),'vertretungsplan-test-'))).replaceAll('\\','/');
const PAGE=new URL('../planwerkstatt.html',import.meta.url).href;
const {ProgramFiles='',LOCALAPPDATA=''}=process.env,x86=process.env['ProgramFiles(x86)']??'';
const BROWSER=[process.env.CHROME_PATH,...[ProgramFiles,x86,LOCALAPPDATA].map(d=>d+'/Google/Chrome/Application/chrome.exe'),...[x86,ProgramFiles].map(d=>d+'/Microsoft/Edge/Application/msedge.exe')].find(p=>p&&fs.existsSync(p));
if(!BROWSER)throw Error('Chrome oder Edge nicht gefunden. Pfad über die Umgebungsvariable CHROME_PATH angeben.');
export async function start(tag){const dl=`${S}/dl-${tag}-${Date.now()}`;fs.mkdirSync(dl);
const c=spawn(BROWSER,['--headless=new','--remote-debugging-port=0','--no-first-run',`--user-data-dir=${S}/prof-${tag}-${Date.now()}`,'about:blank']);
process.on('exit',()=>c.kill());setTimeout(()=>{console.log('FAIL Zeitlimit von 50 Sekunden erreicht');process.exit(1)},50000).unref();
const base=await new Promise(r=>{let b='';c.stderr.on('data',d=>{b+=d;const m=b.match(/ws:\/\/([^/]+)\//);m&&r(m[1])})});
const t=(await(await fetch(`http://${base}/json`)).json()).find(x=>x.type=='page');
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0,fail=0;const P={},issues=[],reqs=new Set();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)P[m.id](m.result??m);else if(['Runtime.exceptionThrown','Runtime.consoleAPICalled','Log.entryAdded'].includes(m.method))issues.push(JSON.stringify(m.params).slice(0,400));else if(m.method=='Network.requestWillBeSent')reqs.add(m.params.request.url)};
const s=(method,params={})=>new Promise(r=>{P[++id]=r;ws.send(JSON.stringify({id,method,params}))});
const w=(ms=120)=>new Promise(r=>setTimeout(r,ms));
const ev=async x=>{const r=await s('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(x+' -> '+(r.exceptionDetails.exception?.description??r.exceptionDetails.text));return r.result.value};
for(const d of['Page','Runtime','Log','Network','DOM'])await s(d+'.enable');
await s('Emulation.setFocusEmulationEnabled',{enabled:true});await s('Page.setInterceptFileChooserDialog',{enabled:true});
await s('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dl.replaceAll('/','\\')});
await s('Page.navigate',{url:PAGE});for(let i=0;i<100;i++){await w(100);if(await ev("typeof app!=='undefined'&&document.readyState==='complete'"))break}if(tag!=='week')await ev("getSchoolWeekEnd=()=>'';app.clearFilters();app.render()");
const eq=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)fail++;console.log(ok?'ok  ':'FAIL',n,ok?'':JSON.stringify(a)+' != '+JSON.stringify(b))};
const has=(n,a,b)=>{const ok=String(a).includes(b);if(!ok)fail++;console.log(ok?'ok  ':'FAIL',n,ok?'':a)};
const go=async h=>{await ev(`location.hash='${h}'`);await w()};
// Wartet, bis die Seite ausstehende Ereignisse verarbeitet und neu gezeichnet hat; auch unter Last.
const settle=()=>Promise.race([s('Runtime.evaluate',{expression:"new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,20))))",awaitPromise:true}),w(3000)]);
const click=async q=>{await ev(`document.querySelector(${JSON.stringify(q)}).click()`);await w();await settle()};
const file=async(q,name,content)=>{const p=`${dl}/${name}`;fs.writeFileSync(p,content);await ev("app.notices.querySelector('.notice')?.setAttribute('data-alt','')");await click(q);const r=await s('Runtime.evaluate',{expression:"document.getElementById('file-input')"});await s('DOM.setFileInputFiles',{files:[p.replaceAll('/','\\')],objectId:r.result.objectId});
// Jede Datei führt zu einer Rückfrage oder einer neuen Meldung.
for(let i=0;i<200&&!await ev("app.confirmDialog.open||app.importDialog.open||app.eventImportDialog.open||!!app.notices.querySelector('.notice:not([data-alt])')");i++)await w(50);await w()};
const notice=()=>ev("document.querySelector('.notice span')?.textContent");
const key=async(k,code,mod=0)=>{await s('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:k.length==1?'Key'+k.toUpperCase():k,windowsVirtualKeyCode:code,modifiers:mod,...(k=='Enter'?{text:'\r'}:{})});await s('Input.dispatchKeyEvent',{type:'keyUp',key:k,windowsVirtualKeyCode:code,modifiers:mod});await w();await settle()};
const type=async t=>{await s('Input.insertText',{text:t})};
const shot=async n=>{const r=await s('Page.captureScreenshot');fs.writeFileSync(`${S}/${n}.png`,Buffer.from(r.data,'base64'))};
const end=async(expected)=>{eq('keine Konsolenfehler',issues.filter(i=>!expected?.test(i)),[]);console.log('Requests ausser file/blob/data:',[...reqs].filter(u=>!/^(file|blob|data):/.test(u)));console.log(tag,'Fehler:',fail);await Promise.race([s('Browser.close'),new Promise(r=>ws.onclose=r)]);process.exit(fail?1:0)};
return{dl,s,w,ev,eq,has,go,click,file,notice,key,type,shot,end}}
