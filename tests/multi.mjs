// Mehrere Werte je Feld, Mehrfachauswahl, Speichern und offen lassen, Kopieren.
import {start} from './lib.mjs';
const T=await start('multi'),{ev,eq,has,go,click,type,key,w,s,shot}=T;
const val=k=>ev(`document.getElementById('entry-${k}').value`),set=(k,v)=>ev(`(()=>{const i=document.getElementById('entry-${k}');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
const E=()=>ev('app.store.data.entries.map(({id,...e})=>e)'),open=()=>ev('[app.entryDialog.open,app.confirmDialog.open]'),box=()=>ev('app.entryIssueBox.textContent');
const mouse=async x=>{const p=await ev(`(()=>{const r=(${x}).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);for(const type of['mousePressed','mouseReleased'])await s('Input.dispatchMouseEvent',{type,x:p[0],y:p[1],button:'left',clickCount:1});await w()};
const row=k=>`document.getElementById('entry-${k}').parentElement`,toggle=k=>mouse(row(k)+".querySelector('.picker-toggle')"),pick=(k,v)=>mouse(`[...${row(k)}.querySelectorAll('.picker .check')].find(l=>l.querySelector('input').value===${JSON.stringify(v)})`);
const panels=()=>ev("document.querySelectorAll('.picker').length");
await ev("for(const c of['5a','5b','6a'])app.store.saveItem('classes',{name:c});for(const r of['R1','R2'])app.store.saveItem('rooms',{name:r});for(let i=1;i<13;i++)app.store.saveItem('teachers',{short:'T'+i,lastName:'Name'+i,firstName:'',email:''});for(const g of['G1','G2'])app.store.saveItem('groups',{name:g,title:'',teachers:'T1',classIds:[]});app.render()");
// Auswahl
await click('#add-entry');eq('Felder mit Auswahl',await ev("[...document.querySelectorAll('.picker-toggle')].map(b=>b.closest('.field').querySelector('input').name)"),['teacher','class','substitute','room','classOld','roomOld']);
await set('date','2099-01-12');await set('period','1');
await toggle('class');await pick('class','5a');await pick('class','6a');eq('zwei Klassen',[await val('class'),await panels()],['5a, 6a',1]);await shot('picker');await pick('class','5a');eq('abgewählt',await val('class'),'6a');await pick('class','5a');
await key('Escape',27);eq('Esc schließt nur die Liste',[await open(),await panels(),await ev('document.activeElement.id')],[[true,false],0,'entry-class']);
await set('class','5a, neu, 5B');await toggle('class');eq('Getipptes ist angekreuzt',await ev("[...document.querySelectorAll('.picker .check input')].map(b=>[b.value,b.checked])"),[['neu',true],['5a',true],['5b',true],['6a',false]]);await pick('class','neu');eq('Rest bleibt',await val('class'),'5a, 5B');
await toggle('teacher');eq('nur eine Liste offen',await panels(),1);eq('Suche hat Fokus',await ev('document.activeElement.type'),'search');await type('name12');eq('gefiltert',await ev("[...document.querySelectorAll('.picker .check')].filter(l=>l.offsetParent).map(l=>l.textContent)"),['T12 – Name12']);await key('Enter',13);eq('Enter in der Suche speichert nicht',[(await E()).length,(await open())[0]],[0,true]);
await pick('teacher','T12');await toggle('teacher');await toggle('teacher');await pick('teacher','T1');eq('zwei Lehrkräfte',await val('teacher'),'T12, T1');
await toggle('room');await pick('room','R1');await pick('room','R2');await set('group','G1');
await set('substitute','Neu1');await ev("document.getElementById('entry-substitute').focus()");await toggle('substitute');eq('Button verrutscht nicht: Liste offen, noch keine Übernahme',[await panels(),await ev(row('substitute')+".querySelectorAll('.btn').length")],[1,0]);await pick('substitute','T3');await ev("document.getElementById('entry-kind').focus()");await w();eq('danach Übernahme angeboten',[await panels(),await ev(row('substitute')+".querySelectorAll('.btn').length")],[0,1]);
await toggle('class');await key('s',83,2);const first=(await E())[0];eq('gespeichert',[first.class,first.teacher,first.substitute,first.room,first.group],['5a, 5B','T12, T1','Neu1, T3','R1, R2','G1']);
has('CSV',await ev('SPH_Export.toCsv(app.store.data.entries)'),'2099-01-12;T12, T1;1;5a, 5B;;Neu1, T3;;R1, R2;;;;;;G1');
eq('Filter je Raum',await ev("[...document.querySelector('[data-filter=room]').options].map(o=>o.value)"),['','R1','R2']);
// Prüfungen
const chk=(a,b,abs=[])=>ev(`(()=>{const e=(id,x)=>({...Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,''])),id,date:'2099-01-12',period:'1',...x});return Validator.check([e('a',${JSON.stringify(a)}),e('b',${JSON.stringify(b)})],${JSON.stringify(abs)}).get('a').map(i=>i.text)})()`);
eq('Raum in Liste doppelt',await chk({room:'R1, R2'},{room:'r2, R3',class:'5a'}),['Raum R2 ist gleichzeitig belegt (Stunde 1, 5a).']);eq('verschiedene Räume',await chk({room:'R1, R2'},{room:'R3'}),[]);
eq('gesperrter Raum in Liste',(await chk({room:'R1, R2'},{},[{type:'room',name:'r2',from:'2099-01-12',to:'2099-01-12',periodFrom:'',periodTo:''}])).length,1);
eq('nur eine Lerngruppe je Eintrag',[await chk({group:'G1'},{period:'2'}),(await chk({group:'G1, G2'},{period:'2'})).map(t=>t.includes('nur eine Lerngruppe'))],[[],[true]]);
await click('#add-entry');await set('date','2099-01-12');await set('period','9');await set('group','G1, G2');has('Warnung im Formular',await box(),'nur eine Lerngruppe');eq('Feld markiert',await ev("document.getElementById('entry-group').className"),'input-warning');await key('Enter',13);eq('Warnung im Plan an der Klasse',await ev("document.querySelectorAll('.plan-table td.cell-warning').length"),1);await ev("app.store.deleteEntry(app.store.data.entries[1].id);app.render()");
// Speichern und offen lassen
const n=async()=>(await E()).length;
await click('#add-entry');await set('date','2099-01-13');await set('period','1');await set('class','5a');await set('teacher','T1');await set('room','R1');await set('note','Buch');await click('#entry-next');
eq('alles bleibt stehen',[await n(),(await open())[0],await val('date'),await val('period'),await val('class'),await val('teacher'),await val('room'),await val('note')],[2,true,'2099-01-13','1','5a','T1','R1','Buch']);has('Bestätigung',await ev('app.entryNotices.textContent'),'Stunde 1, 5a, T1“ ist gespeichert');eq('keine Warnung vor sich selbst',await box(),'');await shot('kept');
await click('#entry-next');eq('unverändert nicht doppelt',await n(),2);has('Hinweis',await ev('app.entryNotices.textContent'),'schon gespeichert');
await ev("document.getElementById('entry-period').focus();document.getElementById('entry-period').select()");await type('2');await click('#entry-next');eq('nur Stunde geändert',(await E()).slice(1).map(e=>[e.period,e.teacher,e.note]),[['1','T1','Buch'],['2','T1','Buch']]);
await set('class','5b');await set('period','1');has('Warnung nach Änderung',await box(),'T1 ist gleichzeitig noch einmal');await set('period','2');await set('class','5a');await ev("document.querySelector('#entry-form [type=submit]').click()");await w();eq('unverändert schließt ohne Doppel',[await n(),(await open())[0]],[3,false]);
eq('Fokus auf letztem Eintrag',await ev('document.activeElement.dataset.edit===app.store.data.entries[2].id'),true);
// Kopieren
const src=await ev('app.store.data.entries[2].id'),before=await E();await click(`[data-copy="${src}"]`);eq('Kopie vorbelegt',[await ev("document.getElementById('entry-title').textContent"),await val('period'),await val('class'),await val('note'),await ev('document.activeElement.id')],['Vertretung kopieren','2','5a','Buch','entry-period']);
await key('Escape',27);eq('nur geöffnet: nichts angelegt',[await n(),await open(),await ev(`document.activeElement.dataset.edit===${JSON.stringify(src)}`)],[3,[false,false],true]);
await click(`[data-copy="${src}"]`);await type('3');await key('Enter',13);eq('neuer Eintrag, Vorlage unverändert',await E(),[...before,{...before[2],period:'3'}]);eq('eigene Kennung',await ev('new Set(app.store.data.entries.map(e=>e.id)).size'),4);
await click(`[data-copy="${src}"]`);await key('Enter',13);eq('unveränderte Kopie wird gespeichert',await n(),5);
await click(`[data-edit="${src}"]`);eq('Bearbeiten ohne Offenlassen',await ev("document.getElementById('entry-next').hidden"),true);await click('#entry-cancel');
for(const[W,th]of[[375,'light'],[768,'dark'],[1440,'light']]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:800,deviceScaleFactor:1,mobile:false});await ev(`app.store.setTheme('${th}');app.applyTheme()`);await go('plan');await shot('copy'+W);await click('#add-entry');for(const k of['teacher','substitute','room','roomOld']){if(k==='roomOld')await ev("document.querySelector('#entry-fields details').open=true");await ev(row(k)+".scrollIntoView({block:'center'})");await toggle(k);eq(`${W} ${k} ohne Überlauf`,[await panels(),await ev('app.entryDialog.scrollWidth>app.entryDialog.clientWidth')],[1,false]);await shot(`pick-${W}-${k}`)}await key('Escape',27);await click('#entry-cancel')}
await T.end();
