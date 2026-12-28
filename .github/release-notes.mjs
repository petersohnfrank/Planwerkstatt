// Prüft die Versionskennzeichnung und gibt die Beschreibung des Releases aus CHANGELOG.md aus.
//   node .github/release-notes.mjs v0.11.0
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const stop = (text) => { console.error(text); process.exit(1); };

const tag = process.argv[2] ?? '';
const version = /^v(\d+\.\d+\.\d+)$/.exec(tag)?.[1] ?? stop(`„${tag}“ ist keine Kennzeichnung wie v1.2.3.`);
const appVersion = /const APP_VERSION = '([^']*)'/.exec(read('planwerkstatt.html'))?.[1];
if (appVersion !== version) stop(`planwerkstatt.html hat Version ${appVersion}, die Kennzeichnung ist ${tag}.`);

const section = read('CHANGELOG.md').split(/^## /m).find((part) => part.split('\n', 1)[0].trim() === version);
const notes = section?.slice(section.indexOf('\n')).trim() || stop(`CHANGELOG.md hat keinen Text zu Version ${version}.`);
console.log(`${notes}\n\n**Installation:** Unten bei „Assets“ die Datei planwerkstatt.html herunterladen und doppelklicken. Die ZIP-Datei mit dem Quellcode ist nur für Entwickler gedacht.`);
