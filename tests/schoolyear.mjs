// Schuljahr in den Einstellungen: Beginn, Ende, Kalenderwochen, Speichern und Öffnen.
import {start} from './lib.mjs';
const T=await start('schoolyear'),{ev,eq,has,go,click,file,shot}=T;
const set=(id,v)=>ev(`(()=>{const i=document.getElementById('school-year-${id}');i.value='${v}';i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
const status=()=>ev("document.getElementById('school-year-status').textContent");
const saved=()=>ev('[app.store.data.settings.schoolYearFrom,app.store.data.settings.schoolYearTo]');
const weeks=(a,b)=>ev(`SchoolYear.getWeeks('${a}','${b}').map(w=>w.number+'/'+w.year+' '+w.from+' '+w.to)`);
await go('einstellungen/planung');eq('ohne Voreinstellung',[await saved(),await status()],[['',''],'Noch nicht festgelegt.']);
await set('from','2026-08-01');eq('nur Beginn',await status(),'Das Ende fehlt noch.');
await set('to','2027-07-31');eq('Schuljahr',await status(),'Schuljahr 2026/27: 52 Kalenderwochen, KW 32/2026 bis KW 30/2027, einschließlich Ferien.');eq('gespeichert',await saved(),['2026-08-01','2027-07-31']);await shot('schoolyear');
// Wochen: Beginn am Samstag zählt erst ab Montag, 2026 hat 53 Wochen
const W=await weeks('2026-08-01','2027-07-31');eq('erste und letzte',[W[0],W.at(-1)],['32/2026 2026-08-03 2026-08-09','30/2027 2027-07-26 2027-08-01']);
eq('Jahreswechsel',W.slice(20,23),['52/2026 2026-12-21 2026-12-27','53/2026 2026-12-28 2027-01-03','1/2027 2027-01-04 2027-01-10']);eq('jede Woche einmal',new Set(W).size,52);
eq('Beginn am Freitag',await weeks('2026-08-14','2026-08-17'),['33/2026 2026-08-10 2026-08-16','34/2026 2026-08-17 2026-08-23']);eq('nur Wochenende',await ev("SchoolYear.describe('2026-08-15','2026-08-16')"),'Der Zeitraum enthält keinen Schultag.');
eq('KW 1 beginnt im alten Jahr',await weeks('2024-12-30','2025-01-03'),['1/2025 2024-12-30 2025-01-05']);
// Warnungen statt Sperren
await set('to','2026-07-31');has('verkehrt',await status(),'nicht nach dem Beginn');eq('trotzdem gespeichert',(await saved())[1],'2026-07-31');
await set('to','2036-07-31');has('zu lang',await status(),'länger als 13 Monate');eq('keine Wochen',await weeks('2026-08-01','2036-07-31'),[]);
await set('to','0002-07-31');has('halb eingetippt',await status(),'vollständig');eq('alter Wert bleibt',(await saved())[1],'2036-07-31');
await set('to','2027-07-31');
// Datei: speichern, öffnen, ungültige Werte; andere Einstellungen bleiben
const D=await ev('JSON.stringify(app.store.data)');const open=async x=>{await file('#open-file','a.json',x);await click('#confirm-ok')};
await set('from','');eq('leeren',[await saved(),await status()],[['','2027-07-31'],'Der Beginn fehlt noch.']);
await open(D);await go('einstellungen/planung');eq('aus der Datei',[await saved(),await ev("document.getElementById('school-year-from').value")],[['2026-08-01','2027-07-31'],'2026-08-01']);
eq('ungültig wird leer',await ev("(()=>{const s=normalizeSettings({zoom:125,schoolYearFrom:'2026-02-31',schoolYearTo:7});return[s.zoom,s.schoolYearFrom,s.schoolYearTo]})()"),[125,'','']);
await ev('app.store.updateSetting("zoom",110);1');eq('andere Einstellung lässt Schuljahr',await saved(),['2026-08-01','2027-07-31']);
await T.s('Page.reload');await T.w(700);eq('nach Neuladen',await saved(),['2026-08-01','2027-07-31']);
await T.end();
