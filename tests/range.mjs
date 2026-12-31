// Mehrere Tabellenzeilen mit Strg + Klick und Umschalt + Klick markieren.
import {start} from './lib.mjs';
const T=await start('range'),{ev,eq,go,click,w,s,shot}=T;const CTRL=2,META=4,SHIFT=8;
let view;const sel=async()=>(await ev(`[...document.querySelectorAll('${view} tbody .selected')].map(r=>r.cells[${view.includes('plan')?2:1}].firstChild.data??r.cells[1].textContent)`)).join(' ');
// Echter Mausklick auf eine Zelle, mit gedrückten Tasten
const at=async(q,mod=0)=>{const[x,y]=await ev(`(()=>{const e=${q};e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return[r.left+Math.min(r.width/2,40),r.top+r.height/2]})()`);for(const type of['mousePressed','mouseReleased'])await s('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1,modifiers:mod});await w(60)};
const row=(n,mod)=>at(`[...document.querySelectorAll('${view} tbody tr')].filter(r=>r.querySelector('.select-cell'))[${n}].cells[${view.includes('plan')?3:1}]`,mod),box=(n,mod,q='input')=>at(`document.querySelectorAll('${view} .select-cell ${q}')[${n}]`,mod);
await ev("(()=>{const d=app.store.data;for(let i=1;i<=30;i++)d.classes.push({id:'c'+i,name:'K'+String(i).padStart(2,'0')});for(const n of['A1','A2','A3','A4'])d.absences.push({id:n,type:'class',name:n,from:'2099-01-12',to:'2099-01-13',periodFrom:'',periodTo:'',note:''});for(const[p,t]of[['1','12'],['2','12'],['1','13'],['2','13']])app.store.saveEntry({...Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,''])),date:'2099-01-'+t,period:p,class:'P'+t+p,teacher:'T'});app.store.setPageSize(25)})()");
view='#master-content';await go('stammdaten/klassen');
await row(0);eq('einfacher Klick markiert nicht',await sel(),'');
await row(1,CTRL);await row(3,CTRL);eq('Strg einzeln',await sel(),'K02 K04');await row(1,CTRL);eq('Strg hebt auf',await sel(),'K04');
await row(3,CTRL);await row(2,CTRL);await row(5,SHIFT);eq('Umschalt Bereich',await sel(),'K03 K04 K05 K06');await row(3,SHIFT);eq('Bereich verkleinert',await sel(),'K03 K04');await row(0,SHIFT);eq('Bereich nach oben',await sel(),'K01 K02 K03');
await row(8,CTRL);await row(9,SHIFT);eq('zweiter Bereich zusätzlich',await sel(),'K01 K02 K03 K09 K10');eq('kein Text markiert',await ev('getSelection().toString()'),'');await shot('range');
await click('#master-content [data-selection=clear]');await row(4,SHIFT);eq('Umschalt ohne Anfang: nur die Zeile',await sel(),'K05');await row(4,META);eq('Befehlstaste (Mac)',await sel(),'');
await box(2);await box(4,SHIFT);eq('Kästchen mit Umschalt',await sel(),'K03 K04 K05');await box(3,SHIFT);eq('Kästchen hebt Bereich auf',await sel(),'K05');await click('#master-content [data-selection=clear]');
await box(1,CTRL);await box(2,CTRL,'.select-box');eq('Kästchen mit Strg',await sel(),'K02 K03');
await ev("(()=>{const l=document.querySelectorAll('#master-content .select-box')[7];l.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,shiftKey:true}))})()");eq('Fläche um das Kästchen',await sel(),'K03 K04 K05 K06 K07'.replace('K03','K02 K03'));
await click('#master-content [data-selection=clear]');await row(20,CTRL);await click('#list-next');await row(1,SHIFT);eq('Bereich nur auf der Seite',[await sel(),await ev('app.masterSelection.ids.size')],['K27',2]);
await at("document.querySelector('#master-content [data-edit]')",CTRL);eq('Button bleibt Button',[await ev('app.editDialog.open'),await ev('app.masterSelection.ids.size')],[true,2]);await click('#edit-cancel');
view='#absences-content';await go('fehlzeiten');await row(0,CTRL);await row(2,SHIFT);eq('Fehlzeiten',await ev('app.absenceSelection.ids.size'),3);
view='#plan-content';await go('plan');await row(1,CTRL);await row(2,SHIFT);eq('Vertretungen über Tage',await sel(),'P122 P131');eq('Leiste',await ev("document.getElementById('selection-status').textContent"),'2 Einträge markiert. Kopieren geht nur mit Einträgen eines Tages.');
await T.end();
