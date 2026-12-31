/* ===== Schuljahr: Beginn und Ende aus den Einstellungen, eingeteilt in Kalenderwochen ===== */
class SchoolYear {
  // Mehr ist ein Tippfehler. Die Grenze verhindert zugleich endlose Wochenlisten.
  static MAX_DAYS = 400;

  /** Vollständiges Datum ab dem Jahr 2000. Beim Eintippen liefert der Browser zwischendurch Jahre wie 0002. */
  static isDate(value) {
    return typeof value === 'string' && /^2\d{3}-\d{2}-\d{2}$/.test(value) && parseDate(value) !== null;
  }

  /** Verständlicher Hinweis, wenn sich aus den Angaben kein Schuljahr ergibt, sonst ''. */
  static getProblem(from, to) {
    if (!from && !to) return 'Noch nicht festgelegt.';
    if (!from) return 'Der Beginn fehlt noch.';
    if (!to) return 'Das Ende fehlt noch.';
    if (to <= from) return 'Das Ende liegt nicht nach dem Beginn.';
    const days = Math.round((parseDate(to) - parseDate(from)) / 86400000);
    return days > SchoolYear.MAX_DAYS ? 'Das Schuljahr ist länger als 13 Monate. Bitte Beginn und Ende prüfen.' : '';
  }

  /**
   * Kalenderwochen nach ISO 8601 mit mindestens einem Tag von Montag bis Freitag im Schuljahr.
   * Rückgabe: [{ year, number, from, to }], from ist der Montag, to der Sonntag.
   */
  static getWeeks(from, to) {
    if (SchoolYear.getProblem(from, to)) return [];
    const start = parseDate(from);
    const offset = (start.getDay() + 6) % 7;
    const weeks = [];
    for (let day = start.getDate() - offset; ; day += 7) {
      const getDay = (index) => new Date(start.getFullYear(), start.getMonth(), day + index);
      const monday = getDay(0);
      if (toIsoDate(monday) > to) return weeks;
      if (toIsoDate(getDay(4)) < from) continue;
      weeks.push({
        // Zum Jahreswechsel zählt das Jahr, in dem der Donnerstag liegt.
        year: getDay(3).getFullYear(), number: CalendarMonth.getWeekNumber(monday),
        from: toIsoDate(monday), to: toIsoDate(getDay(6))
      });
    }
  }

  /** Zum Beispiel "2026/27", innerhalb eines Kalenderjahres "2026". */
  static getName(from, to) {
    const [first, last] = [from.slice(0, 4), to.slice(0, 4)];
    return first === last ? first : `${first}/${last.slice(-2)}`;
  }

  static describe(from, to) {
    const weeks = SchoolYear.getWeeks(from, to);
    if (!weeks.length) return SchoolYear.getProblem(from, to) || 'Der Zeitraum enthält keinen Schultag.';
    const format = ({ number, year }) => `KW ${number}/${year}`;
    const count = weeks.length === 1 ? '1 Kalenderwoche' : `${weeks.length} Kalenderwochen`;
    return `Schuljahr ${SchoolYear.getName(from, to)}: ${count}, ${format(weeks[0])} bis ${format(weeks.at(-1))}, einschließlich Ferien.`;
  }
}
