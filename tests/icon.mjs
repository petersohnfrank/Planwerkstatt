import {start} from './lib.mjs';
const T=await start('icon'),{ev,eq,go,w,s,shot}=T;
await ev(`(()=>{app.store.saveItem('teachers',{short:'Pa',lastName:'Paul',firstName:'A'});for(let i=1;i<6;i++)app.store.saveEntry({...Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,''])),date:'2099-01-12',period:i+'-'+(i+1),class:'5a',teacher:'Pa',substitute:'Li',room:'R1',kind:'Vertretung',note:'Aufgaben im Schulportal'});app.render()})()`);
const info=q=>ev(`(()=>{const b=document.querySelector('${q}'),r=b.querySelector('use').getBoundingClientRect();return[b.title,b.getAttribute('aria-label'),b.textContent,b.offsetWidth,b.offsetHeight,r.width>5&&r.height>5]})()`);
eq('Bearbeiten',await info('#plan-content [data-edit]'),['Bearbeiten','Eintrag Mo., 12.01.2099, Stunde 1 - 2, 5a, Pa bearbeiten','',33,33,true]);
eq('Loeschen',await info('#plan-content [data-delete]'),['Löschen','Eintrag Mo., 12.01.2099, Stunde 1 - 2, 5a, Pa löschen','',33,33,true]);
for(const[W,th]of[[1440,'light'],[768,'dark'],[375,'light']]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:500,deviceScaleFactor:1,mobile:false});await ev(`app.store.setTheme('${th}');app.applyTheme()`);await w();eq(W+' nebeneinander, kein Ueberlauf',await ev("(()=>{const y=q=>document.querySelector('#plan-content '+q).getBoundingClientRect().top;return[y('[data-edit]')===y('[data-delete]'),document.documentElement.scrollWidth>innerWidth]})()"),[true,false]);await shot('i'+W)}
await go('stammdaten/lehrkraefte');eq('Stammdaten',await info('#master-content [data-delete]'),['Löschen','Pa löschen','',33,33,true]);
await T.end();
