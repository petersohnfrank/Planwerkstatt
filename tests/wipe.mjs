import {start} from './lib.mjs';
const T=await start('wipe'),{ev,eq,has,go,click,w,s,shot,notice}=T;
const keys=()=>ev("Object.keys(localStorage).sort()");
await go('export');eq('leeres Log: kein Button',await ev('app.clearLogButton.offsetParent===null'),true);
await ev("app.store.updateSchool('apiKey','GEHEIM');app.store.updateSchool('name','Testschule');app.store.saveItem('teachers',{short:'Pa',lastName:'Paul',firstName:'',email:'p@example.org'});app.store.saveEntry({...Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,''])),date:'2099-01-12',period:'1',teacher:'Pa'});app.store.addLog('Test','x','y');app.store.addLog('Test','x','y');app.store.setTheme('dark');app.store.updateSetting('zoom',125);app.store.isSphLocked=true;localStorage.setItem('vertretungsplan.data.defekt','alt');localStorage.setItem('fremd','bleibt');app.render()");
await click('#clear-log');has('Rueckfrage',await ev("document.getElementById('confirm-text').textContent"),'Anzahl: 2');await click('#confirm-dialog [value=cancel]');eq('Abbruch',await ev('app.store.data.exportLog.length'),2);
await click('#clear-log');await click('#confirm-ok');eq('Log weg, Rest da',await ev('[app.store.data.exportLog.length,app.store.data.entries.length,app.store.data.teachers.length,JSON.parse(localStorage.getItem("vertretungsplan.data")).exportLog.length]'),[0,1,1,0]);has('Leertext',await ev('app.logContent.textContent'),'Noch keine Exporte');
await go('stammdaten');await go('einstellungen/daten');await shot('wipe');await click('#wipe-data');has('Warnt vor Sperre',await ev("document.getElementById('confirm-text').textContent"),'noch gesperrt');await click('#confirm-dialog [value=cancel]');eq('Abbruch behaelt alles',(await keys()).length,5);
// Die App lädt nach dem Löschen neu; unter Last dauert das unterschiedlich lange.
await ev('window.isOldPage=true');await click('#wipe-data');await ev("document.querySelector('#confirm-ok').click()");for(let i=0;i<100;i++){await w(100);if(await ev("!window.isOldPage&&typeof app!=='undefined'&&document.readyState==='complete'").catch(()=>false))break}await w(200);
eq('nur fremder Schluessel bleibt',await keys(),['fremd']);has('Meldung',await notice(),'aus diesem Browser gelöscht');
eq('App leer und Standard',await ev("[app.store.hasData(),app.store.data.settings.zoom,app.store.theme,app.store.data.school.apiKey]"),[false,100,'system','']);
eq('nichts mehr in der Seite',await ev("/GEHEIM|Paul|Testschule/.test(document.documentElement.outerHTML)||[...document.querySelectorAll('input')].some(i=>/GEHEIM|Testschule/.test(i.value))"),false);
for(const v of['plan','stammdaten','export','einstellungen'])await go(v);eq('Umsehen speichert nichts',await keys(),['fremd']);
await s('Page.reload');await w(700);eq('Meldung nur einmal',await ev("document.querySelectorAll('.notice').length"),0);
await ev("app.store.saveItem('classes',{name:'5a'});1");eq('danach normal nutzbar',await keys(),['fremd','vertretungsplan.data']);
await ev("app.store.wipe=()=>false;1");await go('einstellungen/daten');await click('#wipe-data');await click('#confirm-ok');has('Fehlschlag ehrlich',await notice(),'nicht vollständig');
await T.end();
