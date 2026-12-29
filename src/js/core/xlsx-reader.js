/* ===== XLSX_Reader: liest Excel-Dateien (.xlsx) ohne fremde Bibliothek ===== */
/** Eine .xlsx-Datei ist ein ZIP-Archiv mit XML-Dateien. Beides kann der Browser selbst lesen. */
class XLSX_Reader {
  /** Schutz vor beschädigten oder präparierten Dateien. */
  static MAX_PART_SIZE = 200 * 1024 * 1024;

  static isZip(buffer) {
    return XLSX_Reader.#startsWith(buffer, [0x50, 0x4b, 0x03, 0x04]);
  }

  /** Altes Format .xls; auch mit Kennwort geschützte .xlsx-Dateien beginnen so. */
  static isOldExcel(buffer) {
    return XLSX_Reader.#startsWith(buffer, [0xd0, 0xcf, 0x11, 0xe0]);
  }

  static #startsWith(buffer, bytes) {
    const start = new Uint8Array(buffer, 0, Math.min(bytes.length, buffer.byteLength));
    return bytes.every((byte, index) => start[index] === byte);
  }

  /** Rückgabe: Tabellenblätter in der Reihenfolge der Datei, [{ name, rows: [['Text', …], …] }]. */
  static async read(buffer) {
    const parts = XLSX_Reader.#listParts(buffer);
    const readXml = async (path) => (parts.has(path) ? XLSX_Reader.#parseXml(await XLSX_Reader.#unpack(buffer, parts.get(path))) : null);
    const rootLinks = XLSX_Reader.#readLinks(await readXml('_rels/.rels'), '');
    const bookPath = rootLinks.find(({ type }) => type.endsWith('/officeDocument'))?.path ?? 'xl/workbook.xml';
    const book = await readXml(bookPath);
    if (!book) throw new Error('Die Datei ist keine Excel-Datei.');

    const folder = bookPath.slice(0, bookPath.lastIndexOf('/') + 1);
    const links = XLSX_Reader.#readLinks(await readXml(`${folder}_rels/${bookPath.slice(folder.length)}.rels`), folder);
    const stringsPath = links.find(({ type }) => type.endsWith('/sharedStrings'))?.path;
    const stringsXml = stringsPath ? await readXml(stringsPath) : null;
    const strings = stringsXml ? XLSX_Reader.#find(stringsXml, 'si').map(XLSX_Reader.#getText) : [];

    const sheets = [];
    for (const sheet of XLSX_Reader.#find(book, 'sheet')) {
      const id = [...sheet.attributes].find(({ localName, prefix }) => prefix && localName === 'id')?.value;
      const link = links.find((item) => item.id === id);
      const xml = link?.type.endsWith('/worksheet') ? await readXml(link.path) : null;
      if (xml) sheets.push({ name: sheet.getAttribute('name') ?? '', rows: XLSX_Reader.#readRows(xml, strings) });
    }
    return sheets;
  }

  /* ----- Tabellenblatt ----- */

  static #readRows(xml, strings) {
    return XLSX_Reader.#find(xml, 'row').map((row) => {
      const values = [];
      for (const cell of XLSX_Reader.#find(row, 'c')) {
        // Leere Zellen fehlen in der Datei, daher zählt die Adresse, z. B. "C5".
        const letters = /^[A-Z]+/.exec(cell.getAttribute('r') ?? '')?.[0];
        const index = letters ? [...letters].reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1 : values.length;
        values[index] = XLSX_Reader.#readCell(cell, strings);
      }
      return Array.from(values, (value) => value ?? '');
    }).filter((row) => row.some((value) => value !== ''));
  }

  static #readCell(cell, strings) {
    const type = cell.getAttribute('t') ?? 'n';
    if (type === 'inlineStr') return XLSX_Reader.#getText(cell).trim();
    const value = XLSX_Reader.#find(cell, 'v')[0]?.textContent ?? '';
    if (type === 's') return (strings[Number(value)] ?? '').trim();
    if (type === 'e') return '';
    // Excel speichert 5,1 als 5.0999999999999996.
    if (type === 'n' && value !== '' && Number.isFinite(Number(value))) return String(Number(value));
    return value.trim();
  }

  /** Text kann in unterschiedlich formatierte Abschnitte zerlegt sein; Lautschrift (rPh) zählt nicht. */
  static #getText(node) {
    return XLSX_Reader.#find(node, 't').filter((item) => item.parentNode.localName !== 'rPh')
      .map((item) => item.textContent).join('');
  }

  /* ----- XML ----- */

  static #find(node, name) {
    return [...node.getElementsByTagNameNS('*', name)];
  }

  static #parseXml(bytes) {
    const xml = new DOMParser().parseFromString(new TextDecoder().decode(bytes), 'application/xml');
    if (xml.querySelector('parsererror')) throw new Error('Die Excel-Datei ist beschädigt.');
    return xml;
  }

  /** Verweise zwischen den Teilen der Datei; Pfade gelten ab dem Ordner oder mit "/" ab der Wurzel. */
  static #readLinks(xml, folder) {
    if (!xml) return [];
    return XLSX_Reader.#find(xml, 'Relationship').map((link) => {
      const target = link.getAttribute('Target') ?? '';
      const path = new URL(target, `https://xlsx.invalid/${folder}`).pathname.slice(1);
      return { id: link.getAttribute('Id'), type: link.getAttribute('Type') ?? '', path: decodeURIComponent(path) };
    });
  }

  /* ----- ZIP ----- */

  /** Inhaltsverzeichnis des Archivs: Pfad → { method, start, packedSize, size }. */
  static #listParts(buffer) {
    const view = new DataView(buffer);
    const broken = () => new Error('Die Excel-Datei ist beschädigt.');
    // Das Verzeichnis steht am Ende, dahinter folgt höchstens ein Kommentar.
    let end = buffer.byteLength - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) throw broken();
    const count = view.getUint16(end + 10, true);
    let position = view.getUint32(end + 16, true);
    const parts = new Map();
    try {
      for (let i = 0; i < count; i++) {
        if (view.getUint32(position, true) !== 0x02014b50) throw broken();
        const nameLength = view.getUint16(position + 28, true);
        const name = new TextDecoder().decode(new Uint8Array(buffer, position + 46, nameLength));
        const header = view.getUint32(position + 42, true);
        parts.set(name.replaceAll('\\', '/'), {
          method: view.getUint16(position + 10, true),
          packedSize: view.getUint32(position + 20, true),
          size: view.getUint32(position + 24, true),
          start: header + 30 + view.getUint16(header + 26, true) + view.getUint16(header + 28, true)
        });
        position += 46 + nameLength + view.getUint16(position + 30, true) + view.getUint16(position + 32, true);
      }
    } catch {
      throw broken();
    }
    return parts;
  }

  static async #unpack(buffer, { method, start, packedSize, size }) {
    if (size > XLSX_Reader.MAX_PART_SIZE) throw new Error('Die Excel-Datei ist zu groß.');
    try {
      const packed = new Uint8Array(buffer, start, packedSize);
      if (method === 0) return packed;
      if (method !== 8) throw new Error('Unbekanntes Verfahren');
      const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch {
      throw new Error('Die Excel-Datei ist beschädigt oder der Browser ist zu alt, um sie zu lesen.');
    }
  }
}
