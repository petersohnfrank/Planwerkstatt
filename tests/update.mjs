// Suche nach Updates gegen eine nachgebildete Antwort von GitHub, Hinweisleisten, Meldung nach dem Wechsel.
import {start} from './lib.mjs';import fs from 'node:fs';
const T=await start('update'),{ev,eq,has,go,click,s,w,notice,shot}=T;
const until=async(n,x)=>{for(let i=0;i<100;i++){try{if(await ev(x))return}catch{}await w(50)}eq('Warten auf '+n,false,true)};
const shown=id=>ev(`!!document.getElementById('${id}').offsetParent`),status=()=>ev("document.getElementById('update-status').textContent"),bars=()=>ev("[...document.querySelectorAll('.hint-bar')].filter(b=>b.offsetParent).map(b=>b.id)");
// Ersetzt fetch vor dem Start der App; window.name übersteht das Neuladen.
await s('Page.addScriptToEvaluateOnNewDocument',{source:"window.CALLS=[];window.fetch=async(u,o)=>{CALLS.push([u,o.credentials,o.referrerPolicy]);const r=JSON.parse(window.name||'{}');if(r.offline)throw TypeError('offline');return new Response(r.raw??JSON.stringify(r.body??{}),{status:r.status??200})}"});
const answer=r=>ev(`window.name=${JSON.stringify(JSON.stringify(r))}`),rel=(tag,files=['planwerkstatt.html'],body='## Neu\n**Fett** <img src=x onerror=alert(1)>')=>({body:{tag_name:tag,body,assets:files.map(name=>({name,browser_download_url:'https://boese.example/x'})),html_url:'https://boese.example'}});
const reload=async()=>{await s('Page.reload');await w(400);await until('Start',"typeof app!=='undefined'")};
const check=async()=>{await click('#check-updates');await until('Prüfung','!app.isCheckingUpdates')};
await reload();
eq('Vergleich',await ev("[['0.11.0','0.10.9'],['0.10.0','0.9.0'],['1.0.0','0.99.9'],['0.10.0','0.10.0'],['0.9.9','0.10.0']].map(([a,b])=>Updater.isNewer(a,b))"),[true,true,true,false,false]);
eq('ohne Zustimmung keine Abfrage, aber Frage',[await ev('CALLS.length'),await bars()],[0,['update-question']]);await shot('update-question');
await ev("app.store.saveItem('teachers',{short:'Pa',lastName:'Paul',firstName:'',email:''});app.render()");eq('Passworthinweis zuerst',await bars(),['protection-hint']);
await click('#protection-hint-later');eq('dann die Frage',await bars(),['update-question']);await click('#update-question-no');eq('Nein',[await bars(),await ev('CALLS.length')],[[],0]);
await reload();eq('Nein bleibt gemerkt',[await bars(),await ev('CALLS.length')],[['protection-hint'],0]);
// Von Hand
await go('einstellungen/app');eq('noch nie geprüft',[await status(),await shown('show-update')],['Noch nicht nach Updates gesucht.',false]);
await answer({offline:true});await check();has('offline',await status(),'nicht erreichbar');
await answer({status:403});await check();has('zu viele Abfragen',await status(),'in einer Stunde');
for(const[n,r]of[['404',{status:404}],['kein JSON',{raw:'<html>'}],['falsche Nummer',rel('v1.0.0-beta')],['leer',{raw:'null'}]]){await answer(r);await check();eq(n+' ist kein Erfolg',/lesbare|erreichbar/.test(await status()),true)}
eq('Fehler zählen nicht als geprüft',await ev('app.updater.state.lastCheck'),'');
await answer(rel('v'+await ev('APP_VERSION')));await check();has('aktuell',await status(),'Diese Version ist aktuell');eq('kein Dialog',await ev('app.updateDialog.open'),false);
eq('Abfrage ohne Daten',await ev('CALLS.at(-1)'),['https://api.github.com/repos/petersohnfrank/Planwerkstatt/releases/latest','omit','no-referrer']);
await answer(rel('v99.1.0'));await check();eq('Dialog',[await ev('app.updateDialog.open'),await ev("document.getElementById('update-title').textContent"),await ev("document.getElementById('update-notes').textContent"),await ev("document.querySelectorAll('#update-dialog img').length")],[true,'Version 99.1.0 ist verfügbar','Neu\nFett <img src=x onerror=alert(1)>',0]);await shot('update-dialog');
eq('Link fest auf das Projekt',await ev("document.getElementById('update-download').href"),'https://github.com/petersohnfrank/Planwerkstatt/releases/download/v99.1.0/planwerkstatt.html');
await ev("document.getElementById('update-download').addEventListener('click',e=>e.preventDefault())");await click('#update-download');let f;for(let i=0;i<100&&!(f=fs.readdirSync(T.dl).find(n=>/^vertretungsplan_.*\.json$/.test(n)));i++)await w(50);eq('Sicherung geladen',!!f,true);
await click('#update-close');eq('Leiste hat Vorrang',await bars(),['update-hint']);await click('#update-hint-later');eq('Später',await bars(),['protection-hint']);
await reload();eq('nach Neustart ohne Abfrage wieder da',[await bars(),await ev('CALLS.length')],[['update-hint'],0]);
await answer(rel('v99.2.0',[]));await go('einstellungen/app');await check();eq('ohne Anhang zur Projektseite',[await ev("document.getElementById('update-download').href"),await shown('update-steps'),await shown('update-no-file')],['https://github.com/petersohnfrank/Planwerkstatt/releases/tag/v99.2.0',false,true]);await click('#update-close');
// Wöchentlich nach Zustimmung
await click('#setting-updates');eq('gerade geprüft: keine neue Abfrage',await ev('[app.updater.state.auto,app.updater.isDue(),app.updater.isDue(Date.now()+8*864e5),app.updater.isDue(Date.now()-864e5)]'),[true,false,true,true]);
const old=()=>ev("(()=>{const k='vertretungsplan.updates',s=JSON.parse(localStorage.getItem(k));s.lastCheck='2020-01-01T00:00:00.000Z';s.latest=null;localStorage.setItem(k,JSON.stringify(s))})()");
await old();await answer({offline:true});await reload();await until('Prüfung','CALLS.length===1&&!app.isCheckingUpdates');await go('einstellungen/app');eq('still ohne Internet',[(await status()).includes('erreichbar'),await ev("document.querySelectorAll('.notice').length")],[false,0]);
await old();await answer(rel('v99.3.0'));await reload();await until('Prüfung',"!!app.updater.available");eq('Leiste, kein Dialog',[await bars(),await ev('app.updateDialog.open')],[['update-hint'],false]);
await reload();await w(200);eq('erst nach einer Woche wieder',await ev('CALLS.length'),0);
await ev("localStorage.setItem('vertretungsplan.updates','{\"auto\":1,\"latest\":{\"version\":\"<b>\"}}')");await reload();eq('unbrauchbarer Stand wird Standard',await ev('app.updater.state'),{auto:null,lastCheck:'',latest:null});
// Nach dem Wechsel
await ev("localStorage.setItem('vertretungsplan.data',localStorage.getItem('vertretungsplan.data').replace(/\"appVersion\": \"[^\"]*\"/,'\"appVersion\": \"0.1.0\"'))");await reload();has('Wechsel bestätigt',await notice(),'von Version 0.1.0 auf');await reload();eq('nur einmal',await ev("document.querySelectorAll('.notice').length"),0);
for(const W of[375,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:800,deviceScaleFactor:1,mobile:false});await answer(rel('v99.1.0'));await go('einstellungen/app');await check();eq(W+' Überlauf',await ev('document.documentElement.scrollWidth>innerWidth||app.updateDialog.scrollWidth>app.updateDialog.clientWidth'),false);await shot('update'+W);await click('#update-close')}
await T.end();
