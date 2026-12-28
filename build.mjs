// Setzt src/ zur auslieferbaren planwerkstatt.html zusammen. Braucht nur Node.js.
//   node build.mjs           planwerkstatt.html erzeugen
//   node build.mjs --watch   bei jeder Änderung in src/ neu erzeugen
import fs from 'node:fs';
import path from 'node:path';

const root = import.meta.dirname;
const source = path.join(root, 'src');
const target = path.join(root, 'planwerkstatt.html');
const INCLUDE = /^([ \t]*)(?:<!--|\/\*)[ \t]*@include[ \t]+(\S+)[ \t]*(?:-->|\*\/)[ \t]*$/gm;

const read = (file) => fs.readFileSync(path.join(source, file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

/** Ersetzt jede Zeile "@include datei" durch deren Inhalt, eingerückt wie die Zeile selbst. */
export function build() {
  const used = new Set(['index.html']);
  const html = read('index.html').replace(INCLUDE, (line, indent, file) => {
    if (used.has(file)) throw new Error(`${file} ist doppelt eingebunden.`);
    used.add(file);
    const text = read(file).trimEnd();
    if (/<\/(script|style)>/i.test(text)) throw new Error(`${file} enthält ein schließendes script- oder style-Tag.`);
    return text.replace(/^(?=.)/gm, indent);
  });
  const files = fs.readdirSync(source, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(source, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
  const unused = files.filter((file) => !used.has(file));
  if (unused.length) throw new Error(`In src/index.html nicht eingebunden: ${unused.join(', ')}`);
  return html;
}

function write() {
  const html = build();
  fs.writeFileSync(target, html);
  console.log(`planwerkstatt.html erzeugt (${Math.round(Buffer.byteLength(html) / 1024)} KB)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  write();
  if (process.argv.includes('--watch')) {
    let timer;
    fs.watch(source, { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => { try { write(); } catch (error) { console.error(error.message); } }, 100);
    });
    console.log('Warte auf Änderungen in src/ … (Strg+C beendet)');
  }
}
