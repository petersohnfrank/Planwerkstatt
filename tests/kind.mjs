import {start} from './lib.mjs';
const T=await start('kind'),{ev,eq,has,go,click,type,key,w,s,shot,notice,file}=T;
const set=(k,v)=>ev(`(()=>{const i=document.getElementById('entry-${k}');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
const leave=k=>ev(`(()=>{document.getElementById('entry-${k}').focus();document.getElementById('entry-group').focus()})()`);
const btns=k=>ev(`[...document.getElementById('entry-${k}').parentElement.querySelectorAll('.btn')].map(b=>b.title)`);
const adopt=async k=>{await ev(`document.getElementById('entry-${k}').parentElement.querySelector('.btn').click()`);await w()};
const L=(n,k)=>ev(`app.store.data.${n}.map(x=>x.${k})`),opts=()=>ev("[...document.querySelectorAll('#entry-kind-list option')].map(o=>o.value)");
await click('#add-entry');await set('period','1');await set('class','5a, 5b');await leave('class');eq('Klassen angeboten',await btns('class'),['Klasse „5a“ in die Stammdaten übernehmen','Klasse „5b“ in die Stammdaten übernehmen']);await adopt('class');eq('nur 5a',await L('classes','name'),['5a']);
for(const k of['Vertretung','entfall','']){await set('kind',k);await leave('kind');eq('eingebaut: '+k,await btns('kind'),[])}
await ev("document.querySelectorAll('.presets button').forEach(b=>b.click())");await leave('note');await leave('kind');eq('Schnellauswahl ohne Angebot',[await btns('note'),await btns('kind')],[[],[]]);
await set('kind','Exkursion');await leave('kind');await set('note','Treffpunkt: Aula, 8 Uhr');await leave('note');eq('Art und Hinweis angeboten',[await btns('kind'),await btns('note')],[['Art „Exkursion“ in die Stammdaten übernehmen'],['Vorlage „Treffpunkt: Aula, 8 Uhr“ in die Stammdaten übernehmen']]);await shot('kind1');
await adopt('kind');await adopt('note');eq('uebernommen',[await L('kindTemplates','text'),await L('noteTemplates','text')],[['Exkursion'],['Treffpunkt: Aula, 8 Uhr']]);
await set('note','Neu');await leave('note');await ev("document.querySelector('.presets button').click()");eq('Schnellauswahl raeumt Angebot weg',await btns('note'),[]);
await set('kind','Nur einmal');await ev("document.querySelector('#entry-fields details').open=true");await set('classOld','9z');await leave('classOld');await set('note2','Zwei');await leave('note2');eq('auch zweite Felder',[(await btns('classOld')).length,(await btns('note2')).length],[1,1]);
await key('Enter',13);eq('ohne Klick nichts',[await ev('app.store.data.entries[0].kind'),await L('classes','name'),await L('kindTemplates','text'),await L('noteTemplates','text')],['Nur einmal',['5a'],['Exkursion'],['Treffpunkt: Aula, 8 Uhr']]);
await go('stammdaten/arten');has('Erklaerung',await ev('app.masterContent.textContent'),'Schon eingebaut und immer vorgeschlagen: Vertretung, verlegt (von)');await click('#add-item');await type('Projekttag');await key('Enter',13);await shot('kind2');
await go('plan');await click('#add-entry');const o=await opts();eq('Vorschlaege',[o.length,o[0],...o.slice(-2)],[16,'Vertretung','Exkursion','Projekttag']);await click('#entry-cancel');
await go('stammdaten/arten');await click('#master-content [data-delete]');await click('#confirm-ok');eq('Loeschen',await L('kindTemplates','text'),['Projekttag']);
const full=await ev('JSON_Handler.serialize(app.store.data)');const old=JSON.parse(full);eq('in JSON',old.kindTemplates.map(x=>x.text),['Projekttag']);delete old.kindTemplates;
await file('#import-master','alt.json',JSON.stringify(old));await click('#confirm-ok');eq('alte Stammdaten lassen Arten stehen',await L('kindTemplates','text'),['Projekttag']);
await ev(`localStorage.setItem('vertretungsplan.data',${JSON.stringify(JSON.stringify(old))})`);await s('Page.reload');await w(700);eq('alter Stand lesbar',await ev('[app.store.data.entries.length,app.store.data.kindTemplates.length]'),[1,0]);has('leer',await ev('app.masterContent.textContent'),'Noch keine eigenen Arten');
await file('#open-file','neu.json',full);await click('#confirm-ok');eq('neue Datei',await L('kindTemplates','text'),['Projekttag']);
for(const W of[375,768,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});await go('stammdaten/arten');eq(W+' Ueberlauf',await ev('document.documentElement.scrollWidth>innerWidth'),false)}
await T.end();
