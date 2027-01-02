// Reiter „Vorlagen“: eigene Ansicht für Hinweisvorlagen, Arten und Bemerkungsvorlagen.
import {start} from './lib.mjs';
const T=await start('templates'),{ev,eq,has,go,click,w,s,shot}=T;
const nav=()=>ev("[...document.querySelectorAll('[data-view]:not([hidden]) .sub-nav a')].map(a=>a.firstChild.data)"),title=()=>ev("document.querySelector('[data-view]:not([hidden]) h3')?.textContent"),tab=()=>ev("document.querySelector('.app-nav [aria-current]').textContent");
const shown=()=>ev("[...document.querySelectorAll('#ribbon .btn')].filter(b=>b.offsetParent&&b.closest('[aria-labelledby=ribbon-master]')).map(b=>b.textContent)"),label=()=>ev("document.getElementById('ribbon-master').textContent"),aria=()=>ev("document.querySelector('.sub-nav').getAttribute('aria-label')");
await click('.app-nav [href="#stammdaten"]');eq('Stammdaten ohne Vorlagen',await nav(),['Schule','Lehrkräfte','Fächer','Stundentafel','Perioden','Klassen','Lerngruppen','Räume','Aufsichtsbereiche']);
await click('.app-nav [href="#vorlagen"]');eq('Vorlagen',[await tab(),await nav(),await title(),await aria()],['Vorlagen',['Hinweisvorlagen','Arten','Bemerkungsvorlagen'],'Hinweisvorlagen','Vorlagen-Bereiche']);eq('Menüband',[await shown(),await label()],[['Vorlage hinzufügen'],'Vorlagen']);
eq('Überschrift zuerst',await ev("document.querySelector('[data-view=vorlagen]').firstElementChild.tagName"),'H2');
for(const t of['Aula','Bibliothek','Mensa']){await click('#add-item');await ev(`document.getElementById('edit-text').value='${t}'`);await click('#edit-form [type=submit]')}
eq('angelegt',await ev("app.store.data.noteTemplates.map(x=>x.text)"),['Aula','Bibliothek','Mensa']);await shot('templates');
await click('[data-view=vorlagen] thead input');await click('[data-view=vorlagen] [data-selection=delete]');has('Rückfrage',await ev("document.getElementById('confirm-text').textContent"),'Aus „Hinweisvorlagen“');await click('#confirm-ok');eq('gemeinsam gelöscht',await ev('app.store.data.noteTemplates.length'),0);
await ev("[...document.querySelectorAll('#notices button')].find(b=>b.textContent==='Rückgängig').click()");await w();eq('zurück',await ev('app.store.data.noteTemplates.length'),3);
await click('#master-content [data-delete]');has('Einzeln löschen',await ev("document.getElementById('confirm-text').textContent"),'aus den Vorlagen entfernt');await click('#confirm-cancel');
await click('[data-view=vorlagen] .sub-nav [href="#vorlagen/arten"]');eq('Bereich gewechselt',await title(),'Arten');
await go('stammdaten/bemerkungsvorlagen');await w(200);eq('alte Adresse führt zu den Vorlagen',[await ev('location.hash'),await tab(),await title()],['#vorlagen/bemerkungsvorlagen','Vorlagen','Bemerkungsvorlagen']);
await go('stammdaten');eq('zurück zu Schule',[await title(),(await nav()).length,await label(),await shown()],['Schule',9,'Stammdaten',['Alle importieren (JSON)']]);
await go('vorlagen/unbekannt');eq('unbekannter Bereich',await title(),'Hinweisvorlagen');
await go('einstellungen/daten');eq('Listen lassen sich weiter leeren',await ev("['noteTemplates','kindTemplates','absenceNotes'].every(n=>document.querySelector(`[data-clear=${n}]`))"),true);
for(const W of[375,768,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});await go('vorlagen');eq(W+' Überlauf',await ev('document.documentElement.scrollWidth>innerWidth'),false);await shot('templates-'+W)}
await T.end();
