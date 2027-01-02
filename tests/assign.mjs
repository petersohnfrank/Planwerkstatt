// Pausen innerhalb einer Stunde, freie Werte in der Auswahl und Eintragen per Doppelklick.
import {start} from './lib.mjs';
const T=await start('assign'),{ev,eq,has,go,click,key,s,w,shot}=T;const J=JSON.stringify;
await ev(`(()=>{const a=(n,v)=>app.store.saveItem(n,v).id,t=short=>a('teachers',{short,lastName:short,firstName:'',email:''});
window.I={k1:a('classes',{name:'1a'}),k2:a('classes',{name:'1b'}),ann:t('ANN'),ben:t('BEN'),cem:t('CEM'),dor:t('DOR'),r1:a('rooms',{name:'R1'}),r2:a('rooms',{name:'R2'}),deu:a('subjects',{short:'Deu',name:'Deutsch'}),mat:a('subjects',{short:'Mat',name:'Mathe'}),rel:a('subjects',{short:'Rel',name:'Religion'})};
for(const[k,short,start,end]of[['p1','1','08:00','08:45'],['p2','2','08:45','09:30'],['b2','2/3','09:30','09:50'],['p3','3','09:50','10:35'],['p4','4','10:35','11:20'],['b4','4/5','11:20','11:35'],['p5','5','11:35','12:20']])I[k]=a('periods',{short,name:'',start,end});
I.hof=a('supervisionAreas',{short:'HofN',name:'Schulhof Nord',staff:'1',periodIds:[I.b2]});
const{id}=app.store.addTimetable({name:'Plan',validFrom:'2026-09-01',isDraft:false});window.P=()=>app.getTimetable();window.N=id=>Object.keys(I).find(k=>I[k]===id)??id;
window.C=(t,id,v,at)=>{const c=Courses.create({duration:at.reduce((n,x)=>n+x[1].length,0),...v},[]);c.id=id;t.courses.push(c);at.forEach(([d,p],i)=>{WeekPlan.place(t,id,d,p.map(x=>I[x])).id=id+i})};
window.UV=()=>P().courses.map(c=>[N(c.subjectId),c.classIds.map(N).join('+'),c.teacherIds.map(N).join('+'),c.roomIds.map(N).join('+'),c.duration].join(' '));
app.store.changeTimetable(id,t=>{C(t,'lang',{subjectId:I.deu,classIds:[I.k1]},[[1,['p2','p3','p4','p5']]]);C(t,'mehr',{subjectId:I.mat,classIds:[I.k1]},[[2,['p1']],[3,['p1']]]);
C(t,'fremd',{subjectId:I.mat,classIds:[I.k2],teacherIds:[I.ann],roomIds:[I.r1]},[[1,['p3']],[2,['p1']]]);t.locks.push({id:'x',type:'teacher',targetId:I.dor,day:2,periodId:I.p1});Supervisions.create(t,{areaId:I.hof,teacherIds:[I.ann],day:1,periodId:I.b2})})})()`);
await s('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await go('stundenplan');await ev("document.getElementById('protection-hint-later')?.click();document.getElementById('update-question-no')?.click();app.showWeekView('class',I.k1)");await w();
const I=await ev('I'),uv=()=>ev('UV()'),status=()=>ev("document.getElementById('week-status').textContent"),card=id=>`#week-grid .week-card[data-lesson="${id}"]`,opt=i=>`#palette-lists [data-id="${I[i]}"]`;
const at=(q,fy=.5)=>ev(`(()=>{const e=document.querySelector(${J(q)}),b=(e.scrollIntoView({block:'nearest'}),e.getBoundingClientRect());return[b.x+Math.min(b.width/2,40),b.y+b.height*${fy}]})()`);
const mouse=(type,x,y,o={})=>s('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,...o});
const hit=async(q,n=1,fy)=>{const p=await at(q,fy);for(let i=1;i<=n;i++){await mouse('mousePressed',...p,{clickCount:i});await mouse('mouseReleased',...p,{clickCount:i})}await w(120)};
const pick=id=>hit(card(id),1,.08),free=()=>ev("[...document.querySelectorAll('#palette-lists .is-free')].map(o=>N(o.dataset.id))"),missing=()=>ev("[...document.querySelectorAll('#palette-lists .is-missing')].map(o=>o.dataset.summary)");
// 1. Pausen bleiben sichtbar und bedienbar
const top=(d,r)=>ev(`(()=>{const b=document.querySelector('#week-grid .week-cell[data-day="${d}"][data-row="${r}"]').getBoundingClientRect();return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2).closest('.week-cell,.week-card').dataset.focus})()`);
eq('Pausen liegen über der Stunde',[await top(1,2),await top(1,5)],['cell-1-2','cell-1-5']);eq('Stunden darunter nicht',(await top(1,3)).startsWith('card-lang'),true);eq('weiterhin eine Karte',await ev(`document.querySelectorAll(${J(card('lang0'))}).length`),1);
eq('Text endet vor der Pause',await ev(`document.querySelector(${J(card('lang0')+' .week-card-text')}).getBoundingClientRect().bottom<=document.querySelector('#week-grid .week-cell[data-day="1"][data-row="2"]').getBoundingClientRect().top+1`),true);
eq('nur überdeckte Pausen',await ev("[...document.querySelectorAll('#week-grid .is-spanned')].map(c=>c.dataset.focus)"),['cell-1-2','cell-1-5']);
await ev("app.store.changeTimetable(P().id,t=>{t.courses[0].teacherIds=[I.ann]});app.showWeekView('teacher',I.ann)");await w();eq('Aufsicht über der Pause',(await top(1,2)).startsWith('supervision-'),true);await pick('lang0');eq('auch bei gewählter Stunde',(await top(1,2)).startsWith('supervision-'),true);await shot('assign-pause');
await key('z',90,2);await ev("app.showWeekView('class',I.k1);app.clearWeekPick()");eq('ohne Auswahl keine Markierung',await free(),[]);
// 2. Freie Werte
await pick('lang0');eq('frei zu dieser Zeit',(await free()).sort(),['ben','cem','dor','k1','r2']);eq('fehlende Angaben',await missing(),['teacher','room']);has('Grund im Tooltip',await ev(`document.querySelector(${J(opt('ann'))}).title`),'nicht frei: ANN hat schon Mat');has('Legende',await ev("app.paletteHint.textContent"),'frei');await shot('assign-frei');
await pick('mehr0');eq('Sperrzeit ist nicht frei',(await free()).includes('dor'),false);
// Doppelklick: eine Stunde, ohne Rückfrage
await pick('lang0');await hit(opt('ben'),2);eq('Lehrkraft eingetragen',(await uv())[0],'deu k1 ben  4');eq('keine Frage, Plan bleibt',await ev('[app.dropDialog.open,app.describeWeekView(),app.weekPick.lessonId]'),[false,'1a','lang0']);
await hit(opt('r1'),2);eq('belegter Raum geht auch',(await uv())[0],'deu k1 ben r1 4');has('mit Warnung',await status(),'R1 hat schon Mat');eq('nichts fehlt mehr',await missing(),[]);
has('im Status genannt',await status(),'R1 ist eingetragen.');await click('#undo-timetable');eq('Rückgängig',(await uv())[0],'deu k1 ben  4');eq('Raum fehlt wieder',await missing(),['room']);await hit(opt('r2'));eq('auch nach einfachem Klick',await missing(),['room']);
await pick('lang0');await hit(opt('cem'),2);eq('vorhandene Angabe: Plan öffnet sich',[(await uv())[0],await ev('app.describeWeekView()')],['deu k1 ben  4','CEM']);
await hit(opt('r2'),2);eq('Stunde nicht im gezeigten Plan: nur Plan',[(await uv())[0],await ev('app.describeWeekView()')],['deu k1 ben  4','R2']);
// Mehrere Stunden: Rückfrage
await ev("app.showWeekView('class',I.k1)");await pick('mehr0');await hit(opt('ben'),2);eq('fragt nach',await ev("[app.dropDialog.open,document.getElementById('drop-title').textContent,document.getElementById('drop-all-hint').textContent,document.getElementById('drop-one-hint').textContent]"),[true,'BEN eintragen: Wofür gilt das?','BEN kommt zur ganzen UV hinzu','Teilt die UV auf']);await shot('assign-frage');
await key('Escape',27);eq('Esc ändert nichts',(await uv())[1],'mat k1   2');await hit(opt('ben'),2);await click('#drop-all');eq('ganze UV',(await uv())[1],'mat k1 ben  2');await click('#undo-timetable');
await pick('mehr0');await hit(opt('ben'),2);await click('#drop-one');eq('aufgeteilt',(await uv()).slice(1,3).sort(),['mat k1   1','mat k1 ben  1']);eq('ein Schritt zurück',[await click('#undo-timetable'),(await uv())[1]].at(-1),'mat k1   2');
// Tastatur und Fach
await ev("app.store.changeTimetable(P().id,t=>{t.courses[0].subjectId=''});app.render()");await pick('lang0');eq('Fach fehlt',await missing(),['room','subject']);await ev(`document.querySelector(${J(opt('rel'))}).focus()`);await key('Enter',13);eq('Eingabe trägt ein',(await uv())[0],'rel k1 ben  4');eq('Fokus bleibt in der Liste',await ev('N(document.activeElement.dataset.id)'),'rel');
// Block: schon eingeteilte Lehrkräfte sind nicht frei, dieselbe Klasse ist gewollt
await ev("app.store.changeTimetable(P().id,t=>{t.blocks.push({id:'b',name:'B'});for(const[i,l]of[['b1',I.cem],['b2',null]]){C(t,i,{subjectId:I.rel,classIds:[I.k1],teacherIds:l?[l]:[],duration:1},[]);t.courses.at(-1).blockId='b'}WeekPlan.place(t,'b1',5,[I.p1]).id='bl'});app.render()");await hit(card('bl')+'[data-course=b2]',1,.1);eq('im Block',[(await free()).includes('cem'),(await free()).includes('k1')],[false,true]);
// Während der Rückfrage in einem anderen Tab ergänzt
await ev("app.showWeekView('class',I.k1)");await pick('mehr0');await hit(opt('ben'),2);await ev("app.store.changeTimetable(P().id,t=>{t.courses.find(c=>c.id==='mehr').teacherIds=[I.cem]});app.weekPlan=new WeekPlan(P(),app.store);0");await click('#drop-all');eq('nichts überschrieben',await ev("P().courses.find(c=>c.id==='mehr').teacherIds.map(N)"),['cem']);has('Meldung',await T.notice(),'inzwischen ergänzt');
// Gelöschte Lehrkraft zählt als fehlend und wird durch die neue ersetzt
await ev("app.store.changeTimetable(P().id,t=>{t.courses.find(c=>c.id==='mehr').teacherIds=['weg']});app.render()");await pick('mehr0');eq('gelöschte fehlt',(await missing()).includes('teacher'),true);await hit(opt('ben'),2);await click('#drop-all');eq('ersetzt',await ev("P().courses.find(c=>c.id==='mehr').teacherIds.map(N)"),['ben']);
// Wochenfilter, gesperrte Pause, Ablegen auf einer überdeckten Pause
await ev("app.store.changeTimetable(P().id,t=>{t.courses.find(c=>c.id==='mehr').teacherIds=[];t.locks.push({id:'y',type:'class',targetId:I.k1,day:1,periodId:I.b4})});app.render()");eq('gesperrte Pause deckt ab',await ev("(()=>{const c=getComputedStyle(document.querySelector('#week-grid .week-cell.is-spanned.is-locked'));return[c.backgroundColor!=='rgba(0, 0, 0, 0)',c.backgroundImage.includes('gradient')]})()"),[true,true]);
await ev("app.fillPalette({teacher:[I.cem],area:[I.hof]});app.pickPalette()");{const p=await at('#week-grid .week-cell[data-day="1"][data-row="5"]');await mouse('mousePressed',...p);await mouse('mouseReleased',...p);await w(150)}eq('Aufsicht auf überdeckter Pause',await ev("P().supervisions.map(x=>N(x.teacherIds[0])+N(x.periodId))"),['annb2','cemb4']);
// Liegt die gewählte Stunde nicht mehr im Raster, gilt sie nicht als gewählt
await ev("app.showWeekView('class',I.k1)");await pick('mehr0');await ev("window.days=app.store.data.settings.schoolDays;app.store.data.settings.schoolDays=[1,3,4,5];app.render()");eq('außerhalb des Rasters',[await ev('app.getPickedLesson()'),await free()],[null,[]]);await ev("app.store.data.settings.schoolDays=days;app.render()");
// Tempo mit vielen Lehrkräften
await ev("for(let i=0;i<120;i++)app.store.data.teachers.push({id:'v'+i,short:'V'+i,lastName:'V',firstName:'',email:''});app.render()");await pick('mehr0');eq('schnell genug',await ev("(()=>{const t=performance.now();for(let i=0;i<5;i++)app.markFreeOptions();return (performance.now()-t)/5<100})()"),true);await ev("app.store.data.teachers=app.store.data.teachers.filter(t=>!t.id.startsWith('v'));app.render()");
// Zweiter Plan: auch dort gewählte Stunden
await click('#toggle-plan');await ev("app.withPane(1,()=>app.showWeekView('class',I.k1));app.setPane(1);app.pickLesson('mehr','mehr0')");await hit(opt('cem'),2);await click('#drop-all');eq('zweiter Plan',[await ev("N(P().courses.find(c=>c.id==='mehr').teacherIds[0])"),await ev('app.activePane')],['cem',1]);
await ev("document.documentElement.dataset.theme='dark'");await shot('assign-dunkel');
await T.end();
