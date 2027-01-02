// Dateien aller veröffentlichten Versionen bleiben lesbar; neuere Daten werden nicht überschrieben.
import {start} from './lib.mjs';import fs from 'node:fs';
const T=await start('formats'),{ev,eq,has,go,click,file,notice,s,w,shot}=T;
const until=async(n,x)=>{for(let i=0;i<100;i++){try{if(await ev(x))return}catch{}await w(50)}eq('Warten auf '+n,false,true)};
const set=(k,v)=>ev(`localStorage.setItem('vertretungsplan.${k}',${JSON.stringify(v)})`),get=k=>ev(`localStorage.getItem('vertretungsplan.${k}')`);
const reload=async()=>{await s('Page.reload');await w(400);await until('Start',"typeof app!=='undefined'")};
const dir=new URL('./files/',import.meta.url),read=n=>fs.readFileSync(new URL(n,dir),'utf8'),files=fs.readdirSync(dir).filter(n=>n.endsWith('.json'));
// Alle Beispieldateien, geprüft am Inhalt und nicht nur auf fehlerfreies Lesen
for(const n of files){
  const text=await ev(`(async()=>{let t=${JSON.stringify(read(n))};const e=Vault.parseDocument(t);if(e)t=await(await Vault.unlock(e,'beispiel-passwort')).vault.openDocument(e);window.D=JSON_Handler.parse(t);const again=JSON_Handler.parse(JSON_Handler.serialize(D));return JSON.stringify(again)===JSON.stringify(D)})()`);eq(n+' Rundlauf',text,true);
  eq(n+' Inhalt',await ev("[D.school.name,D.school.apiKey,D.teachers[0].lastName,D.subjects[0].name,D.periods[0].start,D.classes[0].name,D.groups[0].classIds[0]===D.classes[0].id,D.rooms[0].name,D.noteTemplates[0].text,D.kindTemplates[0].text,D.absenceNotes[0].types,D.entries[0].date,D.entries[0].period,D.entries[0].note,D.absences[0].periodFrom,D.notifications[0].entries[0].text,D.exportLog[0].status,D.settings.zoom,D.settings.emailNotifications]"),
    ['Beispielschule','BEISPIEL-KEY','Müller','Deutsch','09:10','5a',true,'Nr. 28 (Bauteil C)','Aufgaben im Schulportal','Projekttag',['teacher'],'2099-01-12','1-2','Stunde; "vorgezogen"','2','Stunde 1 - 2','Erfolgreich',125,false]);
  // Ab 0.13.0 enthalten die Beispieldateien einen gefüllten Stundenplan.
  if(Number(n.split('.')[1])>=13||Number(n.split('.')[0])>0)eq(n+' Stundenplan',await ev("(()=>{const t=D.timetables[0],[a,b]=t.courses,s=t.supervisions[0],l=t.locks[0];return[t.name,t.blocks[0].name,a.subjectId===D.subjects[0].id,a.teacherIds[0]===D.teachers[0].id,a.cycleId===D.cycles[0].id,a.classFactor,a.duration,a.distribution,b.isAuto,b.blockId===t.blocks[0].id,t.lessons.map(x=>[x.courseId,x.blockId,x.day,x.periodIds[0]===D.periods[1].id]),s.areaId===D.supervisionAreas[0].id,s.day,s.periodId===D.periods[0].id,l.type,l.targetId===D.rooms[0].id,l.day,D.notifications[0].entries[0].id===D.entries[0].id]})()"),
    ['Beispielplan','A',true,true,true,'0.500',3,[2,1],true,true,[['beispiel-uv-1','',1,true],['','beispiel-block',5,true]],true,2,true,'room',true,3,true]);
}
// Unbekannte Felder neuerer Versionen überleben Öffnen, Bearbeiten und Speichern
const X=JSON.parse(read('0.10.0.json'));X.neueListe=[{a:1}];for(const o of[X.school,X.settings,X.teachers[0],X.entries[0],X.absences[0],X.notifications[0],X.exportLog[0]])o.neu='bleibt';
await file('#open-file','x.json',JSON.stringify(X).replace('"neueListe"','"__proto__":{"boese":1},"neueListe"'));
await ev("(()=>{const e=app.store.data.entries[0];app.store.saveEntry({...Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,e[f.key]])),note:'geändert'},e.id);app.store.updateSetting('zoom',100)})()");await reload();
eq('unbekannte Felder bleiben',await ev("(()=>{const d=app.store.data;return[d.neueListe,d.entries[0].note,...[d.school,d.settings,d.teachers[0],d.entries[0],d.absences[0],d.notifications[0],d.exportLog[0]].map(o=>o.neu),d.boese===undefined]})()"),[[{a:1}],'geändert',...Array(7).fill('bleibt'),true]);
eq('nicht im SPH-Export',await ev("SPH_Export.toCsv(app.store.data.entries).includes('bleibt')"),false);
await file('#import-master','m.json',read('0.9.0.json'));await click('#confirm-ok');eq('Stammdaten-Import lässt Unbekanntes',[await ev('app.store.data.neueListe'),await ev('app.store.data.entries[0].note')],[[{a:1}],'geändert']);
// Mehrere Formatschritte auf einmal, wie nach übersprungenen Versionen
const steps="Migrations.STEPS.push(d=>{d.teachers.forEach(t=>{t.lastName+='-2'})},d=>({...d,teachers:d.teachers.map(t=>({...t,lastName:t.lastName+'-3'}))}))";
const A=read('0.9.0.json');await set('data',A);await ev(steps+';app.store.load();app.render();app.notifyVersionChange()');
eq('alle Schritte in Reihenfolge',[await ev('app.store.data.teachers[0].lastName'),await ev('Migrations.VERSION')],['Müller-2-3',3]);has('Meldung',await notice(),'Sicherung unter');eq('Original gesichert',await get('sicherung'),A);
await ev('app.store.persist()');eq('neues Format gespeichert',await ev("JSON.parse(localStorage.getItem('vertretungsplan.data')).version"),3);await ev('app.store.load()');eq('nicht doppelt umgestellt',await ev('app.store.data.teachers[0].lastName'),'Müller-2-3');
await ev(`(()=>{const d=JSON.parse(${JSON.stringify(A)});d.version=2;window.Z=JSON_Handler.parse(JSON.stringify(d)).teachers[0].lastName})()`);eq('nur fehlende Schritte',await ev('Z'),'Müller-3');
await file('#open-file','alt.json',A);await click('#confirm-ok');has('Datei nennt Version',await notice(),'aus Version 0.9.0');eq('Datei umgestellt',await ev('app.store.data.teachers[0].lastName'),'Müller-2-3');
await go('einstellungen/daten');eq('Sicherung angeboten',await ev("!!document.getElementById('save-backup').offsetParent"),true);await click('#save-backup');let f;for(let i=0;i<100&&!(f=fs.readdirSync(T.dl).find(n=>n==='vertretungsplan_sicherung.json'));i++)await w(50);await w(150);const B=JSON.parse(fs.readFileSync(`${T.dl}/${f}`,'utf8'));eq('Sicherung ohne API-Key',[B.version,B.teachers[0].lastName,B.school.apiKey],[1,'Müller','']);
// Verschlüsselter Stand: Sicherung bleibt verschlüsselt
await ev('localStorage.clear()');const C=read('0.10.0-verschluesselt.json');await set('tresor',C);await reload();await until('Passwortdialog','app.unlockDialog.open');await ev(steps+";document.getElementById('unlock-secret').value='beispiel-passwort'");await click('#unlock-submit');await until('offen','!app.store.isLocked');
eq('verschlüsselt umgestellt und gesichert',[await ev('app.store.data.teachers[0].lastName'),(await get('sicherung'))===C,await ev('app.store.storage.hasPlainLeftovers')],['Müller-2-3',true,false]);
await set('sicherung',A);eq('lesbare Sicherung gilt als Klartextrest',await ev('app.store.storage.hasPlainLeftovers'),true);
eq('kein Platz für Sicherung wird gemeldet',await ev(`(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('voll')};app.store.unlock(app.store.storage.vault,${JSON.stringify(A)});Storage.prototype.setItem=o;app.notifyVersionChange();return document.querySelector('.notice span').textContent.includes('fehlte')})()`),true);
// Neuere Daten: gesperrt, unverändert, verständliche Meldung
const N=JSON.stringify({...JSON.parse(A),version:99,appVersion:'7.0.0',teachers:undefined});
for(const[n,k,v]of[['Klartext','data',N],['Hülle','tresor',JSON.stringify({app:'vertretungsplan',encryption:99,appVersion:'7.0.0'})]]){
  await ev('localStorage.clear()');await set(k,v);await reload();has(n+' neuer: Hinweis',await ev("app.outdatedDialog.open&&document.getElementById('outdated-text').textContent"),'Version 7.0.0');
  await ev("app.store.saveItem('classes',{name:'X'});app.outdatedDialog.close();1");await T.key('s',83,2);await w(150);eq(n+' neuer: nichts überschrieben',[await get(k),await ev('Object.keys(localStorage)'),await ev('app.outdatedDialog.open'),await ev('app.main.hidden')],[v,['vertretungsplan.'+k],true,true]);
}
await shot('outdated');await ev('localStorage.clear()');await reload();await file('#open-file','n.json',N);has('neuere Datei',await notice(),'(7.0.0). Bitte die App aktualisieren');
// Ein anderer Tab mit neuerer App speichert
await ev("app.store.saveItem('classes',{name:'5a'});1");await set('data',N);await ev("dispatchEvent(new StorageEvent('storage',{key:'vertretungsplan.data',newValue:'x'}))");await w(200);await ev("app.store.persist();1");eq('neuerer zweiter Tab',[await ev('app.outdatedDialog.open'),(await get('data'))===N],[true,true]);
await T.end();
