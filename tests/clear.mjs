// Einstellungen: Kalender und einzelne Stammdaten-Listen leeren.
import {start} from './lib.mjs';
const T=await start('clear'),{ev,eq,has,go,click,s,w,shot,notice,file}=T;
const N=['events','teachers','subjects','periods','cycles','classes','groups','rooms','supervisionAreas','noteTemplates','kindTemplates','absenceNotes'];
const data=()=>ev("(()=>{const o={...app.store.data};delete o.exportLog;return JSON.stringify(o)})()"),sizes=()=>ev(`${JSON.stringify(N)}.map(n=>app.store.data[n].length)`);
const undo=async()=>{await ev("[...document.querySelectorAll('#notices button')].find(b=>b.textContent==='Rückgängig').click()");await w()};
const clear=async n=>{await click(`[data-clear=${n}]`);await click('#confirm-ok')};
await go('einstellungen/daten');eq('alle Listen, leer nicht bedienbar',await ev("[...document.querySelectorAll('[data-clear]')].map(b=>[b.dataset.clear,b.disabled])"),N.map(n=>[n,true]));
await ev(`(()=>{const a=(n,v)=>app.store.saveItem(n,v),c=a('classes',{name:'7c'}),d=a('classes',{name:'10a'});a('events',CalendarImport.createEvent({title:'Feiertag X',from:'2099-01-14',to:'2099-01-14',isFree:true}));a('events',CalendarImport.createEvent({title:'Fest',from:'2099-01-15',to:'2099-01-15'}));
a('teachers',{short:'Pa',lastName:'P',firstName:'',email:''});a('subjects',{short:'Deu',name:''});a('periods',{short:'1',name:'',start:'08:00',end:'08:45'});a('cycles',{short:'V',name:'',weeks:['2099-W03'],factor:'0.250'});a('groups',{name:'G1',subject:'',title:'',teachers:'',classIds:[c.id,d.id]});a('groups',{name:'G2',subject:'',title:'',teachers:'',classIds:[]});a('rooms',{name:'R1'});a('supervisionAreas',{short:'SH',name:'Schulhof',staff:'',periodIds:[]});a('noteTemplates',{text:'H'});a('kindTemplates',{text:'K'});a('absenceNotes',{text:'B',types:[]});
a('absences',{type:'teacher',name:'Pa',from:'2099-01-14',to:'2099-01-14',periodFrom:'',periodTo:'',note:''});app.store.saveEntry({...Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,''])),date:'2099-01-14',period:'1',class:'7c'});app.render()})()`);
const all=await data(),S0=await sizes();eq('Anzahlen',await ev("[...document.querySelectorAll('.clear-count')].slice(0,2).map(c=>c.textContent)"),['2 Einträge','1 Eintrag']);await shot('clear');
await click('[data-clear=events]');has('Rückfrage',await ev('app.confirmDialog.textContent'),'keine unterrichtsfreien Zeiten');await click('#confirm-cancel');eq('Abbrechen',await data()===all,true);
for(let i=0;i<N.length;i++){await clear(N[i]);eq(N[i]+': nur diese Liste leer',await sizes(),S0.map((x,j)=>j===i?0:x));eq(N[i]+': Plan und Ausnahmen bleiben',await ev('[app.store.data.entries.length,app.store.data.absences.length]'),[1,1]);eq(N[i]+': Fokus',await ev('document.activeElement.id'),'clear-title');if(N[i]==='classes')eq('Zuordnung entfällt',await ev('app.store.data.groups.map(g=>g.classIds.length)'),[0,0]);await undo();eq(N[i]+': zurück',await data()===all,true)}
await click('[data-clear=classes]');has('Hinweis Lerngruppen',await ev('app.confirmDialog.textContent'),'Bei einer Lerngruppe entfällt');await click('#confirm-cancel');
// Wirkung und dauerhaft gespeichert
eq('vorher Warnung',await ev('app.store.checkEntries(app.store.data.entries).size>0&&[...app.store.checkEntries(app.store.data.entries).values()].flat().some(i=>i.text.includes("unterrichtsfrei"))'),true);await clear('events');eq('keine Warnung mehr',await ev('[...app.store.checkEntries(app.store.data.entries).values()].flat().some(i=>i.text.includes("unterrichtsfrei"))'),false);
await s('Page.reload');await w(700);eq('nach Neuladen leer',(await sizes())[0],0);
// Rückgängig überschreibt nichts Neues
await go('einstellungen/daten');await clear('rooms');await ev("app.store.saveItem('rooms',{name:'Neu'});1");await undo();has('inzwischen geändert',await notice(),'nicht wiederhergestellt');eq('Neues bleibt',await ev('app.store.data.rooms.map(r=>r.name)'),['Neu']);
const saved=await ev('JSON_Handler.serialize(app.store.data)');await clear('teachers');await file('#open-file','v.json',saved);await click('#confirm-ok');const before=await data();await ev("[...document.querySelectorAll('#notices button')].find(b=>b.textContent==='Rückgängig')?.click()");await w();eq('geöffnete Datei bleibt',await data()===before,true);
for(const W of[375,768,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});await w();eq(W+' Ueberlauf',await ev('document.documentElement.scrollWidth>innerWidth'),false)}
await ev("document.getElementById('clear-title').scrollIntoView()");await shot('clear-1440');
await T.end();
