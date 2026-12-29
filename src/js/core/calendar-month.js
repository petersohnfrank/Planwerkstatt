/* ===== CalendarMonth: Termine eines Monats auf Wochen und Tage verteilen ===== */
/** Ein Monat steht als Text "jjjj-mm". */
class CalendarMonth {
  static of(date) {
    return toIsoDate(date).slice(0, 7);
  }

  static #getFirst(month) {
    const [year, number] = month.split('-').map(Number);
    return new Date(year, number - 1, 1);
  }

  static shift(month, count) {
    const first = CalendarMonth.#getFirst(month);
    return CalendarMonth.of(new Date(first.getFullYear(), first.getMonth() + count, 1));
  }

  static describe(month) {
    return CalendarMonth.#getFirst(month).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  }

  /** Erster und letzter Tag des Monats. */
  static getRange(month) {
    const first = CalendarMonth.#getFirst(month);
    return { from: toIsoDate(first), to: toIsoDate(new Date(first.getFullYear(), first.getMonth() + 1, 0)) };
  }

  /** Kalenderwoche nach ISO 8601: Es zählt das Jahr, in dem der Donnerstag liegt. */
  static getWeekNumber(date) {
    const thursday = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 3 - ((date.getDay() + 6) % 7));
    // Über UTC gerechnet, damit die Zeitumstellung nicht stört.
    const days = (Date.UTC(thursday.getFullYear(), thursday.getMonth(), thursday.getDate()) - Date.UTC(thursday.getFullYear(), 0, 1)) / 86400000;
    return Math.floor(days / 7) + 1;
  }

  /** Rückgabe: [{ number, days: [{ date, isInMonth, events }] }], jede Woche von Montag bis Sonntag. */
  static getWeeks(month, events) {
    const first = CalendarMonth.#getFirst(month);
    const { to } = CalendarMonth.getRange(month);
    const dated = events.filter((event) => parseDate(event.from) && parseDate(event.to));
    // Mehrtägige stehen oben, damit sie in einer Woche möglichst auf gleicher Höhe liegen.
    const sorted = [...dated].sort((a, b) => Number(a.from === a.to) - Number(b.from === b.to) || Calendar.compare(a, b));
    const weeks = [];
    const offset = (first.getDay() + 6) % 7;
    for (let start = 1 - offset; ; start += 7) {
      const monday = new Date(first.getFullYear(), first.getMonth(), start);
      if (toIsoDate(monday) > to) break;
      weeks.push({
        number: CalendarMonth.getWeekNumber(monday),
        days: Array.from({ length: 7 }, (_, index) => {
          const date = toIsoDate(new Date(first.getFullYear(), first.getMonth(), start + index));
          return { date, isInMonth: date.startsWith(month), events: sorted.filter((event) => event.from <= date && event.to >= date) };
        })
      });
    }
    return weeks;
  }

  /** Kurze Zeitangabe für einen Tag, z. B. "10:00" oder "Std. 5-6"; ganztägig ''. */
  static describeTime(event, date) {
    const [isFirst, isLast] = [date === event.from, date === event.to];
    const [periodFrom, periodTo] = [isFirst ? event.periodFrom : '', isLast ? event.periodTo : ''];
    if (periodFrom && periodTo) return `Std. ${Validator.joinPeriod(periodFrom, periodTo)}`;
    if (periodFrom) return `ab Std. ${periodFrom}`;
    if (periodTo) return `bis Std. ${periodTo}`;
    if (isFirst && event.timeFrom) return event.timeFrom;
    return isLast && event.timeTo ? `bis ${event.timeTo}` : '';
  }
}
