import {start} from './lib.mjs';
const T=await start('gsel'),{ev,eq,has,go,click,key,type,w,s,shot}=T;
const set=(k,v)=>ev(`(()=>{const i=document.getElementById('entry-${k}');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
const O=()=>ev("[...document.querySelectorAll('#entry-group-list option')].map(o=>o.value)"),hint=()=>ev("document.getElementById('entry-group-hint').textContent");
await ev("for(const [name,teachers] of [['A','MUS'],['B','MUS, BEIS'],['C','LANG, KNOP'],['D','']])app.store.saveItem('groups',{name,title:'T'+name,teachers,classIds:[]});app.store.data.groups.push({id:'alt',name:'E',classIds:[]});for(const s of['MUS','NEU'])app.store.saveItem('teachers',{short:s,lastName:'',firstName:'',email:''});app.render()");
await click('#add-entry');eq('ohne Lehrkraft alle',[await O(),await hint()],[['A','B','C','D','E'],'']);
eq('Reihenfolge',await ev("[...document.querySelectorAll('#entry-fields input')].slice(0,9).map(i=>i.name)"),['date','period','periodTo','teacher','group','class','substitute','subject','room']);
await ev("document.getElementById('entry-teacher').focus()");await type('MUS');eq('nur MUS',[await O(),await hint()],[['A','B'],'Nur Lerngruppen von MUS']);await shot('gsel');
await set('teacher','beis');eq('Gross/klein, zweite Lehrkraft',await O(),['B']);await set('teacher','BEIS, LANG');eq('zwei Abwesende',await O(),['B','C']);await set('teacher','MU');eq('halb getippt: alle, kein Hinweis',[(await O()).length,await hint()],[5,'']);
await set('teacher','NEU');eq('ohne Lerngruppen: alle mit Hinweis',[(await O()).length,await hint()],[5,'Keine eigenen hinterlegt, alle zur Auswahl']);
await set('teacher','MUS');await set('group','Z');await ev("document.getElementById('entry-group').focus();document.getElementById('entry-class').focus()");await click('#entry-fields .adopt-row .btn[title^="Lerngruppe"]');eq('uebernommen mit Lehrkraft',await ev("app.store.data.groups.find(g=>g.name==='Z').teachers"),'MUS');eq('gleich in der Auswahl',await O(),['A','B','Z']);
await set('group','C');await set('period','1');await click('#entry-next');eq('fremde Lerngruppe erlaubt',await ev('app.store.data.entries[0].group'),'C');eq('Weiter behaelt Eingrenzung',await O(),['A','B','Z']);await click('#entry-cancel');
await click('#plan-content [data-edit]');eq('Bearbeiten grenzt ein',await O(),['A','B','Z']);eq('Wert bleibt',await ev("document.getElementById('entry-group').value"),'C');await key('Escape',27);eq('unveraendert: Esc schliesst',await ev('[app.entryDialog.open,app.confirmDialog.open]'),[false,false]);
for(const W of[375,768,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});await click('#add-entry');await set('teacher','NEU');eq(W+' ohne Ueberlauf',await ev('app.entryDialog.scrollWidth>app.entryDialog.clientWidth'),false);await click('#entry-cancel')}
await T.end();
