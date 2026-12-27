/* ===== SPH_Export: CSV im Format des Schulportals ===== */
class SPH_Export {
  static DELIMITER = ';';

  /** Einträge im Zeitraum; leere Grenzen sind offen. Undatierte gehören nie dazu. */
  static inRange(entries, from, to) {
    return entries.filter((entry) => parseDate(entry.date)
      && (!from || entry.date >= from) && (!to || entry.date <= to));
  }

  /** Trennt exportierbare Einträge von solchen, an denen der Upload scheitert. */
  static select(entries, from, to) {
    const dated = SPH_Export.inRange(entries, from, to);
    const included = dated.filter((entry) => entry.period);
    const undated = entries.filter((entry) => !parseDate(entry.date)).length;
    return { included, omitted: dated.length - included.length + undated };
  }

  static escape(value) {
    const text = value.replace(/\s*[\r\n]+\s*/g, ' ');
    return /[;"]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }

  static toCsv(entries) {
    const lines = entries.map((entry) => ENTRY_FIELDS.map(({ key }) =>
      SPH_Export.escape(key === 'period' ? Validator.formatPeriod(entry.period) : entry[key])));
    return [ENTRY_FIELDS.map((field) => field.column), ...lines]
      .map((line) => `${line.join(SPH_Export.DELIMITER)}\r\n`).join('');
  }
}
