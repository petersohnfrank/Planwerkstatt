// Schuljahr in den Einstellungen: Beginn, Ende, Kalenderwochen, Speichern und Öffnen.
import {start} from './lib.mjs';
const T=await start('schoolyear'),{ev,eq,has,go,click,file,shot}=T;
const set=(id,v)=>ev(`(()=>{const i=document.getElementById('school-year-${id}');i.value='${v}';i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
const half=v=>ev(`(()=>{const i=document.getElementById('second-half-from');i.value='${v}';i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
const status=()=>ev("document.getElementById('school-year-status').textContent");
const saved=()=>ev('[app.store.data.settings.schoolYearFrom,app.store.data.settings.schoolYearTo]');
const Y=(a,b,o='{}')=>`new SchoolYear({...normalizeSettings(),schoolYearFrom:'${a}',schoolYearTo:'${b}',...${o}},app.store.data.events)`;
const weeks=(a,b,o)=>ev(`${Y(a,b,o)}.weeks.map(w=>w.number+'/'+w.year+' '+w.from+' '+w.to)`);
await go('einstellungen/planung');eq('ohne Voreinstellung',[await saved(),await status()],[['',''],'Noch nicht festgelegt.']);
await set('from','2026-08-01');eq('nur Beginn',await status(),'Das Ende fehlt noch.');
await set('to','2027-07-31');eq('Schuljahr',await status(),'Schuljahr 2026/27: 52 Kalenderwochen, KW 32/2026 bis KW 30/2027. Im Kalender stehen dafür noch keine ganzen Ferienwochen. Der Beginn des 2. Halbjahres fehlt noch.');eq('gespeichert',await saved(),['2026-08-01','2027-07-31']);await shot('schoolyear');
// Wochen: Beginn am Samstag zählt erst ab Montag, 2026 hat 53 Wochen
const W=await weeks('2026-08-01','2027-07-31');eq('erste und letzte',[W[0],W.at(-1)],['32/2026 2026-08-03 2026-08-09','30/2027 2027-07-26 2027-08-01']);
eq('Jahreswechsel',W.slice(20,23),['52/2026 2026-12-21 2026-12-27','53/2026 2026-12-28 2027-01-03','1/2027 2027-01-04 2027-01-10']);eq('jede Woche einmal',new Set(W).size,52);
eq('Beginn am Freitag',await weeks('2026-08-14','2026-08-17'),['33/2026 2026-08-10 2026-08-16','34/2026 2026-08-17 2026-08-23']);eq('nur Wochenende',await ev(`${Y('2026-08-15','2026-08-16')}.describe()`),'Der Zeitraum enthält keinen Unterrichtstag.');
eq('KW 1 beginnt im alten Jahr',await weeks('2024-12-30','2025-01-03'),['1/2025 2024-12-30 2025-01-05']);
// Warnungen statt Sperren
await set('to','2026-07-31');has('verkehrt',await status(),'nicht nach dem Beginn');eq('trotzdem gespeichert',(await saved())[1],'2026-07-31');
await set('to','2036-07-31');has('zu lang',await status(),'länger als 13 Monate');eq('keine Wochen',await weeks('2026-08-01','2036-07-31'),[]);
await set('to','0002-07-31');has('halb eingetippt',await status(),'vollständig');eq('alter Wert bleibt',(await saved())[1],'2036-07-31');
await set('to','2027-07-31');
// Zweites Halbjahr: Die Woche des Beginns gehört ganz dazu
await half('2028-01-01');has('Halbjahr außerhalb',await status(),'liegt nicht im Schuljahr');await half('2027-02-03');has('Halbjahr',await status(),'Das 2. Halbjahr beginnt mit KW 5/2027.');
const H=()=>ev('app.store.getSchoolYear().weeks.map(w=>w.half)');eq('Aufteilung',[(await H()).filter(x=>x===1).length,(await H()).filter(x=>x===2).length],[26,26]);await half('2027-02-06');has('Beginn am Samstag',await status(),'KW 6/2027');await half('2027-02-01');
// Ferienwochen: nur Terminart Ferien und nur ganze Wochen
await ev(`(()=>{const a=x=>app.store.saveItem('events',CalendarImport.createEvent({isFree:true,...x}));a({title:'Herbst',kind:'Ferien',from:'2026-10-05',to:'2026-10-16'});a({title:'Halbe Woche',kind:'Ferien',from:'2026-11-02',to:'2026-11-05'});a({title:'Projekt',kind:'Feiertag',from:'2026-11-09',to:'2026-11-13'});
a({title:'Winter',kind:'Ferien & freie Tage',from:'2026-12-21',to:'2026-12-31'});a({title:'Winter 2',kind:'ferien',from:'2027-01-01',to:'2027-01-08'});a({title:'Ab Mittag',kind:'Ferien',from:'2027-03-01',to:'2027-03-05',timeFrom:'12:00'});app.render()})()`);
const F=()=>ev('app.store.getSchoolYear().weeks.filter(w=>w.holiday).map(w=>w.number+" "+w.holiday)');eq('Ferienwochen',await F(),['41 Herbst','42 Herbst','52 Winter','53 Winter, Winter 2','1 Winter 2']);has('Anzahl Ferienwochen',await status(),'Davon Ferienwochen: 5.');
// Unterrichtstage: Samstag zählt mit, mindestens ein Tag bleibt
const days=()=>ev('app.store.data.settings.schoolDays'),day=n=>click(`#school-days label:nth-child(${n}) input`);
eq('Standard Mo bis Fr',[await days(),await ev("[...document.querySelectorAll('#school-days label')].map(l=>l.textContent+l.firstChild.checked)")],[[1,2,3,4,5],['Montagtrue','Dienstagtrue','Mittwochtrue','Donnerstagtrue','Freitagtrue','Samstagfalse','Sonntagfalse']]);
await day(6);eq('Samstag',await days(),[1,2,3,4,5,6]);has('Beginn am Samstag zählt',await status(),'53 Kalenderwochen, KW 31/2026');eq('Samstag ohne Ferien',await F(),['41 Herbst','52 Winter','53 Winter, Winter 2']);await shot('schoolyear-planung');
eq('Abgleich mit Samstag',await ev("Absences.getDays({from:'2099-01-16',to:'2099-01-19'},'2026-01-01',app.store.data.settings.schoolDays)"),['2099-01-16','2099-01-17','2099-01-19']);
for(const n of[1,2,3,4,5])await day(n);eq('nur Samstag',await days(),[6]);await day(6);eq('letzter Tag bleibt',[await days(),await ev("document.querySelector('#school-days label:nth-child(6) input').checked")],[[6],true]);for(const n of[1,2,3,4,5])await day(n);await day(6);eq('wieder Mo bis Fr',await days(),[1,2,3,4,5]);
eq('ungültige Tage',await ev("[normalizeSchoolDays([9,'1']),normalizeSchoolDays('x'),normalizeSchoolDays([6,1,6])]"),[[1,2,3,4,5],[1,2,3,4,5],[1,6]]);
// Datei: speichern, öffnen, ungültige Werte; andere Einstellungen bleiben
const D=await ev('JSON.stringify(app.store.data)');const open=async x=>{await file('#open-file','a.json',x);await click('#confirm-ok')};
await set('from','');eq('leeren',[await saved(),await status()],[['','2027-07-31'],'Der Beginn fehlt noch.']);
await open(D);await go('einstellungen/planung');eq('aus der Datei',[await saved(),await ev("document.getElementById('school-year-from').value")],[['2026-08-01','2027-07-31'],'2026-08-01']);
eq('ungültig wird leer',await ev("(()=>{const s=normalizeSettings({zoom:125,schoolYearFrom:'2026-02-31',schoolYearTo:7});return[s.zoom,s.schoolYearFrom,s.schoolYearTo]})()"),[125,'','']);
await ev('app.store.updateSetting("zoom",110);1');eq('andere Einstellung lässt Schuljahr',await saved(),['2026-08-01','2027-07-31']);
await T.s('Page.reload');await T.w(700);eq('nach Neuladen',await saved(),['2026-08-01','2027-07-31']);
await T.end();
