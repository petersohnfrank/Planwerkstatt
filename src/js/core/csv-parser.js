/* ===== CSV_Parser ===== */
class CSV_Parser {
  /** Zerlegt CSV-Text in Zeilen aus Feldern; komplett leere Zeilen entfallen. */
  static parse(text, delimiter) {
    const source = text.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;

    const endField = () => { row.push(field.trim()); field = ''; };
    const endRow = () => {
      endField();
      if (row.some((value) => value !== '')) rows.push(row);
      row = [];
    };

    for (let i = 0; i < source.length; i++) {
      const char = source[i];
      if (quoted) {
        if (char !== '"') field += char;
        else if (source[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else if (char === '"' && field.trim() === '') {
        field = '';
        quoted = true;
      } else if (char === delimiter) {
        endField();
      } else if (char === '\n' || char === '\r') {
        if (char === '\r' && source[i + 1] === '\n') i++;
        endRow();
      } else {
        field += char;
      }
    }
    if (quoted) throw new Error('Ein Anführungszeichen in der CSV-Datei wird nicht geschlossen.');
    endRow();
    return rows;
  }

  /**
   * Ordnet Spalten über die Kopfzeile zu. columns: { feld: 'Spaltenname' },
   * optionalColumns: { feld: ['mögliche', 'Spaltennamen'] }
   */
  static parseColumns(text, delimiter, columns, optionalColumns = {}) {
    return CSV_Parser.mapColumns(CSV_Parser.parse(text, delimiter), columns, optionalColumns);
  }

  /** Wie parseColumns, aber für schon zerlegte Zeilen; die erste ist die Kopfzeile. */
  static mapColumns([header = [], ...rows], columns, optionalColumns = {}) {
    const names = header.map((name) => name.toLowerCase());
    const positions = Object.entries(columns)
      .map(([key, name]) => [key, names.indexOf(name.toLowerCase())]);
    const missing = positions.filter(([, index]) => index < 0).map(([key]) => columns[key]);
    if (missing.length) {
      throw new Error(`In der Datei fehlen diese Spalten: ${missing.join(', ')}.`);
    }
    for (const [key, aliases] of Object.entries(optionalColumns)) {
      positions.push([key, names.findIndex((name) =>
        aliases.some((alias) => alias.toLowerCase() === name))]);
    }
    return rows.map((row) =>
      Object.fromEntries(positions.map(([key, index]) => [key, row[index] ?? ''])));
  }
}
