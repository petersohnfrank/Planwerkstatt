// Wochenplan: Stunden setzen, verschieben, verlängern und herausnehmen, Wochen, Warnungen, Rückgängig und Wiederholen.
import {start} from './lib.mjs';
const T=await start('lessons'),{ev,eq,has,go,click,key,notice,s,w,shot}=T;const J=JSON.stringify;
await ev(`(()=>{const a=(n,v)=>app.store.saveItem(n,v).id,t=(short)=>a('teachers',{short,lastName:short,firstName:'',email:''});
const Z=(short,start,end)=>a('periods',{short,name:'',start,end});
window.I={k1:a('classes',{name:'1a'}),k2:a('classes',{name:'1b'}),mus:t('MUS'),bei:t('BEI'),r1:a('rooms',{name:'R1'}),r2:a('rooms',{name:'R2'}),deu:a('subjects',{short:'Deu',name:'Deutsch'}),mat:a('subjects',{short:'Mat',name:'Mathe'}),spo:a('subjects',{short:'Spo',name:'Sport'}),rel:a('subjects',{short:'Rel',name:'Religion'})};
I.p=[Z('1','08:00','08:45'),Z('2','08:45','09:30'),Z('3','09:50','10:35'),Z('4','10:35','11:20')];Z('2/3','09:30','09:50');
app.store.updateSetting('schoolYearFrom','2026-08-10');app.store.updateSetting('schoolYearTo','2027-06-25');
I.g=a('cycles',{short:'G',name:'gerade',weeks:app.store.getSchoolYear().weeks.filter(x=>x.number%2===0).map(x=>x.id),factor:'0.500'});I.u=a('cycles',{short:'U',name:'ungerade',weeks:app.store.getSchoolYear().weeks.filter(x=>x.number%2).map(x=>x.id),factor:'0.500'});
app.store.addTimetable({name:'Plan',validFrom:'2026-09-01',isDraft:false});
window.P=()=>app.getTimetable();window.C=(v,b)=>app.store.changeTimetable(P().id,t=>Courses.save(t,null,b===undefined?v:{...v,block:b},app.store.data.cycles)).result.id;
I.a=C({subjectId:I.deu,classIds:[I.k1],teacherIds:[I.mus],roomIds:[I.r1],duration:5,distribution:[2,2,1]});
I.b=C({subjectId:I.mat,classIds:[I.k2],teacherIds:[I.mus],roomIds:[I.r2],duration:1});
I.c=C({subjectId:I.spo,classIds:[I.k1],teacherIds:[I.bei],roomIds:[I.r2],duration:2,distribution:[2],cycleId:I.g});
I.d=C({subjectId:I.spo,classIds:[I.k1],teacherIds:[I.mus],roomIds:[I.r2],duration:2,distribution:[2],cycleId:I.u});
window.L=()=>P().lessons.map(l=>[P().courses.filter(c=>l.blockId?c.blockId===l.blockId:c.id===l.courseId).map(c=>Object.keys(I).find(k=>I[k]===c.id)).join('+'),l.day,l.periodIds.map(i=>I.p.indexOf(i)+1).join('')].join(' '))})()`);
await s('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await go('stundenplan');
const lessons=()=>ev('L()'),status=()=>ev("document.getElementById('week-status').textContent"),ids=await ev('I');
const cards=()=>ev("[...document.querySelectorAll('.week-card')].map(c=>c.querySelector('strong').textContent+(c.classList.contains('has-conflict')?'!':'')+(c.classList.contains('is-picked')?'*':''))");
const cell=(d,p)=>`#week-grid [data-day="${d}"][data-slot="${p-1}"]`,card=(c,n=0)=>`[data-course="${ids[c]}"].week-card`,place=c=>`[data-place="${ids[c]}"]`;
const mouse=(type,x,y,o={})=>s('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,...o});
const mid=(q,fy=.5)=>ev(`(()=>{const e=document.querySelector(${J('@')}.replace('@',()=>${J(q)})),b=(e.scrollIntoView({block:'nearest',inline:'nearest'}),e.getBoundingClientRect());return[b.x+Math.min(b.width/2,60),b.y+b.height*${fy}]})()`);
const drag=async(from,to,{fy=.5,ty=.5,drop=true}={})=>{await ev('document.activeElement.blur?.()');const b=await mid(to,ty),a=await mid(from,fy);await mouse('mouseMoved',...a,{buttons:0});await mouse('mousePressed',...a);await mouse('mouseMoved',a[0]+8,a[1]+8);await mouse('mouseMoved',...b);await w(60);if(!drop)return;await mouse('mouseReleased',...b);await w(150)};
const ghost=()=>ev("document.querySelector('.week-ghost').hidden?'':document.querySelector('.week-ghost').textContent");
const look=(t,i)=>ev(`(()=>{const f=document.getElementById('week-view-${t}');f.value=I.${i};f.dispatchEvent(new Event('change'))})()`);

// Raster
eq('Klasse 1a voreingestellt',await ev("[app.describeWeekView(),document.getElementById('course-sum').textContent]"),['1a','1a: 7,000 Stunden (Dauer × Faktor), davon offen: 9']);
eq('Raster',await ev("[document.querySelectorAll('button.week-cell:not(.is-break)').length,document.querySelectorAll('.week-time').length,document.querySelectorAll('.week-time.is-break').length]"),[20,5,1]);
eq('offene Stunden',await ev("[...document.querySelectorAll('[data-place]')].map(b=>b.textContent)"),['5 Std.','2 Std.','2 Std.']);
// Setzen durch Ziehen
await drag(place('a'),cell(1,1),{drop:false});eq('Hinweis beim Ziehen',await ghost(),'Frei');await key('Escape',27);eq('Esc bricht ab',[await lessons(),await ev("document.body.classList.contains('is-dragging')")],[[],false]);await mouse('mouseReleased',5,500);
await drag(place('a'),cell(1,1));eq('Doppelstunde gesetzt',await lessons(),['a 1 12']);eq('noch offen',await ev(`document.querySelector(${J(place('a'))}).textContent`),'3 Std.');has('Status',await status(),'Deu, Montag, 1. bis 2. Stunde, wöchentlich.');
// Setzen mit Klick: bleibt aktiv, solange Stunden offen sind
await click(place('a'));has('wartet auf Zeit',await status(),'werden 2 Stunden');await click(cell(2,4));eq('am Tagesende früher',await lessons(),['a 1 12','a 2 34']);await click(cell(3,3));eq('letzte Einzelstunde',await lessons(),['a 1 12','a 2 34','a 3 3']);eq('vollständig',await ev(`[document.querySelector(${J(place('a'))}).textContent,document.querySelector(${J(place('a'))}).disabled,document.querySelector(${J(cell(3,3))}).tagName]`),['–',true,'BUTTON']);
await click(cell(5,1));eq('kein Setzen mehr',(await lessons()).length,3);
// Verschieben, auch an der zweiten Stunde angefasst
await drag(card('a'),cell(4,2),{fy:.75});eq('verschoben mit Griffpunkt',await lessons(),['a 4 12','a 2 34','a 3 3']);
await key('z',90,2);eq('Strg+Z',(await lessons())[0],'a 1 12');await key('y',89,2);eq('Strg+Y',(await lessons())[0],'a 4 12');await click('#undo-timetable');eq('Rückgängig',(await lessons())[0],'a 1 12');
// Verlängern am unteren Rand über die Pause
await drag(card('a')+' .week-grip',cell(1,3));eq('verlängert, Pause nicht belegt',(await lessons())[0],'a 1 123');has('Abweichung',await status(),'weicht von Dauer oder Verteilung');eq('zu viel',await ev(`document.querySelector(${J(place('a'))}).textContent`),'1 zu viel');await click('#undo-timetable');
// Lehrkraft doppelt belegt: gleicher Tag in der anderen Klasse
await look('class','k2');eq('Plan 1b leer',await cards(),[]);await drag(place('b'),cell(1,2),{drop:false});eq('Konflikt beim Ziehen',await ghost(),'Konflikt: MUS hat schon Deu');await mouse('mouseReleased',...await mid(cell(1,2)));await w(150);eq('trotzdem gesetzt',[await lessons(),await cards()],[['a 1 12','a 2 34','a 3 3','b 1 2'],['Mat!*']]);has('Begründung',await status(),'⚠ MUS hat schon Deu.');
await look('teacher','mus');eq('im Plan der Lehrkraft nebeneinander',[await cards(),await ev(`document.querySelector(${J(card('b'))}).style.width`)],[['Deu!','Mat!*','Deu','Deu'],'calc(50% - 2px)']);
// Wechsel über die Buttons an der Stunde
eq('Buttons',await ev("[...document.querySelectorAll('.week-jump button')].map(b=>b.textContent)"),['MUS','1b','R2']);await click('[data-focus=jump-class]');eq('zum Plan der Klasse',await ev('app.describeWeekView()'),'1b');
// Aus dem Plan: Entf, Menüband, Ziehen zur UV-Tabelle
await ev(`document.querySelector(${J(card('b'))}).focus()`);await key('Delete',46);eq('Entf',await lessons(),['a 1 12','a 2 34','a 3 3']);has('UV bleibt',await notice(),'UV bleibt mit offenen Stunden');await ev("[...document.querySelectorAll('.notice button')].find(b=>b.textContent==='Rückgängig').click()");eq('Rückgängig aus der Meldung',(await lessons()).length,4);
await ev("app.notices.replaceChildren()");await drag(card('b'),'#course-sum');eq('zur Tabelle gezogen',(await lessons()).length,3);await click('#undo-timetable');await click(card('b'));await click('#remove-lesson');eq('Menüband',(await lessons()).length,3);
// Abwechselnd in geraden und ungeraden Wochen
await look('class','k1');await click(place('c'));await click(cell(5,1));await click(place('d'));await click(cell(5,1));eq('abwechselnd ohne Konflikt',(await cards()).slice(-2),['Spo','Spo*']);await shot('lessons-alle');
await ev("app.showWeek('2026-W36')");eq('gerade Woche',[(await cards()).length,await ev("document.querySelector('.week-head:nth-child(2) small').textContent")],[4,'31.08.2026']);has('gilt für alle',await ev("document.getElementById('week-note').textContent"),'gelten für alle Wochen');
await ev("app.showWeek('2026-W33')");has('Plan gilt später',await ev("document.getElementById('week-note').textContent"),'gilt erst ab 01.09.2026');eq('erste Woche',await ev("document.getElementById('week-prev').disabled"),true);await click('#week-next');eq('vor',await ev('app.weekId'),'2026-W34');await click('#week-all');eq('alle',await ev('[app.weekId,document.getElementById("week-note").hidden]'),[null,true]);
// Tastatur
await ev(`document.querySelector(${J(card('a'))}).focus()`);await key('ArrowRight',39);await key('ArrowRight',39);eq('Pfeiltaste verschiebt',(await lessons())[0],'a 3 12');eq('Fokus bleibt',await ev('[document.activeElement.dataset.course===I.a,document.activeElement.getAttribute("aria-pressed")]'),[true,'true']);
await key('ArrowDown',40,8);eq('Umschalt verlängert',(await lessons())[0],'a 3 123');has('liegt doppelt',await status(),'Dieselbe UV liegt hier schon');await key('ArrowUp',38,8);await key('ArrowUp',38);eq('am Rand geschieht nichts',(await lessons())[0],'a 3 12');
await key('Enter',13);eq('Eingabe öffnet das Formular',await ev('app.courseDialog.open'),true);await key('z',90,2);eq('Strg+Z im Formular ohne Wirkung',(await lessons())[0],'a 3 12');await click('#course-cancel');
await ev(`document.querySelector(${J(cell(1,1))}).focus()`);await key('ArrowRight',39);await key('ArrowDown',40);eq('Felder mit Pfeiltasten',await ev('document.activeElement.getAttribute("aria-label")'),'Dienstag, 2');
await look('class','k2');await click(place('b'));await ev(`document.querySelector(${J(cell(1,1))}).focus()`);await key('Enter',13);eq('mit Eingabe setzen',[(await lessons()).at(-1),await ev("document.activeElement.className.includes('week-card')")],['b 1 1',true]);
// Doppelklick
{const[x,y]=await mid(card('b'),.3);for(const n of[1,2]){await mouse('mousePressed',x,y,{clickCount:n});await mouse('mouseReleased',x,y,{clickCount:n})}await w(150);eq('Doppelklick bearbeitet',await ev("[app.courseDialog.open,app.courseEditing.id===I.b]"),[true,true]);await click('#course-cancel')}
// Nur offene
await ev('app.showsAllCourses=true;app.renderCourses()');await click('#course-open');eq('nur offene: keine',await ev("document.querySelectorAll('[data-place]').length"),0);await click(card('b'));await key('z',90,2);eq('nach Rückgängig offen',await ev("document.querySelectorAll('[data-place]').length"),1);await click('#course-open');await key('y',89,2);
// Block: nur einmal gespeichert, wandert gemeinsam, gleiche Klasse ist kein Konflikt
await ev("I.e=C({subjectId:I.rel,classIds:[I.k1,I.k2],teacherIds:[I.bei],roomIds:[I.r1],duration:1},'Rel');I.f=C({subjectId:I.deu,classIds:[I.k1,I.k2],teacherIds:[I.mus],roomIds:[I.r2],duration:1},'Rel');app.render()");ids.e=await ev('I.e');ids.f=await ev('I.f');
await click(place('e'));has('Block im Hinweis',await status(),'Im Block mit 1 weiteren UV.');await click(cell(2,1));eq('Block gesetzt',(await lessons()).at(-1),'e+f 2 1');eq('beide zu sehen',(await cards()).filter(c=>/Rel|Deu/.test(c)).length,2);
await drag(card('f'),cell(4,4));eq('Block wandert gemeinsam',(await lessons()).at(-1),'e+f 4 4');
// Sperrzeit
await ev("app.store.changeTimetable(P().id,t=>{t.locks.push({id:'x',type:'teacher',targetId:I.bei,day:4,periodId:I.p[3]})});app.render()");await click(card('e'));has('Sperrzeit',await status(),'BEI ist gesperrt');await look('teacher','bei');eq('im Plan zu sehen',await ev(`document.querySelector(${J(cell(4,4))}).textContent`),'gesperrt');
// Nicht mehr im Raster
await ev("app.store.updateSetting('schoolDays',[1,2,3,5]);app.render()");has('außerhalb gemeldet',await ev("document.getElementById('week-hidden').textContent"),'1 Stunde dieses Plans');await click('#week-hidden button');eq('herausgenommen',(await lessons()).some(x=>x.includes(' 4 ')),false);eq('Hinweis weg',await ev("document.getElementById('week-hidden').hidden"),true);await key('z',90,2);await ev("app.store.updateSetting('schoolDays',[1,2,3,4,5]);app.render()");eq('zurück',(await lessons()).some(x=>x.includes(' 4 ')),true);
// Rückgängig gilt je Plan und endet beim Laden
await ev("app.timetableId=app.store.addTimetable({name:'Kopie',validFrom:'2027-02-01',isDraft:true},P().id).id;app.render()");eq('Kopie ohne Verlauf',await ev("[app.undoButton.disabled,app.redoButton.disabled]"),[true,true]);await ev("app.timetableId=null;app.render()");eq('Verlauf bleibt',await ev('app.undoButton.disabled'),false);
// Funde der Prüfung
const snap=()=>ev('JSON.stringify(P().lessons)');await ev("app.notices.replaceChildren();I.h=C({subjectId:I.mat,classIds:[I.k2],teacherIds:[I.bei],roomIds:[I.r1],duration:3});app.weekView={type:'class',id:I.k2};app.showsAllCourses=false;app.render()");ids.h=await ev('I.h');
await click(place('h'));await ev(`document.querySelector(${J(place('h'))}).focus()`);await key('Escape',27);eq('Esc beendet das Setzen aus der Tabelle',await ev('app.weekPick'),null);
await click(place('h'));{const n=(await lessons()).length,[x,y]=await mid(cell(5,2));for(const c of[1,2]){await mouse('mousePressed',x,y,{clickCount:c});await mouse('mouseReleased',x,y,{clickCount:c})}await w(150);eq('Doppelklick setzt nur einmal',(await lessons()).length,n+1)}await key('Escape',27);
{const a=await snap();await ev(`document.querySelector('#course-content tr:has(${place('h')}) [data-key=classIds]')?.click()??document.querySelector('#course-content tr:has(${place('h')}) .choice-button:nth-of-type(1)').click()`);await w();eq('Auswahlliste offen',await ev('!!app.choice'),true);await key('z',90,2);eq('Strg+Z bei offener Liste ohne Wirkung',await snap(),a);await ev('app.closeChoice(true)')}
await click(card('h'));await key('Delete',46);await ev(`document.querySelector(${J(card('h'))})?.focus()`);await click('#remove-lesson');await click('#undo-timetable');await ev("[...document.querySelectorAll('.notice button')].find(b=>b.textContent==='Rückgängig').click()");await w();has('schon zurückgenommen',await notice(),'wieder im Plan');
await ev("app.changeCourse(P().id,I.h,{cycleId:I.u});app.showWeek('2026-W36')");await drag(place('h'),cell(2,2));has('nicht in dieser Woche',await notice(),'In dieser Woche erscheint sie nicht');await ev('app.showWeek(null)');
await ev('app.changeCourse(P().id,I.h,{classIds:[],teacherIds:["weg"],roomIds:[]})');has('ohne Angaben gemeldet',await ev("document.getElementById('week-hidden').textContent"),'in keinem Wochenplan');await key('z',90,2);await ev("app.changeCourse(P().id,I.h,{teacherIds:['weg',I.bei]})");await click(card('h'));eq('Button ohne gelöschte Lehrkraft',await ev("[...document.querySelectorAll('.week-jump button')][0].textContent"),'BEI');
await click('#course-open');await click('#course-content [data-edit]');await ev("app.courseForm.elements.note.value='x'");await click('#course-form [type=submit]');eq('nur offene bleibt bei der Klasse',await ev('[app.showsAllCourses,app.openCoursesBox.checked]'),[false,true]);await click('#course-open');
// Verlorenes Loslassen und Ziehen mit dem Finger
{const a=await snap();const p=await mid(card('h'),.3);await mouse('mousePressed',...p);await mouse('mouseMoved',p[0]+20,p[1]+20);await mouse('mouseMoved',p[0]+60,p[1]+60,{buttons:0,button:'none'});eq('Loslassen verloren',[await ev('app.weekDrag'),await snap()],[null,a]);await mouse('mouseReleased',...p)}
await s('Emulation.setTouchEmulationEnabled',{enabled:true});{await ev('app.clearWeekPick()');const touch=(type,...q)=>s('Input.dispatchTouchEvent',{type,touchPoints:q.length?[{x:q[0],y:q[1]}]:[]});const swipe=async()=>{const b=await mid(cell(4,1)),a=await mid(card('h'),.3);await touch('touchStart',...a);for(let i=1;i<=6;i++){await touch('touchMove',a[0]+(b[0]-a[0])*i/6,a[1]+(b[1]-a[1])*i/6);await w(20)}await touch('touchEnd');await w(150)};
const a=await snap();await swipe();eq('Finger: nicht ausgewählt bleibt liegen',await snap(),a);await click(card('h'));const id=await ev('app.weekPick.lessonId');await swipe();eq('Finger verschiebt ausgewählte Stunde',await ev(`(l=>[l.day,l.periodIds[0]===I.p[0]])(P().lessons.find(l=>l.id===${J(id)}))`),[4,true])}await s('Emulation.setTouchEmulationEnabled',{enabled:false});
// Gelöschte Zeit am Tagesende: Tageswechsel mit der Tastatur
await ev("app.store.changeTimetable(P().id,t=>{t.lessons=[{id:'end',courseId:I.h,blockId:'',day:1,periodIds:[I.p[3],'weg']}]});app.render()");await ev(`document.querySelector(${J(card('h'))}).focus()`);await key('ArrowRight',39);eq('rückt ins Raster',(await lessons()).at(-1),'h 2 34');
// Größen
await click('#week-fit');eq('Einpassen',await ev('app.weekScroll.scrollHeight<=app.weekScroll.clientHeight+1'),true);await shot('lessons-fit');
{const[x,y]=await mid('#week-split');await mouse('mousePressed',x,y);await mouse('mouseMoved',x-100,y);await mouse('mouseMoved',x-200,y);await mouse('mouseReleased',x-200,y);await w();eq('Breite gespeichert',await ev("Number(localStorage.getItem('vertretungsplan.timetable.courseWidth'))>45"),true)}
await click('#toggle-right');eq('UVs ausgeblendet',await ev("[app.courseArea.offsetParent===null,document.getElementById('toggle-right').getAttribute('aria-pressed')]"),[true,'false']);await shot('lessons-breit');await click('#toggle-right');
await ev("document.documentElement.dataset.theme='dark'");await shot('lessons-dunkel');await ev("document.documentElement.dataset.theme='light'");
for(const W of[375,768,1440]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});await w(200);eq(W+' Ueberlauf',await ev('document.documentElement.scrollWidth>innerWidth'),false);await shot('lessons-'+W)}
await T.end();
