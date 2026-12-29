// Verschlüsselte und unverschlüsselte Dateien speichern und öffnen.
import {start} from './lib.mjs';import fs from 'node:fs';
const T=await start('vaultfile'),{ev,eq,has,go,click,key,w,s,file,notice,shot}=T;
const until=async(n,x)=>{for(let i=0;i<100;i++){if(await ev(x))return;await w(50)}eq('Warten auf '+n,false,true)};
const PW='korrekt pferd batterie',D=()=>ev("[app.store.data.teachers.map(t=>t.lastName),app.store.data.school.apiKey,app.store.isProtected]");
const save=async()=>{for(const f of fs.readdirSync(T.dl).filter(n=>n.startsWith('vertretungsplan_')))fs.rmSync(T.dl+'/'+f);await key('s',83,2);let f;for(let i=0;i<100&&!(f=fs.readdirSync(T.dl).find(n=>/^vertretungsplan_.*\.json$/.test(n)));i++)await w(50);await w(150);return fs.readFileSync(T.dl+'/'+f,'utf8')};
// file() wartet auf eine Meldung; hier erscheint stattdessen der Passwortdialog.
const pick=async(q,n,c)=>{const p=T.dl+'/'+n;fs.writeFileSync(p,c);await click(q);const r=await s('Runtime.evaluate',{expression:"document.getElementById('file-input')"});await s('DOM.setFileInputFiles',{files:[p.replaceAll('/','\\')],objectId:r.result.objectId});await until('Dialog','app.unlockDialog.open||app.confirmDialog.open')};
const unlock=async p=>{await ev(`app.unlockSecret.value=${JSON.stringify(p)}`);await click('#unlock-submit');await until('Antwort',"!document.getElementById('unlock-submit').disabled")};
await ev("app.store.updateSchool('number','0000');app.store.updateSchool('apiKey','GEHEIM');app.store.saveItem('teachers',{short:'Pa',lastName:'Paulsen',firstName:'',email:''});app.render()");
const plain=await save();eq('ohne Passwort: lesbar, aber ohne Key',[plain.includes('Paulsen'),plain.includes('GEHEIM')],[true,false]);has('Meldung nennt Key',await notice(),'API-Key ist nicht enthalten');eq('Key bleibt in der App',(await D())[1],'GEHEIM');
await file('#open-file','p.json',plain);await click('#confirm-ok');eq('eigene Datei behält Key',await D(),[['Paulsen'],'GEHEIM',false]);
await file('#open-file','andere.json',plain.replace('"0000"','"9999"'));await click('#confirm-ok');eq('andere Schule erbt keinen Key',(await D())[1],'');
await ev("app.store.updateSchool('number','0000');app.store.updateSchool('apiKey','GEHEIM');1");
await ev(`(async()=>{const{vault}=await Vault.create('${PW}');return app.store.storage.protect(vault)})()`);await ev('app.render()');
const sealed=await save();eq('verschlüsselte Datei',[/GEHEIM|Paulsen/.test(sealed),JSON.parse(sealed).encryption,JSON.parse(sealed).app],[false,1,'vertretungsplan']);
await ev("app.store.saveItem('teachers',{short:'Li',lastName:'Lindner',firstName:'',email:''});1");
await file('#open-file','s.json',sealed);eq('gleicher Schlüssel fragt nicht',await ev('app.unlockDialog.open'),false);await click('#confirm-ok');await w(200);eq('geöffnet',await D(),[['Paulsen'],'GEHEIM',true]);
await file('#open-file','p.json',plain);await click('#confirm-ok');await w(200);eq('Klartextdatei hebt Schutz nicht auf',[(await D())[2],await ev("localStorage.getItem('vertretungsplan.data')")],[true,null]);
// Fremder Browser: noch ohne Schutz
await ev('app.store.storage.unprotect()');await ev("app.store.data=Store.createEmptyData();app.store.persist();app.store.saveItem('teachers',{short:'X',lastName:'Vorher',firstName:'',email:''});app.render()");
await pick('#open-file','s.json',sealed);await shot('vaultfile');await click('#unlock-cancel');await w(100);eq('Abbruch ändert nichts',await D(),[['Vorher'],'',false]);
await pick('#open-file','s.json',sealed);await unlock('falsch falsch');has('falsch',await ev("document.getElementById('unlock-problem').textContent"),'falsch');await unlock(PW);await until('Rückfrage','app.confirmDialog.open');await click('#confirm-ok');await until('offen','app.store.isProtected');await w(100);
eq('Datei und Schutz übernommen',[await D(),await ev("Object.keys(localStorage)")],[[['Paulsen'],'GEHEIM',true],['vertretungsplan.tresor']]);await until('Meldung',"document.querySelector('.notice span')?.textContent.includes('Passwort der Datei')");has('Meldung',await notice(),'Passwort der Datei');
// Nur Stammdaten: Schutz des Browsers bleibt
await ev('app.store.storage.unprotect()');await ev("app.store.updateSchool('apiKey','');app.store.data.teachers=[];app.store.persist();app.render()");
await go('stammdaten');await pick('#import-master','s.json',sealed);eq('kein Merken beim Stammdaten-Import',await ev("document.getElementById('unlock-remember-row').hidden"),true);await unlock(PW);await until('Rückfrage','app.confirmDialog.open');await click('#confirm-ok');await w(200);eq('Stammdaten übernommen, Schutz unverändert',await D(),[['Paulsen'],'GEHEIM',false]);
// Beschädigte und neuere Dateien
await file('#open-file','neu.json',JSON.stringify({...JSON.parse(sealed),encryption:9}));has('neuere Version',await notice(),'neueren Version');
const J=JSON.parse(sealed);J.payload.data='AAAA'+J.payload.data.slice(4);await pick('#open-file','bad.json',JSON.stringify(J));await unlock(PW);has('beschädigt',await ev("document.getElementById('unlock-problem').textContent"),'beschädigt');await click('#unlock-cancel');
await T.end();
