// Startet die Tests, höchstens acht gleichzeitig: node tests/run.mjs [name …]
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const dir=import.meta.dirname;
const all=fs.readdirSync(dir).filter(f=>f.endsWith('.mjs')&&!['run.mjs','lib.mjs'].includes(f)).map(f=>f.slice(0,-4));
const names=process.argv.length>2?process.argv.slice(2):all;
const unknown=names.filter(n=>!all.includes(n));
if(unknown.length){console.log('Unbekannt:',unknown.join(', '),'\nVorhanden:',all.join(', '));process.exit(1)}
const out=fs.mkdtempSync(path.join(os.tmpdir(),'vertretungsplan-test-'));
const queue=[...names];let failed=0;
const run=name=>new Promise(resolve=>{
  let text='';
  const child=spawn(process.execPath,[path.join(dir,name+'.mjs'),out]);
  for(const stream of [child.stdout,child.stderr])stream.setEncoding('utf8').on('data',d=>{text+=d});
  child.on('close',code=>{
    if(code)failed++;
    console.log(code?'FEHLER':'ok    ',name);
    if(code)console.log(text.split('\n').filter(l=>l&&!/^ok /.test(l)).map(l=>'       '+l.slice(0,400)).join('\n'));
    resolve();
  });
});
await Promise.all(Array.from({length:Math.min(8,os.availableParallelism())},async()=>{while(queue.length)await run(queue.shift())}));
console.log(failed?`\n${failed} von ${names.length} fehlgeschlagen. Bildschirmfotos: ${out}`:`\nAlle ${names.length} Tests bestanden.`);
if(!failed)try{fs.rmSync(out,{recursive:true,force:true,maxRetries:10,retryDelay:200})}catch{console.log('Temporärer Ordner blieb liegen:',out)}
process.exitCode=failed?1:0;
