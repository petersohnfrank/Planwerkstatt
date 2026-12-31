// Perioden: Kalenderwochen auswählen, Schnellauswahl, Faktor, Anzahl in der Tabelle, Datei.
import {start} from './lib.mjs';
const T=await start('cycles'),{ev,eq,has,go,click,file,shot,s,w}=T;
const C=()=>ev('app.store.data.cycles'),rows=()=>ev("[...document.querySelectorAll('#master-content tbody tr')].map(r=>[...r.cells].slice(1,5).map(c=>c.textContent))");
const val=(k,v)=>ev(`(()=>{const i=document.getElementById('edit-${k}');i.value='${v}';i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
const form=()=>ev("[[...document.querySelectorAll('.week-list input:checked')].map(i=>+i.value.slice(-2)),document.getElementById('edit-factor').value]");
const pick=k=>click(`[data-preset=${k}]`),save=()=>click('#edit-form [type=submit]'),text=()=>ev("document.getElementById('edit-fields').textContent");
// Ohne Schuljahr
await go('stammdaten/perioden');has('Standard genannt',await ev('app.masterContent.textContent'),'wöchentlich, alle Unterrichtswochen, Faktor 1,000');has('leer',await ev('app.masterContent.textContent'),'Noch keine Perioden vorhanden');
await click('#add-item');has('Hinweis aufs Schuljahr',await text(),'zuerst das Schuljahr festlegen');await click('#edit-cancel');
await ev(`(()=>{for(const[k,v]of Object.entries({schoolYearFrom:'2026-08-31',schoolYearTo:'2027-06-25'}))app.store.updateSetting(k,v);app.store.saveItem('events',CalendarImport.createEvent({title:'Herbstferien',kind:'Ferien',from:'2026-10-05',to:'2026-10-16',isFree:true}));app.store.saveItem('events',CalendarImport.createEvent({title:'Winterferien',kind:'Ferien',from:'2026-12-21',to:'2027-01-08',isFree:true}));app.render()})()`);
await click('#add-item');eq('Halbjahr braucht Datum',await ev("[...document.querySelectorAll('[data-preset]')].map(b=>b.dataset.preset+b.disabled)"),['allfalse','evenfalse','oddfalse','firsttrue','secondtrue','nonefalse']);await click('#edit-cancel');
await ev("app.store.updateSetting('secondHalfFrom','2027-02-01');app.render();1");has('Anzahl im Standard',await ev('app.masterContent.textContent'),'alle Unterrichtswochen (38)');
// Formular: Wochen mit Datum, Ferien deaktiviert
await click('#add-item');eq('leer begonnen',await form(),[[],'']);eq('erste Woche',await ev("document.querySelector('.week-list label').textContent"),'KW 36 31.08. bis 06.09.2026');eq('Jahreswechsel',await ev("document.querySelector('[value=\"2026-W53\"]').parentElement.textContent"),'KW 53 28.12. bis 03.01.2027Winterferien');
eq('Ferien deaktiviert',await ev("[...document.querySelectorAll('.week-list input:disabled')].map(i=>i.value)"),['2026-W41','2026-W42','2026-W52','2026-W53','2027-W01']);has('Hinweis zu KW 53',await text(),'zwei ungerade Wochen');
await pick('even');let[a,f]=await form();eq('gerade',[a.every(n=>n%2===0),a.includes(42),a.length,f],[true,false,19,'0,500']);await shot('cycles-form');
await pick('odd');[a,f]=await form();eq('ungerade',[a.every(n=>n%2===1),a.includes(53),a.includes(1),a.length,f],[true,false,false,19,'0,500']);
await pick('first');[a,f]=await form();eq('1. Halbjahr',[a[0],a.at(-1),a.length,f],[36,4,17,'0,500']);await pick('second');[a,f]=await form();eq('2. Halbjahr',[a[0],a.at(-1),a.length,f],[5,25,21,'0,500']);
await pick('all');[a,f]=await form();eq('alle',[a.length,f],[38,'1,000']);await pick('none');eq('aufheben, Faktor bleibt',await form(),[[],'1,000']);has('Zähler',await text(),'0 von 38 Unterrichtswochen');
// Einzelne Wochen, eigener Faktor, Pflichtangaben
for(const x of['2026-W36','2026-W40','2026-W44'])await click(`[value="${x}"]`);has('Zähler folgt',await text(),'3 von 38');await val('short','BL');await val('name','Block');
for(const x of['','0','1,2','abc']){await val('factor',x);await save();eq(`Faktor "${x}" abgelehnt`,[await ev('app.editDialog.open'),(await C()).length],[true,0])}
await val('factor','0,25');await save();eq('gespeichert',(await C()).map(({short,weeks,factor})=>[short,weeks,factor]),[['BL',['2026-W36','2026-W40','2026-W44'],'0.250']]);eq('Tabelle',await rows(),[['BL','Block','3','0,250']]);
await click('#add-item');await val('short','UW');await pick('odd');await save();eq('Anzahl ohne Ferien',(await rows())[1],['UW','–','19','0,500']);await shot('cycles');
await click('#master-content [data-edit]');eq('bearbeiten',await form(),[[36,40,44],'0,250']);await click('#edit-cancel');
eq('Faktor lesen',await ev("['0,3333','.5','1','1.0004','0,0004','-1','',' 0,75 '].map(Cycles.normalizeFactor)"),['0.333','0.500','1.000','1.000','','','','0.750']);
// Später eingetragene Ferien und neues Schuljahr: Warnung, Auswahl bleibt gespeichert
await ev("app.store.saveItem('events',CalendarImport.createEvent({title:'Neu',kind:'Ferien',from:'2026-08-31',to:'2026-09-04',isFree:true}));app.render()");has('Ferien nachgetragen',(await rows())[0].join('|'),'BL|Block|2|0,250In den Ferien oder außerhalb des Schuljahres: 1 Woche.');
await ev("app.store.updateSetting('schoolYearFrom','2027-08-30');app.store.updateSetting('schoolYearTo','2028-06-23');app.render()");has('neues Schuljahr',(await rows())[0].join('|'),'|0|0,250In den Ferien oder außerhalb des Schuljahres: 3 Wochen.');eq('Wochen noch da',(await C())[0].weeks.length,3);
await ev("app.store.updateSetting('schoolYearFrom','');app.render()");eq('ohne Schuljahr alle gezählt',(await rows())[0][2],'3');await click('#master-content [data-edit]');await val('name','Neu');await save();eq('Bearbeiten ohne Schuljahr behält Wochen',[(await C())[0].name,(await C())[0].weeks.length],['Neu',3]);
// Datei
const D=JSON.parse(await ev('JSON.stringify(app.store.data)'));D.cycles.push({id:'x',short:'X',name:'',weeks:['2026-W40','quatsch','2026-W40',7],factor:'viel',neu:1});await file('#open-file','a.json',JSON.stringify(D));await click('#confirm-ok');await go('stammdaten/perioden');eq('aus der Datei bereinigt',(await C())[2],{id:'x',neu:1,short:'X',name:'',weeks:['2026-W40'],factor:''});has('Warnung zum Faktor',(await rows())[2].join(),'Der Faktor fehlt');
delete D.cycles;await file('#open-file','b.json',JSON.stringify(D));await click('#confirm-ok');eq('ältere Datei ohne Perioden',await C(),[]);
// Breiten
await ev("app.store.updateSetting('schoolYearFrom','2026-08-31');app.store.updateSetting('schoolYearTo','2027-06-25');app.render()");
for(const[W,th]of[[375,'light'],[1440,'dark']]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:800,deviceScaleFactor:1,mobile:false});await ev(`app.store.setTheme('${th}');app.applyTheme()`);await go('stammdaten/perioden');await click('#add-item');await pick('even');eq(W+' Dialog ohne Überlauf',await ev('app.editDialog.scrollWidth>app.editDialog.clientWidth'),false);await shot('cycles-'+W);await click('#edit-cancel');if(await ev('app.confirmDialog.open'))await click('#confirm-ok')}
await T.end();
