import {start} from './lib.mjs';import fs from 'node:fs';
const T=await start('ribbon'),{ev,eq,has,go,click,key,w,s,shot,notice}=T;
const size=(W,H=900)=>s('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false});
const seen=()=>ev("[...document.querySelectorAll('#ribbon .btn')].filter(b=>b.offsetParent).map(b=>b.id)");
const main=()=>ev("[...document.querySelectorAll('#ribbon .btn-primary')].filter(b=>b.offsetParent).map(b=>b.id)");
await size(1440);
eq('Reiter',await ev("[...document.querySelectorAll('.app-nav a')].map(a=>a.textContent)"),['Vertretungen','Fehlzeiten','Stammdaten','Export & Log','Einstellungen']);
const F=['open-file','save-file'];
for(const[v,ids,m]of[['plan',['add-absence','add-entry','open-notify','print-plan','export-csv','upload-sph','open-sph','unlock-sph'],['add-entry']],['fehlzeiten',['add-absence','add-entry'],['add-absence']],['stammdaten',['import-master'],[]],['stammdaten/lehrkraefte',['add-item','import-csv','import-master'],['add-item']],['stammdaten/klassen',['add-item','import-master'],['add-item']],['export',['print-plan','export-csv','upload-sph','open-sph','unlock-sph'],['upload-sph']],['einstellungen',['check-updates'],[]]]){await go(v);eq(v,await seen(),[...F,...ids]);eq(v+' hervorgehoben',await main(),m);eq(v+' keine leere Gruppe',await ev("[...document.querySelectorAll('.ribbon-group')].filter(g=>g.offsetParent&&![...g.querySelectorAll('.btn')].some(b=>b.offsetParent)).length"),0)}
await go('stammdaten/klassen');eq('Beschriftung je Bereich',await ev("document.getElementById('add-item').textContent"),'Klasse hinzufügen');await click('#add-item');eq('Formular',await ev("app.editDialog.open&&document.getElementById('edit-title').textContent"),'Klasse hinzufügen');await click('#edit-cancel');
// Portal: neuer Tab, Schulnummer nur wenn vorhanden
const link=()=>ev("(()=>{const a=document.getElementById('open-sph');return[a.href,a.target,a.rel]})()");
await go('plan');eq('Portal',await link(),['https://start.schulportal.hessen.de/','_blank','noopener noreferrer']);await ev("app.store.updateSchool('number','0000');app.render()");eq('Portal mit Schule',(await link())[0],'https://start.schulportal.hessen.de/?i=0000');
// Fehlzeit aus „Vertretungen“: Ansicht bleibt, Meldung bestätigt
await click('#add-absence');await ev("(()=>{const e=app.absenceForm.elements;e.name.value='Pa';e.from.value=e.to.value='2099-01-12'})()");await click('#absence-dialog [type=submit]');eq('gespeichert, Ansicht bleibt',await ev('[app.store.data.absences.length,app.activeView,document.activeElement.id]'),[1,'plan','add-absence']);has('Meldung',await notice(),'Lehrkraft Pa');await click('.notice .btn');eq('Fehlzeiten ansehen',await ev('app.activeView'),'fehlzeiten');
await click('#add-entry');eq('Vertretung aus Fehlzeiten',await ev("app.entryDialog.open&&document.getElementById('entry-title').textContent"),'Vertretung hinzufügen');await click('#entry-cancel');
// CSV aus „Vertretungen“ nimmt den angezeigten Zeitraum, nicht die Spaltenfilter
await go('plan');await ev(`(()=>{for(let i=0;i<21;i++)app.store.saveEntry({...Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,''])),date:'2099-01-'+(12+i%3),period:''+(1+i%8),class:i%2?'5a':'6b',teacher:'Pa',substitute:'Li',subject:'Deu',room:'R'+i,kind:'Vertretung'});app.notices.replaceChildren();app.planFrom.value=app.planTo.value='2099-01-12';app.columnFilters.class='5a';app.render()})()`);
await click('#export-csv');has('CSV Zeitraum',await notice(),'Zeitraum: 12.01.2099. Einträge: 7');has('CSV ohne Spaltenfilter',await notice(),'Filter der Tabelle gelten für die CSV-Datei nicht');
let f;for(let i=0;i<100&&!(f=fs.readdirSync(T.dl).find(n=>n.endsWith('.csv')));i++)await w(50);eq('Datei',f,'vertretungsplan_sph_ab_2099-01-12_bis_2099-01-12.csv');
// Kopf bleibt beim Scrollen stehen, Meldungen liegen darunter; bei niedrigem Fenster scrollt er mit
await ev("app.clearFilters();app.render();window.scrollTo(0,400)");await w();eq('steht oben',await ev("[scrollY>200,document.querySelector('.app-header').getBoundingClientRect().top]"),[true,0]);eq('Meldung unter dem Kopf',await ev("document.querySelector('.notice').getBoundingClientRect().top>=document.querySelector('.app-header').offsetHeight"),true);await shot('ribbon-scroll');
await size(1440,350);await w();eq('niedriges Fenster',await ev("document.querySelector('.app-header').classList.contains('is-sticky')"),false);
await ev("window.scrollTo(0,0);app.notices.replaceChildren();document.getElementById('protection-hint-later').click();document.getElementById('update-question-no').click()");
for(const[W,th]of[[1440,'light'],[1440,'dark'],[1024,'light'],[768,'light'],[375,'light']]){await size(W);await ev(`app.store.setTheme('${th}');app.applyTheme()`);for(const v of['plan','fehlzeiten','stammdaten/lerngruppen','export','einstellungen']){await go(v);eq(`${W} ${v} Ueberlauf`,await ev('document.documentElement.scrollWidth>innerWidth'),false);if(v==='plan')console.log('Kopf',W,await ev("document.querySelector('.app-header').offsetHeight"));if(v==='plan')await shot(`ribbon-${W}-${th}`)}}
await T.end();
