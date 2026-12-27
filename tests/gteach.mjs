import {start} from './lib.mjs';
const T=await start('gteach'),{ev,eq,has,go,click,w,s,shot,notice,file}=T;
const H='Halbjahr,Name,LUSD-Name,Thema,ZweigA/B/----C/D/----,"# Lernende",Klasse(n),Stufe(n),Lehrkraft,Optionen\n';
const L=()=>ev("Object.fromEntries(app.store.data.groups.map(g=>[g.name,g.teachers]))"),imp=(n,c)=>file('#import-csv',n,H+c);
await ev("app.store.saveItem('teachers',{short:'Mus',lastName:'P',firstName:'',email:''});app.store.saveItem('groups',{name:'ALT',title:'',classIds:[]});1");
await go('stammdaten/lerngruppen');eq('alte Lerngruppe ohne Feld anzeigbar',await ev("document.querySelector('#master-content tbody tr').cells[2].textContent"),'–');
await imp('a.csv','98/99-1,"Lernfeld 10",12FB-LF10-MUS01,,B,4,12FBa,12,"MUS BEIS",\n98/99-1,X,12FB-LF12-KnLa01,,B,13,,12,"LANG KNOP",\n98/99-1,Y,G3,,B,1,,12,LANG,\n98/99-1,Y,G3,,B,1,,12,"LANG MUS",\n1,Z,G4,,,,,,,\n');
has('unbekannte Kuerzel',await ev("document.getElementById('import-preview').textContent"),'Noch nicht unter „Lehrkräfte“: BEIS, LANG, KNOP.');await shot('gteach');await click('#import-ok');
eq('uebernommen',await L(),{ALT:undefined,'12FB-LF10-MUS01':'MUS, BEIS','12FB-LF12-KnLa01':'LANG, KNOP',G3:'LANG, MUS',G4:''});eq('keine Lehrkraft ungefragt angelegt',await ev('app.store.data.teachers.length'),1);await shot('gteach2');
await imp('b.csv','1,,12FB-LF10-MUS01,,,,,,,\n1,,G3,,,,,,MUS,\n');await click('#import-ok');let g=await L();eq('Teil: leer behaelt, neu ersetzt',[g['12FB-LF10-MUS01'],g.G3],['MUS, BEIS','MUS']);
await imp('c.csv','1,,G3,,,,,,,\n');await click('#import-form [value=full]');await click('#import-ok');eq('Voll ersetzt auch Lehrkraft',await L(),{G3:''});
await click('#master-content [data-edit]');await ev("document.getElementById('edit-teachers').value='MUS, LANG'");await click('#edit-form [type=submit]');eq('von Hand aenderbar',await L(),{G3:'MUS, LANG'});
const f=await ev('JSON_Handler.serialize(app.store.data)');await file('#open-file','g.json',f);await click('#confirm-ok');eq('in JSON-Datei',await L(),{G3:'MUS, LANG'});
for(const W of[375,768,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});await w();eq(W+' Ueberlauf',await ev('document.documentElement.scrollWidth>innerWidth'),false)}
await T.end();
