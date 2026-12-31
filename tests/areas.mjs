// Einstellungen: Unterreiter mit eigenen Adressen.
import {start} from './lib.mjs';
const T=await start('areas'),{ev,eq,go,click,w,s,shot}=T;
const now=()=>ev("[[...document.querySelectorAll('[data-settings]')].filter(a=>a.offsetParent).map(a=>a.dataset.settings).join(),document.querySelector('#settings-nav [aria-current]').textContent,document.querySelectorAll('#settings-nav [aria-current]').length]");
const visible=id=>ev(`document.getElementById('${id}').offsetParent!==null`);
await click('.app-nav [href="#einstellungen"]');eq('beginnt mit Darstellung',await now(),['darstellung','Darstellung',1]);
eq('jeder Link hat einen Bereich',await ev("[...document.querySelectorAll('#settings-nav a')].map(a=>a.hash.split('/')[1])"),await ev("[...document.querySelectorAll('[data-settings]')].map(a=>a.dataset.settings)"));
for(const[a,t,ids]of[['darstellung','Darstellung',['theme-select','setting-tabs','setting-stripes','setting-zoom']],['planung','Planung',['school-year-from','school-year-to','school-year-status']],['funktionen','Funktionen',['setting-email']],['sicherheit','Sicherheit',['protection-status','setup-password']],['daten','Daten',['clear-lists','wipe-data']],['app','Über die App',['app-version','update-status','setting-updates']]]){await click(`#settings-nav [href="#einstellungen/${a}"]`);eq(t,await now(),[a,t,1]);for(const id of ids)eq(`${t}: ${id}`,await visible(id),true);eq(t+': Reiter bleibt aktiv',await ev("document.querySelector('.app-nav [aria-current]').textContent"),'Einstellungen')}
await go('einstellungen/unbekannt');eq('unbekannter Bereich',(await now())[0],'darstellung');
// Neu Aufbauen lässt den Bereich offen
await go('einstellungen/funktionen');await click('#setting-email');await ev('app.render()');eq('Bereich bleibt',(await now())[0],'funktionen');await click('#setting-email');
// Update-Suche führt zum Ergebnis
await ev("app.updater.check=async()=>null;1");await go('einstellungen/darstellung');await click('#check-updates');await w(200);eq('Update-Suche',[(await now())[0],await visible('update-status')],['app',true]);
// Leeren: Fokus nur, solange die Liste zu sehen ist
await ev("app.store.saveItem('rooms',{name:'R1'});1");await go('einstellungen/daten');await click('[data-clear=rooms]');await click('#confirm-ok');eq('Fokus nach dem Leeren',await ev('document.activeElement.id'),'clear-title');
await go('stammdaten');await click('#api-key-hint a');eq('Link zur Verschlüsselung',(await now())[0],'sicherheit');
for(const W of[375,768,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});for(const a of['darstellung','planung','funktionen','sicherheit','daten','app']){await go('einstellungen/'+a);eq(`${W} ${a} Überlauf`,await ev('document.documentElement.scrollWidth>innerWidth'),false);await shot(`areas-${W}-${a}`)}}
await T.end();
