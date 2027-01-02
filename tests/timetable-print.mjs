// Ausdruck des Stundenplans: Seiten je Art, Vorschau, angezeigte Woche, Strg+P.
import {start,S} from './lib.mjs';import fs from 'node:fs';
const T=await start('timetable-print'),{ev,eq,has,go,click,key,s,w,shot}=T;
await ev("window.print=()=>{dispatchEvent(new Event('beforeprint'));window.R=READ(app.printArea);window.D=document.title;window.B=document.body.classList.contains('print-plan');dispatchEvent(new Event('afterprint'))};window.READ=root=>[...root.querySelectorAll('.timetable-page')].map(p=>({title:p.querySelector('h1,h3')?.textContent,info:p.querySelector('p')?.textContent,rows:[...p.querySelectorAll('tbody tr')].map(r=>[...r.cells].map(c=>[...c.children].map(x=>x.textContent).join(' / ')||c.textContent))}));1");
await go('stundenplan');await click('#print-timetable');eq('ohne Plan kein Dialog',await ev('app.timetablePrintDialog.open'),false);
await ev(`(()=>{const a=(n,v)=>app.store.saveItem(n,v).id,t=(short)=>a('teachers',{short,lastName:short,firstName:'',email:''});
const Z=(short,start,end)=>a('periods',{short,name:'',start,end});
window.I={k1:a('classes',{name:'1a'}),k2:a('classes',{name:'1b'}),k3:a('classes',{name:'2a'}),ann:t('ANN'),ben:t('BEN'),cem:t('CEM'),dor:t('DOR'),r1:a('rooms',{name:'R1'}),r2:a('rooms',{name:'R2'}),deu:a('subjects',{short:'Deu',name:'Deutsch'}),mat:a('subjects',{short:'Mat',name:'Mathe'}),rel:a('subjects',{short:'Rel',name:'Religion'})};
I.b0=Z('0/1','07:45','08:00');I.p=[Z('1','08:00','08:45'),Z('2','08:45','09:30'),Z('3','09:50','10:35'),Z('4','10:35','11:20')];I.b2=Z('2/3','09:30','09:50');
I.hof=a('supervisionAreas',{short:'HofN',name:'Schulhof Nord',staff:'2',periodIds:[I.b2]});I.bus=a('supervisionAreas',{short:'Bus',name:'Bushaltestelle',staff:'',periodIds:[]});
app.store.updateSetting('schoolYearFrom','2026-08-10');app.store.updateSetting('schoolYearTo','2027-06-25');
const W=r=>app.store.getSchoolYear().weeks.filter(x=>x.number%2===r).map(x=>x.id);I.g=a('cycles',{short:'G',name:'gerade',weeks:W(0),factor:'0.500'});I.u=a('cycles',{short:'U',name:'ungerade',weeks:W(1),factor:'0.500'});
app.store.addTimetable({name:'Plan',validFrom:'2026-09-01',isDraft:false});
const c=(v,day,ps)=>app.store.changeTimetable(app.getTimetable().id,t=>{const k=Courses.create({duration:ps.length,distribution:[],...v},[]);t.courses.push(k);WeekPlan.place(t,k.id,day,ps.map(n=>I.p[n-1]))});
c({subjectId:I.deu,classIds:[I.k1],teacherIds:[I.ann],roomIds:[I.r1]},1,[2,3]);
c({subjectId:I.mat,classIds:[I.k2],teacherIds:[I.ann,I.ben],roomIds:[I.r2],cycleId:I.g},2,[1]);
c({classIds:[I.k2],teacherIds:[I.cem],cycleId:I.u},2,[1]);
app.store.changeTimetable(app.getTimetable().id,t=>{t.supervisions.push({id:createId(),areaId:I.hof,teacherIds:[I.ann],day:1,periodId:I.b2,cycleId:''})});app.render();app.showWeekView('class',I.k1)})()`);
const set=async(n,v)=>{await ev(`(()=>{const e=app.timetablePrintForm.elements.${n};e.value='${v}';e.dispatchEvent(new Event('change',{bubbles:true}))})()`);await w(60)};
const V=()=>ev("READ(document.getElementById('timetable-print-preview'))"),hint=()=>ev("document.getElementById('timetable-print-hint').textContent"),submit=()=>click('#timetable-print-submit');
await click('#print-timetable');let p=await V();
eq('Vorgabe: Art des angezeigten Plans, alle',await ev("[app.timetablePrintForm.elements.kind.value,app.timetablePrintForm.elements.scope.value,document.activeElement.id]"),['class','all','timetable-print-kind']);
eq('Klassen ohne Unterricht entfallen',p.map(x=>x.title),['Klasse 1a','Klasse 1b']);eq('Umfang',await hint(),'2 Seiten, alle Wochen, wie im Wochenplan gewählt. Ohne Unterricht entsteht keine Seite.');has('Kopf',p[0].info,'Plan, gültig ab 01.09.2026 · Stand: ');
eq('Klasse: beide Stunden, weder Pause noch Aufsicht',p[0].rows,[['1','','','','',''],['2','Deu ANN · R1','','','',''],['3','Deu ANN · R1','','','',''],['4','','','','','']]);
eq('Perioden und fehlendes Fach',p[1].rows[0][2],'Mat ANN, BEN · R2 (gerade) / Ohne Fach CEM (ungerade)');await shot('timetable-print-klasse');
await set('kind','teacher');p=await V();eq('Lehrkräfte',p.map(x=>x.title),['Lehrkraft ANN (ANN)','Lehrkraft BEN (BEN)','Lehrkraft CEM (CEM)']);eq('Lehrkraft: Aufsicht in der Pause',p[0].rows[2],['2/3','Aufsicht Schulhof Nord','','','','']);has('Hinweis Lehrkräfte',await hint(),'Ohne Unterricht und Aufsichten entsteht');eq('ohne Aufsicht keine Pausenzeile',p[1].rows.length,4);
await set('kind','room');eq('Räume',(await V()).map(x=>x.title),['Raum R1','Raum R2']);
await set('kind','area');p=await V();eq('Aufsichtsbereich',p.map(x=>[x.title,x.rows]),[['Aufsichtsbereich Schulhof Nord (HofN)',[['2/3','ANN / 1 von 2 besetzt','unbesetzt','unbesetzt','unbesetzt','unbesetzt']]]]);has('Hinweis Aufsichten',await hint(),'Ohne Aufsichten entsteht keine Seite');await shot('timetable-print-bereich');
await set('scope','one');eq('nur der angezeigte: Art folgt und ist fest',await ev("[app.timetablePrintForm.elements.kind.value,app.timetablePrintForm.elements.kind.disabled]"),['class',true]);eq('eine Seite',(await V()).map(x=>x.title),['Klasse 1a']);eq('Hinweis',await hint(),'1 Seite, alle Wochen, wie im Wochenplan gewählt.');
await submit();eq('gedruckt wird die Vorschau',await ev('[B,D,R.map(x=>x.title),app.timetablePrintDialog.open,document.title]'),[true,'Stundenplan Klasse 1a',['Klasse 1a'],false,'Planwerkstatt']);has('Log',await ev('app.store.data.exportLog.at(-1).target'),'Stundenplan „Plan“, Klasse 1a, alle Wochen, Seiten: 1');
await click('#print-timetable');eq('wieder alle',await ev("[app.timetablePrintForm.elements.scope.value,app.timetablePrintForm.elements.kind.disabled]"),['all',false]);await set('kind','teacher');await submit();eq('alle Lehrkräfte',await ev('[D,R.length]'),['Stundenplan Lehrkräfte',3]);
await ev('window.print()');eq('Strg+P druckt den angezeigten Plan',await ev('R.map(x=>x.title)'),['Klasse 1a']);
// Angezeigte Woche: nur der Unterricht dieser Woche, ohne Angabe der Periode.
await ev("app.showWeek(app.store.getSchoolYear().weeks.find(x=>x.number===40).id)");await click('#print-timetable');p=await V();has('Woche im Hinweis',await hint(),'nur KW 40');has('Woche im Kopf',p[0].info,'KW 40 (28.09.2026–');eq('nur gerade Woche',p[1].rows[0][2],'Mat ANN, BEN · R2');
await submit();eq('Woche im Dateinamen',await ev('D'),'Stundenplan Klassen KW 40');await ev("app.showWeek(null)");
await ev("app.showWeekView('class',I.k3)");await click('#print-timetable');await set('scope','one');eq('leerer Plan lässt sich drucken',[(await V())[0].title,await ev("document.getElementById('timetable-print-submit').disabled")],['Klasse 2a',false]);
await key('Escape',27);eq('Esc schließt, Vorschau geleert',await ev("[app.timetablePrintDialog.open,document.getElementById('timetable-print-preview').children.length]"),[false,0]);
await ev("app.store.changeTimetable(app.getTimetable().id,t=>{t.supervisions=[]});app.render()");await click('#print-timetable');await set('kind','area');eq('nichts zu drucken',await ev("[document.getElementById('timetable-print-submit').disabled,document.getElementById('timetable-print-preview').textContent]"),[true,'Keine Aufsichten im Plan.']);
for(const W of[375,768]){await s('Emulation.setDeviceMetricsOverride',{width:W,height:800,deviceScaleFactor:1,mobile:false});await set('kind','class');eq(W+' Dialog ohne Überlauf',await ev('app.timetablePrintDialog.scrollWidth>app.timetablePrintDialog.clientWidth'),false)}await shot('timetable-print-schmal');await click('#timetable-print-cancel');await s('Emulation.clearDeviceMetricsOverride');
// Mehrere Beteiligte stehen dabei; eine umbenannte Pause behält ihre Aufsicht.
await ev("app.store.changeTimetable(app.getTimetable().id,t=>{t.supervisions.push({id:createId(),areaId:I.hof,teacherIds:[I.ann,I.ben],day:1,periodId:I.b2,cycleId:''})});app.store.saveItem('periods',{...app.store.find('periods',I.b2),short:'Pause 1'},I.b2);app.render()");
await click('#print-timetable');await set('kind','teacher');p=await V();const B=p.find(x=>x.title.includes('BEN'));eq('gemeinsamer Unterricht',B.rows[0][2],'Mat 1b · ANN, BEN · R2 (gerade)');eq('gemeinsame Aufsicht',B.rows.find(r=>r[0]==='Pause 1')[1],'Aufsicht Schulhof Nord ANN, BEN');
await set('kind','area');eq('umbenannte Pause im Aufsichtsbereich',(await V())[0].rows.map(r=>r.slice(0,2)),[['Pause 1','ANN, BEN']]);await click('#timetable-print-cancel');
// Echte Seiten: je Lehrkraft genau eine, auch wenn der Dialog beim Druck über das Browsermenü offen ist.
await click('#print-timetable');await set('kind','teacher');const r=await s('Page.printToPDF',{preferCSSPageSize:true}),b=Buffer.from(r.data,'base64');fs.writeFileSync(`${S}/timetable-print.pdf`,b);eq('drei Seiten',(b.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g)??[]).length,3);
await T.end();
