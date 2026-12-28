// Prüft planwerkstatt.html ohne Browser: passt zu src/, Syntax, geschlossene Tags, keine externen Dateien.
import fs from 'node:fs';
import {build} from '../build.mjs';
const html=fs.readFileSync(new URL('../planwerkstatt.html',import.meta.url),'utf8'),problems=[];
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if(scripts.length!==1)problems.push('Es muss genau ein Inline-Script geben.');
for(const [,code] of scripts)try{new Function(code)}catch(error){problems.push('JavaScript: '+error.message)}
const markup=html.replace(/<(style|script)>[\s\S]*?<\/\1>/g,''),open=[];
for(const [,end,tag] of markup.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*>/g)){
  if(['meta','link','input'].includes(tag))continue;
  if(!end)open.push(tag);else if(open.pop()!==tag)problems.push('Falsch geschlossen: '+tag);
}
if(open.length)problems.push('Nicht geschlossen: '+open.join(', '));
if(/<script[^>]+src=|<link[^>]+href="(?!data:)|@import|url\(\s*["']?https?:/i.test(html))problems.push('Externe Datei eingebunden.');
if(build()!==html.replace(/\r\n/g,'\n'))problems.push('planwerkstatt.html passt nicht zu src/. Bitte "node build.mjs" ausführen.');
const version=html.match(/const APP_VERSION = '([^']*)'/)?.[1],latest=fs.readFileSync(new URL('../CHANGELOG.md',import.meta.url),'utf8').match(/^## (\d.*)$/m)?.[1].trim();
if(!/^\d+\.\d+\.\d+$/.test(version??''))problems.push('APP_VERSION ist ungültig: '+version);
if(version!==latest)problems.push(`APP_VERSION ${version} passt nicht zum neuesten Eintrag ${latest} in CHANGELOG.md.`);
for(const [,v] of fs.readFileSync(new URL('../CHANGELOG.md',import.meta.url),'utf8').matchAll(/^## (\d+\.\d+\.\d+)$/gm))if(!fs.existsSync(new URL(`./files/${v}.json`,import.meta.url)))problems.push(`Beispieldatei für Version ${v} fehlt. Bitte "node tests/files/create.mjs" ausführen.`);
for(const problem of problems)console.log('FAIL',problem);
console.log('html Fehler:',problems.length);
process.exitCode=problems.length?1:0;
