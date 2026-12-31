// Einträge markieren, gemeinsam löschen und auf einen anderen Tag kopieren.
import {start} from './lib.mjs';
const T=await start('select'),{ev,eq,has,go,click,key,w,s,shot,notice}=T;
const E=()=>ev('app.store.data.entries'),L=async()=>(await E()).map(e=>e.date.slice(8)+e.class),sel=()=>ev('app.store.data.entries.filter(e=>app.selectedIds.has(e.id)).map(e=>e.class)');
const row=c=>click(`[data-select="${ids[c]}"]`),day=n=>ev(`document.querySelectorAll('.day-row [data-select]')[${n}].click()`).then(()=>w()),all=()=>click('thead [data-select]'),state=q=>ev(`(b=>[b.checked,b.indeterminate])(document.querySelector('${q}'))`);
const bar=()=>ev("document.getElementById('selection-bar').hidden?null:document.getElementById('selection-status').textContent"),canCopy=()=>ev("!document.getElementById('selection-copy').disabled");
await ev("for(const [d,c] of[['12','a'],['12','b'],['16','c'],['12','d'],['','x']])app.store.saveEntry({...Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,''])),date:d&&'2099-01-'+d,period:'1',class:c,teacher:'T'+c,note:'N'});app.render()");
const ids=Object.fromEntries((await E()).map(e=>[e.class,e.id])),before=await E();
eq('anfangs nichts',[await sel(),await bar()],[[],null]);
await row('a');eq('einzeln',[await sel(),await bar(),await canCopy()],[['a'],'1 Eintrag markiert.',true]);eq('Tag und alle teilweise',[await state('.day-row [data-select]'),await state('thead [data-select]')],[[false,true],[false,true]]);
await row('d');eq('mehrere',await sel(),['a','d']);await row('b');eq('Tag voll',await state('.day-row [data-select]'),[true,false]);await day(0);eq('Tag abgewählt',await sel(),[]);
await day(0);eq('Tag',await sel(),['a','b','d']);await day(1);eq('zwei Tage: kein Kopieren',[await canCopy(),await bar()],[false,'4 Einträge markiert. Kopieren geht nur mit Einträgen eines Tages.']);
await all();eq('alle',(await sel()).length,5);await all();eq('keiner',[await sel(),await bar()],[[],null]);
await row('x');eq('ohne Datum kein Kopieren',await canCopy(),false);await click('#selection-clear');eq('aufgehoben, Fokus',[await sel(),await ev('document.activeElement.id')],[[],'add-entry']);
// Ausgeblendetes wird nie gelöscht
await all();await ev("(()=>{const f=document.querySelector('[data-filter=class]');f.value='b';f.dispatchEvent(new Event('change',{bubbles:true}))})()");eq('Filter hebt auf',await sel(),['b']);await click('#reset-filters');await ev("getSchoolWeekEnd=()=>'';app.clearFilters();app.render()");eq('bleibt aufgehoben',await sel(),['b']);
// Löschen
await row('c');await shot('select');await click('#selection-delete');has('Rückfrage',await ev("document.getElementById('confirm-dialog').textContent"),'2 Einträge löschen?');has('Tage genannt',await ev("document.getElementById('confirm-text').textContent"),'12.01.2099 (1); Fr., 16.01.2099 (1)');
await click('#confirm-cancel');eq('Abbruch',[(await E()).length,await sel()],[5,['b','c']]);await click('#selection-delete');await click('#confirm-ok');eq('gelöscht',[await L(),await bar(),await notice()],[['12a','12d','x'],null,'2 Einträge gelöscht.']);
await ev("[...document.querySelectorAll('#notices button')].find(b=>b.textContent==='Rückgängig').click()");await w();eq('unverändert zurück',await E(),before);eq('gespeichert',await ev("JSON.parse(localStorage.getItem('vertretungsplan.data')).entries.length"),5);
// Kopieren
const val=()=>ev("document.getElementById('copy-date').value"),set=v=>ev(`(()=>{const i=document.getElementById('copy-date');i.value='${v}';i.dispatchEvent(new Event('input',{bubbles:true}))})()`),hint=()=>ev("document.getElementById('copy-hint').textContent"),open=()=>ev('app.copyDialog.open');
await row('c');await click('#selection-copy');eq('Freitag schlägt Montag vor',await val(),'2099-01-19');await key('Escape',27);eq('Esc',[await open(),(await E()).length],[false,5]);await row('c');
await row('a');await row('d');await click('#selection-copy');eq('nächster Tag',await val(),'2099-01-13');await set('2099-01-12');await key('s',83,2);eq('gleicher Tag abgewiesen',[await open(),(await E()).length],[true,5]);await set('');await key('s',83,2);eq('leer abgewiesen',await open(),true);
await set('2099-01-17');has('Wochenende',await hint(),'kein Unterricht');await set('2099-01-16');has('Vorhandene',await hint(),'schon 1 Eintrag.');await shot('copyday');await set('2099-01-13');await click('#copy-form [type=submit]');
eq('kopiert',await L(),['12a','12b','16c','12d','x','13a','13d']);const now=await E();eq('Vorlagen unverändert',now.slice(0,5),before);eq('übrige Felder, neue Kennung',[{...now[5],id:0,date:0},new Set(now.map(e=>e.id)).size],[{...before[0],id:0,date:0},7]);has('Meldung',await notice(),'2 Einträge auf Di., 13.01.2099 kopiert.');
eq('Vorlagen bleiben markiert',(await ev('[...app.selectedIds]')).sort(),[ids.a,ids.d].sort());
await click('#selection-copy');await set('2020-01-02');has('Vergangenheit',await hint(),'Vergangenheit');await click('#copy-form [type=submit]');has('nicht angezeigt',await notice(),'nicht angezeigt: 2');
await click('#selection-clear');await ev("document.querySelector('.select-cell input').focus()");await s('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32,text:' '});await s('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});await w();eq('Leertaste, Fokus bleibt',[(await sel()).length,await ev("document.activeElement.matches('.select-cell input')")],[1,true]);
await day(0);
for(const[W,th]of[[375,'light'],[768,'dark'],[1440,'light']]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:700,deviceScaleFactor:1,mobile:false});await ev(`app.store.setTheme('${th}');app.applyTheme()`);await w();eq(W+' Überlauf',await ev('document.documentElement.scrollWidth>innerWidth'),false);eq(W+' Leiste im Blickfeld',await ev("(r=>r.top>=0&&r.bottom<=innerHeight)(document.getElementById('selection-bar').getBoundingClientRect())"),true);await shot('select'+W)}
await T.end();
