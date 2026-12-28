import {start} from './lib.mjs';
const T=await start('per'),{ev,eq,has,click,key,w,s,shot}=T;
const set=(k,v)=>ev(`(()=>{const i=document.getElementById('entry-${k}');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
const last=()=>ev('app.store.data.entries.at(-1)?.period'),val=k=>ev(`document.getElementById('entry-${k}').value`),box=()=>ev('app.entryIssueBox.textContent');
await ev("[['1.','07:40'],['2.','08:25'],['2/3','09:10'],['3.','09:30'],['4.','10:15']].forEach(([short,start])=>app.store.saveItem('periods',{short,name:short,start,end:''}));1");
const add=async(a,b,x={})=>{await click('#add-entry');await set('date','2099-01-12');for(const k in x)await set(k,x[k]);await set('period',a);await set('periodTo',b);await key('Enter',13)};
await click('#add-entry');eq('Vorschlaege von',await ev("[...document.querySelectorAll('#entry-period-list option')].map(o=>o.value)"),['1','2','2/3','3','4']);eq('Vorschlaege bis ohne Pause',await ev("[...document.querySelectorAll('#entry-periodTo-list option')].map(o=>o.value)"),['1','2','3','4']);await click('#entry-cancel');
await add('1','4',{class:'5a',substitute:'Li'});eq('Bereich',await last(),'1-4');eq('Tabelle',await ev("document.querySelector('#plan-content tbody tr:not(.day-row)').cells[1].firstChild.data"),'1 - 4');
await add('2','');eq('einzeln',await last(),'2');await add('3','3');eq('gleich = einzeln',await last(),'3');await add('','4');eq('nur bis',await last(),'4');await add('1.','2.');eq('mit Punkt',await last(),'1-2');await add('2/3','');eq('Pause',await last(),'2/3');await add('5-6','');eq('getippt',await last(),'5-6');await add('','');eq('leer',await last(),'');
await click('#add-entry');await set('date','2099-01-12');await set('period','4');await set('periodTo','1');has('verdreht gewarnt',await box(),'liegt vor der Stunde „von“');eq('beide markiert',await ev("['period','periodTo'].map(k=>document.getElementById('entry-'+k).className)"),['input-warning','input-warning']);
await set('periodTo','6');eq('korrigiert',await box(),'');await set('period','4');await set('substitute','Li');has('Doppelbuchung im Bereich',await box(),'(Stunde 1 - 4, 5a)');await click('#entry-cancel');
const id=await ev('app.store.data.entries[0].id');await click(`[data-edit="${id}"]`);eq('Bearbeiten fuellt beide Felder',[await val('period'),await val('periodTo')],['1','4']);await shot('per');await set('periodTo','');await key('Enter',13);eq('Bereich entfernt',await ev('app.store.data.entries[0].period'),'1');
await ev("app.store.data.entries[0].period='1-4';app.render()");has('CSV/Upload SPH-Format',await ev('SPH_Export.toCsv(app.store.data.entries.slice(0,1))'),'2099-01-12;;1-4;5a');
await ev('app.preparePrint()');has('Druck',await ev('app.printArea.textContent'),'1 - 4');
for(const W of[375,768,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});await ev('document.body.classList.remove("print-plan")');await click('#add-entry');eq(W+' Dialog ohne Ueberlauf',await ev("app.entryDialog.scrollWidth>app.entryDialog.clientWidth"),false);if(W===1440)await shot('per1440');await click('#entry-cancel')}
await T.end();
