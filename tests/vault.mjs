// Passwortschutz im Browser: einrichten, sperren, entsperren, merken, ändern, ausschalten.
import {start} from './lib.mjs';
const T=await start('vault'),{ev,eq,has,go,click,key,w,s,shot,notice}=T;
const PW='korrekt pferd batterie',keys=()=>ev("Object.keys(localStorage).sort()"),raw=()=>ev("Object.values(localStorage).join('')");
const text=q=>ev(`document.querySelector(${JSON.stringify(q)}).textContent`),shown=q=>ev(`!!document.querySelector(${JSON.stringify(q)}).offsetParent`);
const until=async(n,x)=>{for(let i=0;i<100;i++){if(await ev(x))return;await w(50)}eq('Warten auf '+n,false,true)};
const set=(id,v)=>ev(`(()=>{const e=document.getElementById('${id}');if(e.type==='checkbox')e.checked=${v===true};else e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
const reload=async()=>{await s('Page.reload');await w(400);await until('Start',"typeof app!=='undefined'&&(app.unlockDialog.open||!app.store.isLocked)")};
const unlock=async p=>{await set('unlock-secret',p);await click('#unlock-submit');await until('Antwort',"!document.getElementById('unlock-submit').disabled")};
const names=()=>ev("app.store.data.teachers.map(t=>t.lastName)");
const setup=async p=>{await set('protect-password',p);await set('protect-repeat',p);await click('#protect-submit');await until('Code',"!!app.pendingVault");const c=await text('#protect-code');await set('protect-noted',true);await click('#protect-submit');await until('fertig',"!app.protectDialog.open");return c};
// Baustein, unabhängig vom Speicherort
eq('Datensatz-Rundlauf, Vertauschen und Ändern fallen auf',await ev(`(async()=>{const{vault}=await Vault.create('x'.repeat(12));const a=await vault.seal('Müller 😀','entries:1');const b=await vault.seal('Müller 😀','entries:1');
const bad=async(x,c)=>{try{await vault.open(x,c);return'offen'}catch(e){return e.message===Vault.DAMAGED}};const flip={...a,data:(a.data[0]==='A'?'B':'A')+a.data.slice(1)};
return[await vault.open(a,'entries:1'),a.data!==b.data&&a.iv!==b.iv,await bad(a,'entries:2'),await bad(flip,'entries:1'),vault.key.extractable]})()`),['Müller 😀',true,true,true,false]);
eq('grosse Daten',await ev("(async()=>{const{vault}=await Vault.create('x'.repeat(12));const t='ä'.repeat(1500000);return await vault.openDocument(Vault.parseDocument(await vault.sealDocument(t)))===t})()"),true);
eq('Code: Form und Schreibweise',await ev("[/^([0-9A-HJKMNP-TV-Z]{5}-){4}[0-9A-HJKMNP-TV-Z]{5}$/.test(Vault.createRecoveryCode()),Vault.normalizeSecret('recovery',' ab-O1 il'),Vault.normalizeSecret('password',' a ')]"),[true,'AB0111',' a ']);
eq('unbrauchbare Huellen',await ev("(()=>{const t=x=>{try{return Vault.parseDocument(JSON.stringify(x))}catch(e){return e.message.includes('neueren')?'neu':'defekt'}};const a='vertretungsplan';return[t({app:a}),t({app:a,encryption:2}),t({app:a,encryption:1}),t(null)]})()"),[null,'neu','defekt',null]);
// Hinweis
eq('leere App ohne Hinweis',await shown('#protection-hint'),false);
await ev("app.store.updateSchool('apiKey','GEHEIM');app.store.saveItem('teachers',{short:'Pa',lastName:'Paulsen',firstName:'',email:''});localStorage.setItem('vertretungsplan.data.defekt','Altbestand');app.render()");
eq('Hinweis mit Daten',await shown('#protection-hint'),true);await shot('vault-hint');
await click('#protection-hint-later');eq('Später',await shown('#protection-hint'),false);
// Einrichten
await go('einstellungen/sicherheit');eq('Buttons ohne Schutz',[await shown('#setup-password'),await shown('#lock-app'),await shown('#remove-password'),await shown('#remember-row')],[true,false,false,false]);
await click('#setup-password');await set('protect-password','neunzeich');await set('protect-repeat','neunzeich');await click('#protect-submit');has('zu kurz',await ev("document.getElementById('protect-password').validationMessage"),'mindestens 10');
await set('protect-password',PW);await set('protect-repeat',PW+'x');await click('#protect-submit');has('ungleich',await ev("document.getElementById('protect-repeat').validationMessage"),'nicht überein');
await set('protect-repeat',PW);await click('#protect-submit');await until('Code','!!app.pendingVault');await shot('vault-code');
await click('#protect-submit');eq('Code muss notiert sein',[await ev('app.protectDialog.open'),await ev('app.store.isProtected')],[true,false]);
await ev("window.print=()=>{dispatchEvent(new Event('beforeprint'));window.P=app.printArea.textContent;dispatchEvent(new Event('afterprint'))};1");await click('#protect-print');eq('Druck enthält Code, danach leer',[await ev("P.includes(document.getElementById('protect-code').textContent)"),await ev('app.printArea.textContent')],[true,'']);
await key('Escape',27);eq('Esc fragt nach',await ev('app.confirmDialog.open'),true);await click('#confirm-ok');eq('Abbruch ändert nichts',[await ev('app.store.isProtected'),await ev('app.pendingVault'),await text('#protect-code')],[false,null,'']);
await click('#setup-password');const code=await setup(PW);
eq('Schlüssel nach Einschalten',await keys(),['vertretungsplan.data.defekt','vertretungsplan.tresor']);has('Hinweis auf Klartextrest',await notice(),'unverschlüsselter Stand');
await click('#notices .btn');await click('#confirm-ok');eq('Rest gelöscht',await keys(),['vertretungsplan.tresor']);
eq('nichts lesbar',/GEHEIM|Paulsen|Altbestand/.test(await raw())||(await raw()).includes(code),false);
await ev("for(let i=0;i<20;i++)app.store.saveItem('teachers',{short:'T'+i,lastName:'Neu'+i,firstName:'',email:''});1");eq('gespeichert',await ev('app.store.storage.whenSaved()'),true);
// Sperren und entsperren
await click('#lock-app');await w(400);await until('Sperre',"typeof app!=='undefined'&&app.unlockDialog.open");await shot('vault-lock');
eq('gesperrt: nichts in der Seite',[await ev("/GEHEIM|Paulsen|Neu19/.test(document.documentElement.outerHTML)"),await names(),await ev('app.main.hidden')],[false,[],true]);
const before=await raw();await ev("app.store.saveItem('classes',{name:'X'});app.store.persist();1");await key('s',83,2);await key('Escape',27);await key('Escape',27);await key('Escape',27);await w(200);
eq('gesperrt wird nichts überschrieben, Dialog bleibt',[(await raw())===before,await ev('app.unlockDialog.open')],[true,true]);
await unlock('falsches passwort');has('falsch',await text('#unlock-problem'),'falsch');eq('bleibt gesperrt',await ev('app.store.isLocked'),true);
await unlock(PW);eq('entsperrt',[await ev('app.unlockDialog.open'),(await names()).length,await ev('app.store.data.school.apiKey'),await ev('app.main.hidden'),await ev('app.unlockSecret.value')],[false,21,'GEHEIM',false,'']);
// Merken
await set('setting-remember',true);await ev("app.rememberCheckbox.dispatchEvent(new Event('change'))");await until('gemerkt','app.isDeviceRemembered');eq('gemerkt: kein Sperren-Button',await shown('#lock-app'),false);
await reload();eq('ohne Passwort offen',[await ev('app.unlockDialog.open'),(await names()).length],[false,21]);
// Passwort ändern
const old=await ev("localStorage.getItem('vertretungsplan.tresor')");await go('einstellungen/sicherheit');await click('#setup-password');const code2=await setup('zehnzeiche');
eq('neuer Schlüssel und Code',[code===code2,await ev(`Vault.parseDocument(${JSON.stringify(old)}).keyId===app.store.storage.vault.keyId`)],[false,false]);
await reload();eq('Gerät bleibt gemerkt',(await names()).length,21);await go('einstellungen/sicherheit');
await ev("app.setRemembered(false)");await reload();await unlock(PW);eq('altes Passwort gilt nicht',await ev('app.store.isLocked'),true);await unlock(code);eq('alter Code gilt nicht',await ev('app.store.isLocked'),true);
await unlock(code2.toLowerCase().replaceAll('-',' '));eq('Code öffnet',await ev('app.store.isLocked'),false);has('rät zu neuem Passwort',await notice(),'neues Passwort');
// Änderungen aus einem anderen Tab
await ev("(async()=>{const d=JSON.parse(JSON_Handler.serialize(app.store.data));d.teachers=d.teachers.slice(0,2);const t=await app.store.storage.vault.sealDocument(JSON.stringify(d));localStorage.setItem('vertretungsplan.tresor',t);dispatchEvent(new StorageEvent('storage',{key:'vertretungsplan.tresor',newValue:t}))})()");await w(200);eq('anderer Tab übernommen',(await names()).length,2);
// Speicherfehler beim Ändern: bisheriger Schutz gilt weiter
eq('Speicher voll',await ev("(async()=>{const o=Storage.prototype.setItem,k=app.store.storage.vault.keyId;Storage.prototype.setItem=()=>{throw Error('voll')};const{vault}=await Vault.create('y'.repeat(12));const r=await app.store.storage.protect(vault);Storage.prototype.setItem=o;return[r,app.store.storage.vault.keyId===k,Vault.parseDocument(localStorage.getItem('vertretungsplan.tresor')).keyId===k]})()"),[false,true,true]);
// Ausschalten
await go('einstellungen/sicherheit');await ev('app.store.persist()');await click('#remove-password');await click('#confirm-ok');await until('aus','!app.store.isProtected');eq('wieder lesbar',[await keys(),(await raw()).includes('Paulsen')],[['vertretungsplan.data'],true]);
// Defekter Tresor wird gesichert, nicht überschrieben
await ev("localStorage.setItem('vertretungsplan.tresor','{kaputt')");await reload();has('defekt gemeldet',await notice(),'nicht lesbar');eq('Sicherung',await ev("localStorage.getItem('vertretungsplan.tresor.defekt')"),'{kaputt');
// Alles löschen vom Sperrbildschirm aus
await go('einstellungen/sicherheit');await click('#setup-password');await setup(PW);await ev('app.setRemembered(true)');await ev('app.setRemembered(false)');await reload();await click('#unlock-wipe');await click('#confirm-ok');await w(900);await until('neu',"typeof app!=='undefined'");eq('alles gelöscht',[await keys(),await ev('app.unlockDialog.open'),await ev('app.store.hasData()')],[[],false,false]);
await T.end();
