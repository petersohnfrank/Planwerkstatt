// Erzeugt die Beispieldateien einer Version, einmal vor jeder Veröffentlichung: node tests/files/create.mjs
// Für ältere Versionen den Pfad ihrer index.html angeben. Nur erfundene Daten. Vorhandene Dateien bleiben unverändert.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {pathToFileURL} from 'node:url';
const page=process.argv[2]&&path.resolve(process.argv[2]);
process.argv[2]=fs.mkdtempSync(path.join(os.tmpdir(),'vertretungsplan-test-'));
const {start}=await import('../lib.mjs');const T=await start('files'),{ev,s,w}=T;
if(page){await s('Page.navigate',{url:pathToFileURL(page).href});await w(1000)}
await ev(`(()=>{let n=0;const add=(name,x)=>app.store.data[name].push({id:'beispiel-'+(++n),...x}),blank=Object.fromEntries(ENTRY_FIELDS.map(f=>[f.key,'']));
Object.assign(app.store.data.school,{name:'Beispielschule',number:'0000',apiKey:'BEISPIEL-KEY',mailUrl:'https://mail.example.org/owa/'});
add('teachers',{short:'Mü',lastName:'Müller',firstName:'Änne',email:'mue@example.org'});add('subjects',{short:'Deu',name:'Deutsch'});add('periods',{short:'2/3',name:'2/3 Pause',start:'09:10',end:'09:30'});
add('cycles',{short:'UW',name:'Ungerade Wochen',weeks:['2099-W03','2099-W05'],factor:'0.500'});add('classes',{name:'5a'});add('groups',{name:'01DEU12-ÜG',title:'Deutsch',subject:'Deu',teachers:'Mü',classIds:[app.store.data.classes[0].id]});add('rooms',{name:'Nr. 28 (Bauteil C)'});add('supervisionAreas',{short:'SH',name:'Schulhof',staff:'2',periodIds:[app.store.data.periods[0].id]});add('noteTemplates',{text:'Aufgaben im Schulportal'});add('kindTemplates',{text:'Projekttag'});add('absenceNotes',{text:'Fortbildung',types:['teacher']});
add('entries',{...blank,date:'2099-01-12',period:'1-2',class:'5a',teacher:'Mü',substitute:'Li',subject:'Deu',room:'Nr. 28 (Bauteil C)',kind:'Vertretung',note:'Stunde; "vorgezogen"',group:'01DEU12-ÜG'});
add('absences',{type:'teacher',name:'Mü',from:'2099-01-12',to:'2099-01-13',periodFrom:'2',periodTo:'',note:'Fortbildung'});
add('events',{title:'Beispielferien',kind:'Ferien',from:'2099-04-06',to:'2099-04-17',timeFrom:'',timeTo:'',periodFrom:'',periodTo:'',place:'',description:'',audience:'alle',responsible:'',isFree:true});
add('periods',{short:'1',name:'1. Stunde',start:'07:45',end:'08:30'});
const d=app.store.data,id=k=>d[k][0].id,course=x=>Courses.create({subjectId:id('subjects'),classIds:[id('classes')],teacherIds:[id('teachers')],roomIds:[id('rooms')],groupId:id('groups'),...x},d.cycles);
d.timetables.push({...Timetables.create({name:'Beispielplan',validFrom:'2098-08-01',isDraft:false}),id:'beispiel-plan',blocks:[{id:'beispiel-block',name:'A'}],
courses:[course({id:'beispiel-uv-1',cycleId:id('cycles'),note:'Beispiel',duration:3,distribution:[2,1]}),course({id:'beispiel-uv-2',blockId:'beispiel-block',duration:1,distribution:[1],isAuto:true})],
lessons:[{id:'beispiel-stunde-1',courseId:'beispiel-uv-1',blockId:'',day:1,periodIds:[d.periods[1].id]},{id:'beispiel-stunde-2',courseId:'',blockId:'beispiel-block',day:5,periodIds:[d.periods[1].id]}],
supervisions:[{id:'beispiel-aufsicht',areaId:id('supervisionAreas'),teacherIds:[id('teachers')],cycleId:'',day:2,periodId:id('periods')}],locks:[{id:'beispiel-sperre',type:'room',targetId:id('rooms'),day:3,periodId:d.periods[1].id}]});
app.store.data.notifications.push({teacher:'Li',timestamp:'2099-01-01T08:00:00.000Z',entries:[{id:id('entries'),date:'2099-01-12',text:'Stunde 1 - 2'}]});app.store.data.exportLog.push({timestamp:'2099-01-01T08:00:00.000Z',action:'Test',target:'Beispiel',status:'Erfolgreich'});
app.store.data.settings={...app.store.data.settings,zoom:125,emailNotifications:false,schoolYearFrom:'2098-08-01',schoolYearTo:'2099-07-31',secondHalfFrom:'2099-02-01',schoolDays:[1,2,3,4,5,6]}})()`);
const version=await ev('APP_VERSION'),write=(name,text)=>{const file=path.join(import.meta.dirname,name);if(fs.existsSync(file))console.log('Schon vorhanden:',name);else{fs.writeFileSync(file,text+'\n');console.log('Erzeugt:',name)}};
write(version+'.json',await ev('JSON_Handler.serialize(app.store.data)'));
if(await ev("typeof Vault!=='undefined'"))write(version+'-verschluesselt.json',await ev("(async()=>{const{vault}=await Vault.create('beispiel-passwort');return vault.sealDocument(JSON_Handler.serialize(app.store.data))})()"));
await T.end();
