/* ===== Schuljahr: eingeteilt in Kalenderwochen, Halbjahre und Ferienwochen ===== */
class SchoolYear {
  // Mehr ist ein Tippfehler. Die Grenze verhindert zugleich endlose Wochenlisten.
  static MAX_DAYS = 400;
  /** Terminarten, die eine Woche zur Ferienwoche machen: eigene, abgerufene und die des Schulportals. */
  static HOLIDAY_KINDS = ['ferien', 'ferien & freie tage'];

  /** Vollständiges Datum ab dem Jahr 2000. Beim Eintippen liefert der Browser zwischendurch Jahre wie 0002. */
  static isDate(value) {
    return typeof value === 'string' && /^2\d{3}-\d{2}-\d{2}$/.test(value) && parseDate(value) !== null;
  }

  /** settings: Einstellungen der App; events: Termine des Kalenders. */
  constructor({ schoolYearFrom, schoolYearTo, secondHalfFrom, schoolDays }, events = []) {
    Object.assign(this, { from: schoolYearFrom, to: schoolYearTo, secondHalfFrom, schoolDays });
    this.holidays = events.filter((event) => SchoolYear.HOLIDAY_KINDS.includes(event.kind.trim().toLowerCase())
      && parseDate(event.from) && parseDate(event.to));
    this.weeks = this.problem ? [] : this.#createWeeks();
  }

  /** Verständlicher Hinweis, wenn sich aus den Angaben kein Schuljahr ergibt, sonst ''. */
  get problem() {
    const { from, to } = this;
    if (!from && !to) return 'Noch nicht festgelegt.';
    if (!from) return 'Der Beginn fehlt noch.';
    if (!to) return 'Das Ende fehlt noch.';
    if (to <= from) return 'Das Ende liegt nicht nach dem Beginn.';
    const days = Math.round((parseDate(to) - parseDate(from)) / 86400000);
    return days > SchoolYear.MAX_DAYS ? 'Das Schuljahr ist länger als 13 Monate. Bitte Beginn und Ende prüfen.' : '';
  }

  get hasSecondHalf() {
    return this.weeks.length > 0 && this.secondHalfFrom > this.from && this.secondHalfFrom <= this.to;
  }

  /** Wochen, in denen Unterricht stattfinden kann. */
  get teachingWeeks() {
    return this.weeks.filter((week) => !week.holiday);
  }

  /**
   * Kalenderwochen nach ISO 8601 mit mindestens einem Unterrichtstag im Schuljahr.
   * Rückgabe: [{ id: "2026-W32", year, number, from, to, half, holiday }], from ist der Montag, to der Sonntag,
   * half 1 oder 2 (ohne Angabe zum Halbjahr 0), holiday der Name der Ferien oder ''.
   */
  #createWeeks() {
    const start = parseDate(this.from);
    const offset = (start.getDay() + 6) % 7;
    const weeks = [];
    for (let day = start.getDate() - offset; ; day += 7) {
      const dates = Array.from({ length: 7 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), day + index));
      const [from, to] = [toIsoDate(dates[0]), toIsoDate(dates[6])];
      if (from > this.to) return weeks;
      const days = dates.filter((date) => isSchoolDay(date, this.schoolDays)).map(toIsoDate)
        .filter((date) => date >= this.from && date <= this.to);
      if (!days.length) continue;
      // Zum Jahreswechsel zählt das Jahr, in dem der Donnerstag liegt.
      const [year, number] = [dates[3].getFullYear(), CalendarMonth.getWeekNumber(dates[0])];
      weeks.push({
        id: `${year}-W${String(number).padStart(2, '0')}`, year, number, from, to,
        half: this.#getHalf(days), holiday: this.#getHoliday(days)
      });
    }
  }

  /** Die Woche, in der das zweite Halbjahr beginnt, gehört ganz dazu. */
  #getHalf(days) {
    const start = this.secondHalfFrom;
    if (!(start > this.from && start <= this.to)) return 0;
    return days.at(-1) >= start ? 2 : 1;
  }

  /** Nur wenn an allen Unterrichtstagen der Woche ganztägig Ferien sind. */
  #getHoliday(days) {
    const names = new Set();
    for (const date of days) {
      const found = this.holidays.find((event) => event.from <= date && event.to >= date
        && !(date === event.from && (event.timeFrom || event.periodFrom))
        && !(date === event.to && (event.timeTo || event.periodTo)));
      if (!found) return '';
      names.add(found.title || 'Ferien');
    }
    return [...names].join(', ');
  }

  /** Zum Beispiel "2026/27", innerhalb eines Kalenderjahres "2026". */
  get name() {
    const [first, last] = [this.from.slice(0, 4), this.to.slice(0, 4)];
    return first === last ? first : `${first}/${last.slice(-2)}`;
  }

  describe() {
    const { weeks } = this;
    if (!weeks.length) return this.problem || 'Der Zeitraum enthält keinen Unterrichtstag.';
    const format = ({ number, year }) => `KW ${number}/${year}`;
    const holidays = weeks.length - this.teachingWeeks.length;
    const second = weeks.find(({ half }) => half === 2);
    return [
      `Schuljahr ${this.name}: ${weeks.length === 1 ? '1 Kalenderwoche' : `${weeks.length} Kalenderwochen`}, ${format(weeks[0])} bis ${format(weeks.at(-1))}.`,
      holidays ? `Davon Ferienwochen: ${holidays}.` : 'Im Kalender stehen dafür noch keine ganzen Ferienwochen.',
      !this.secondHalfFrom ? 'Der Beginn des 2. Halbjahres fehlt noch.'
        : second ? `Das 2. Halbjahr beginnt mit ${format(second)}.` : 'Der Beginn des 2. Halbjahres liegt nicht im Schuljahr.'
    ].join(' ');
  }

  /** Folgen zwei gerade oder zwei ungerade Wochen aufeinander? Das passiert in Jahren mit 53 Wochen. */
  get hasParityBreak() {
    return this.weeks.some(({ number }, index) => index > 0 && (number - this.weeks[index - 1].number) % 2 === 0);
  }
}
