import {start,S} from './lib.mjs';
const T=await start('ui'),{ev,eq,has,go,click,key,type,w,shot,s}=T;const D=n=>ev(`app.store.data.${n}`);
const dlg=()=>ev("document.getElementById('edit-dialog').open"),act=()=>ev("document.activeElement.id||document.activeElement.dataset.edit||document.activeElement.tagName");
await go('stammdaten/klassen');await click('#add-item');eq('Fokus im Feld',await act(),'edit-name');
await type('10b');await click('#edit-next');await type('5a');await click('#edit-next');eq('Dialog bleibt offen',await dlg(),true);await type('5b');await key('Enter',13);eq('Enter speichert',await dlg(),false);
eq('Sortierung',(await ev("app.store.sorted('classes')")).map(c=>c.name),['5a','5b','10b']);
const c=await D('classes');eq('Fokus nach Speichern',await act(),c[2].id);
await click('#add-item');await type('5a');await key('Enter',13);eq('Doppelt abgewiesen',[await dlg(),(await D('classes')).length],[true,3]);has('Grund',await ev("document.getElementById('edit-name').validationMessage"),'bereits vorhanden');
await key('Escape',27);eq('Escape fragt nach',[await dlg(),await ev('app.confirmDialog.open')],[true,true]);await click('#confirm-ok');eq('Verwerfen schliesst',await dlg(),false);
await click('#add-item');await type('   ');await key('s',83,2);eq('Leer abgewiesen (Strg+S)',(await D('classes')).length,3);await click('#edit-cancel');
await go('stammdaten/lerngruppen');await click('#add-item');await type('01DEU12-ÜG');
await ev(`document.querySelectorAll('[name=classIds]').forEach((b,i)=>b.checked=i<2)`);await shot('dlg');await key('s',83,2);
has('Klassen in Tabelle',await ev("document.querySelector('tbody').textContent"),'5a, 5b');
await go('stammdaten/klassen');await click(`[data-delete="${c[1].id}"]`);has('Hinweis auf Lerngruppe',await ev("document.getElementById('confirm-text').textContent"),'01DEU12-ÜG');
await key('Enter',13);eq('Enter bricht Loeschen ab',(await D('classes')).length,3);
await click(`[data-delete="${c[1].id}"]`);await click('#confirm-ok');eq('geloescht',[(await D('classes')).length,(await D('groups'))[0].classIds],[2,[c[2].id]]);eq('Fokus nach Loeschen',await act(),'add-item');
await go('stammdaten/faecher');await click('#add-item');await type('Deu');await ev("document.getElementById('edit-name').value='Deutsch'");await key('Enter',13);
await click('[data-edit]');await ev("document.getElementById('edit-name').value='Deutsch (neu)'");await key('Enter',13);eq('Bearbeiten',(await D('subjects')).map(x=>[x.short,x.name]),[['Deu','Deutsch (neu)']]);
await go('stammdaten/lehrkraefte');await click('#add-item');await type('Pa');await key('Enter',13);eq('Lehrkraft',(await D('teachers')).length,1);
await go('stammdaten/stundentafel');await click('#add-item');await type('1.');await ev("document.getElementById('edit-start').value='08:25';document.getElementById('edit-end').value='07:40'");await key('Enter',13);
has('Zeitwarnung ohne Block',await ev("document.querySelector('tbody').textContent"),'Ende liegt nicht nach');
await go('stammdaten');await ev("document.getElementById('school-name').focus()");await type('Testschule');eq('Schule',await D('school.name'),'Testschule');
await ev("document.getElementById('school-apiKey').focus()");await type('geheim');eq('Key verdeckt',await ev("document.getElementById('school-apiKey').type"),'password');await click('#master-content .check input');eq('Key sichtbar',await ev("document.getElementById('school-apiKey').type"),'text');await click('#master-content .check input');
await ev("history.back()");await w();eq('Zurueck',await ev('location.hash'),'#stammdaten/stundentafel');
await ev("for(let i=1;i<5;i++)app.store.saveItem('teachers',{short:'LH'+i,lastName:'Lehrkraft '+i,firstName:'Test'});1");
for(const[W,H]of[[1440,900],[768,1024],[375,700]])for(const th of['light','dark']){await s('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false});await ev(`app.store.setTheme('${th}');app.applyTheme()`);
for(const h of['stammdaten','stammdaten/lehrkraefte','stammdaten/stundentafel','stammdaten/lerngruppen','export']){await go(h);eq(`${W} ${th} ${h} kein Ueberlauf`,await ev('document.documentElement.scrollWidth>innerWidth'),false)}
await go('stammdaten/lehrkraefte');await shot(`l${W}-${th}`)}
await s('Emulation.setDeviceMetricsOverride',{width:768,height:1024,deviceScaleFactor:1,mobile:false});await go('stammdaten');await shot('schule');
// Wie bei echter Bedienung hat der Button vor dem Klick den Fokus.
for(const [view,open,field,root] of[['stammdaten/klassen','edit','edit-name','#master-content'],['plan','entry','entry-note','#plan-content']]){if(view==='plan')await ev("app.store.saveEntry({...Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,''])),date:'2099-01-12',period:'1'});1");await go(view);await ev(`(()=>{const b=document.querySelector('${root} [data-edit]');window.ID=b.dataset.edit;b.focus();b.click()})()`);await w();await ev(`document.getElementById('${field}').focus()`);await key('Enter',13);await w(200);eq('Fokus zurueck '+view,await ev('document.activeElement.dataset.edit===ID'),true)}
await T.end();
