import {start} from './lib.mjs';
const T=await start('group'),{ev,eq,has,go,click,key,w,s,shot,file}=T;
const set=v=>ev(`(()=>{const i=document.getElementById('entry-group');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}));i.focus();document.getElementById('entry-room').focus()})()`);
const btns=()=>ev("[...document.getElementById('entry-group').parentElement.querySelectorAll('.btn')].map(b=>b.title)"),G=()=>ev("app.store.data.groups.map(({id,...g})=>g)");
await ev("app.store.saveItem('classes',{name:'5a'});app.render()");
await click('#add-entry');await set('01DEU12-ÜG, 02MAT');eq('je Gruppe ein Button',await btns(),['Lerngruppe „01DEU12-ÜG“ in die Stammdaten übernehmen','Lerngruppe „02MAT“ in die Stammdaten übernehmen']);await shot('group');
await ev("document.getElementById('entry-group').parentElement.querySelector('.btn').click()");await w();eq('uebernommen, ohne Klassen',await G(),[{name:'01DEU12-ÜG',subject:'',title:'',teachers:'',classIds:[]}]);eq('andere bleibt angeboten',(await btns()).length,1);
await set('01deu12-üg');eq('bekannt ohne Button',await btns(),[]);await set('Fremd');await ev("document.getElementById('entry-period').value='1'");await key('Enter',13);eq('ohne Klick nicht uebernommen',[(await G()).length,await ev('app.store.data.entries[0].group')],[1,'Fremd']);
await click('#add-entry');eq('als Vorschlag',await ev("[...document.querySelectorAll('#entry-group-list option')].map(o=>o.value)"),['01DEU12-ÜG']);await click('#entry-cancel');
await go('stammdaten/lerngruppen');has('in der Liste',await ev('app.masterContent.textContent'),'01DEU12-ÜG');await click('#master-content [data-edit]');await click('#edit-fields [type=checkbox]');await click('#edit-form [type=submit]');eq('Klasse nachtragbar',(await G())[0].classIds.length,1);
await go('stammdaten/klassen');await click('#master-content [data-delete]');await click('#confirm-ok');eq('Klasse loeschen raeumt auf',(await G())[0].classIds,[]);
const f=await ev('JSON_Handler.serialize(app.store.data)');await file('#open-file','g.json',f);await click('#confirm-ok');eq('Datei-Rundlauf',await G(),[{name:'01DEU12-ÜG',subject:'',title:'',teachers:'',classIds:[]}]);
for(const W of[375,768,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});await go('plan');await click('#add-entry');await set('01DEU12-ÜG-X, 02MAT12-ABCDEFG');eq(W+' ohne Ueberlauf',await ev('app.entryDialog.scrollWidth>app.entryDialog.clientWidth'),false);await click('#entry-cancel')}
await T.end();
