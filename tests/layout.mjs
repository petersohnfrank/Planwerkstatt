// Aufteilung des Stundenplans: Boxen füllen das Fenster, zwei Pläne gleich hoch, Meldungen verschieben nichts.
import {start} from './lib.mjs';
const T=await start('layout'),{ev,eq,go,click,s,w,shot}=T;
const size=async(W,H=900)=>{await s('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false});await w(150)};
await ev(`(()=>{const a=(n,v)=>app.store.saveItem(n,v).id;window.I={k:a('classes',{name:'1a'}),t:a('teachers',{short:'ANN',lastName:'Adler',firstName:'Anna',email:''}),t2:a('teachers',{short:'BEN',lastName:'Berg',firstName:'Ben',email:''}),d:a('subjects',{short:'Deu',name:'Deutsch'}),x:a('subjects',{short:'Gt',name:'Garten'})};
I.p=[['1','08:00'],['2','08:45'],['2/3','09:30'],['3','09:50'],['4','10:35']].map(([short,start])=>a('periods',{short,name:'',start,end:''}));
const{id}=app.store.addTimetable({name:'Plan',validFrom:'2026-09-01',isDraft:false});app.store.changeTimetable(id,t=>{for(const[s,l]of[[I.d,I.t],[I.x,I.t2]]){const c=Courses.create({subjectId:s,classIds:[I.k],teacherIds:[l],duration:2},[]);t.courses.push(c);WeekPlan.place(t,c.id,1,[I.p[0]])}})})()`);
await size(1440);await go('stundenplan');await ev("document.getElementById('protection-hint-later')?.click();document.getElementById('update-question-no')?.click();app.render()");
const fits=()=>ev("[document.documentElement.scrollHeight<=innerHeight,document.documentElement.scrollWidth<=innerWidth,Math.abs(innerHeight-document.getElementById('week-pane').getBoundingClientRect().bottom)<12]");
const box=q=>ev(`(()=>{const b=document.querySelector('${q}').getBoundingClientRect();return[Math.round(b.top),Math.round(b.height)]})()`);
for(const[W,H]of[[1920,1080],[1440,900],[1280,720],[1100,800]]){await size(W,H);eq(`${W}: füllt das Fenster ohne Scrollen`,await fits(),[true,true,true])}
await size(1440);eq('drei Boxen gleich hoch',new Set((await ev("[...document.querySelectorAll('.week-box')].map(b=>{const r=b.getBoundingClientRect();return r.top+' '+r.height})"))).size,1);
eq('Auswahl, Woche und Plan in einer Zeile',await ev("new Set([...document.querySelectorAll('#week-pane .box-head :is(select,button)')].map(e=>Math.round(e.getBoundingClientRect().top))).size"),1);
eq('Reihenfolge',await ev("[...document.querySelectorAll('#week-pane .week-views select')].map(s=>s.options[0].text)"),['Lehrkraft','Klasse','Raum','Aufsicht']);
eq('Plan im Menüband',await ev("app.timetableSelect.selectedOptions[0].text"),'Plan (ab 01.09.2026)');eq('Stunden und Zeiten',await ev("[...document.querySelectorAll('.week-time')].slice(0,4).map(e=>e.textContent)"),['1.8:00','2.8:45','2/3','3.9:50']);
eq('Farben: bekanntes Fach fest, übrige verteilt',await ev("(()=>{const l=app.store.sorted('subjects');return[SubjectColors.getHue(l,I.d),SubjectColors.getHue(l,I.x)!==205,Number.isFinite(SubjectColors.getHue(l,'weg'))]})()"),[205,true,true]);
// UV-Tabelle: offene Zeilen sind markiert, auch am Griff lässt sich eine UV aufnehmen
eq('offene Zeilen',await ev("document.querySelectorAll('#course-content tr.is-open').length"),2);await click('.course-handle');eq('Griff nimmt die UV auf',await ev('app.isPlacing()'),true);await click('.course-handle');eq('und wieder ab',await ev('app.isPlacing()'),false);
await click('#course-filter-all');eq('alle UVs',await ev("[app.getCourseFilter(),document.getElementById('course-filter-all').getAttribute('aria-pressed')]"),[null,'true']);await click('#course-filter-view');
// Zwei Pläne: gleich breit, gleiche Höhe, auch wenn der Status zwei Zeilen braucht
await click('#toggle-plan');const same=async n=>{const[a,b]=[await box('#week-scroll'),await box('#week-scroll-2')];eq(n,Math.abs(a[0]-b[0])<2&&Math.abs(a[1]-b[1])<2,true)};await same('beide Pläne auf gleicher Höhe');
eq('etwa gleich breit',await ev("Math.abs(document.getElementById('week-pane').offsetWidth-document.getElementById('course-area').offsetWidth)<30"),true);
await ev("app.pickLesson(app.getTimetable().courses[0].id,app.getTimetable().lessons[0].id)");await w(100);await same('auch mit Warnung im Status');{const h=await box('#week-scroll');await ev("document.getElementById('week-status').textContent='Sehr lange Warnung '.repeat(40)");await w(100);eq('lange Warnung macht den Plan niedriger',(await box('#week-scroll'))[1]<h[1],true);await same('und beide bleiben gleich');await ev('app.renderWeek()')}await shot('layout-zwei');
// Breite gilt je Inhalt der rechten Box
await ev("app.saveBoxWidth('courseWidth',50);app.render()");await click('#toggle-plan');eq('UVs behalten ihre Breite',await ev("document.getElementById('week-split').getAttribute('aria-valuenow')"),'32');
// Meldungen liegen über der unteren Leiste
{const a=await box('#week-scroll');await click('#remove-lesson');eq('Meldung verschiebt nichts',[await box('#week-scroll'),await ev("document.querySelector('.notice')!==null")],[a,true]);await shot('layout-meldung')}
await ev("(()=>{const b=document.querySelector('.notice');window.setTimeout=(f)=>{window.later=f};app.hideNoticeLater(b);later()})()");eq('verschwindet von selbst',await ev("document.querySelector('.notice')"),null);
// Viele UVs: gescrollt wird in der Box, auch bei Zoom und niedrigem Fenster
await ev("app.store.changeTimetable(app.getTimetable().id,t=>{for(let i=0;i<40;i++)t.courses.push(Courses.create({subjectId:I.d,classIds:[I.k],teacherIds:[I.t],duration:1,note:'n'+i},[]))});app.render()");
eq('lange Tabelle scrollt',await ev("(()=>{const b=document.querySelector('#course-content .table-wrap');return[b.scrollHeight>b.clientHeight+100,b.getBoundingClientRect().bottom<=document.getElementById('course-sum').getBoundingClientRect().top+1]})()"),[true,true]);await shot('layout-viele');
await ev("app.store.updateSetting('zoom',150);app.render();document.documentElement.style.setProperty('--zoom',1.5)");await size(1440,700);await shot('layout-zoom');eq('Zoom: nichts ragt heraus',await ev("[document.documentElement.scrollWidth<=innerWidth,app.weekScroll.clientHeight>100,document.getElementById('week-pane').getBoundingClientRect().bottom<=document.documentElement.scrollHeight]"),[true,true,true]);await ev("app.store.updateSetting('zoom',100);app.render();document.documentElement.style.setProperty('--zoom',1)");
// Feld der Periode behält sein Aussehen aus der Tabelle
eq('Periode breit genug',await ev("document.querySelector('#course-content select').offsetWidth>100"),true);
// Einpassen zeigt den ganzen Tag
await size(1440,700);await click('#week-fit');eq('ganzer Tag',await ev("app.weekScroll.scrollHeight<=app.weekScroll.clientHeight"),true);
// Alle Pläne, schmale Fenster, andere Ansichten
await click('#list-timetables');eq('Alle Pläne',await ev("document.querySelector('#timetables-dialog').open&&document.querySelector('#timetable-content td').textContent"),'Planausgewählt');await click('#timetables-close');
for(const W of[1000,768,375]){await size(W);eq(`${W}: Boxen untereinander, kein seitliches Scrollen`,await ev("[document.documentElement.scrollWidth<=innerWidth,document.getElementById('week-pane').getBoundingClientRect().bottom<=document.getElementById('course-area').getBoundingClientRect().top]"),[true,true]);await shot('layout-'+W)}
await size(1440);await go('plan');eq('andere Ansichten unverändert',await ev("getComputedStyle(document.getElementById('notices')).position"),'sticky');
await T.end();
