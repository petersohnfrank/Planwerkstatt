/* ===== Kalender: Termine und ihre unterrichtsfreien Zeiten ===== */
/**
 * Ein Termin läuft wie eine Ausnahme durchgehend vom Beginn bis zum Ende.
 * Zeiten stehen als Uhrzeit (timeFrom, timeTo) oder als Stunde (periodFrom, periodTo); leer = ganztägig.
 */
class Calendar {
  static KEYS = ['title', 'kind', 'from', 'to', 'timeFrom', 'timeTo', 'periodFrom', 'periodTo',
    'place', 'description', 'audience', 'responsible'];
  /** Arten, die im Schulportal für freie Tage stehen, und die Art abgerufener Feiertage. */
  static FREE_KINDS = ['Ferien', 'Ferien & freie Tage', 'Feiertag'];

  static isFreeKind(kind) {
    return Calendar.FREE_KINDS.some((name) => name.toLowerCase() === kind.trim().toLowerCase());
  }

  static compare(a, b) {
    const start = (event) => event.timeFrom || (event.periodFrom ? `~${event.periodFrom.padStart(2, '0')}` : '');
    return compareText(a.from, b.from) || compareText(start(a), start(b)) || compareText(a.to, b.to)
      || compareText(a.title, b.title);
  }

  /** Zeitraum als Text, z. B. "Mo., 12.01.2099, 10:00 bis 13:00 Uhr". */
  static describeSpan(event) {
    const { from, to, timeFrom, timeTo, periodFrom, periodTo } = event;
    const format = (value) => parseDate(value)?.toLocaleDateString('de-DE',
      { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }) ?? value;
    const start = periodFrom ? `ab Stunde ${periodFrom}` : timeFrom && `ab ${timeFrom} Uhr`;
    const end = periodTo ? `bis Stunde ${periodTo}` : timeTo && `bis ${timeTo} Uhr`;
    if (from !== to) {
      return `${format(from)}${start ? ` (${start})` : ''} bis ${format(to)}${end ? ` (${end})` : ''}`;
    }
    if (periodFrom && periodTo) {
      return `${format(from)}, Stunde ${Validator.displayPeriod(Validator.joinPeriod(periodFrom, periodTo))}`;
    }
    if (timeFrom && timeTo) return `${format(from)}, ${timeFrom} bis ${timeTo} Uhr`;
    return [format(from), start, end].filter(Boolean).join(', ');
  }

  /** Suche über alle Angaben und Filter nach Zeitraum. */
  static select(events, { from, to, query, onlyFree }) {
    const matching = events.filter((event) => !onlyFree || event.isFree);
    const found = ListPage.search(matching, query, (event) =>
      [...Calendar.KEYS.map((key) => event[key]), Calendar.describeSpan(event), event.isFree ? 'unterrichtsfrei' : ''].join('\n'));
    return found.filter((event) => Absences.isInRange(event, from, to));
  }
}

/** Unterrichtsfreie Zeiten aller Termine, je Tag in Stunden umgerechnet. Gilt immer für die ganze Schule. */
class FreeTimes {
  /** periods: Stundentafel; sie ordnet Uhrzeiten den Stunden zu. */
  constructor(events, periods) {
    this.events = events.filter((event) => event.isFree && parseDate(event.from) && parseDate(event.to));
    // Pausen wie "2/3" zählen nicht als Stunde.
    this.lessons = periods.map(({ short, start, end }) => ({ number: Number(/^(\d+)\.?$/.exec(short)?.[1]), start, end }))
      .filter(({ number }) => number >= 1 && number <= Validator.MAX_PERIOD).sort((a, b) => a.number - b.number);
    this.days = new Map();
  }

  /** Alle Stunden, die es an einem Tag gibt; ohne Stundentafel jede mögliche. */
  get numbers() {
    return this.lessons.length ? this.lessons.map(({ number }) => number)
      : Array.from({ length: Validator.MAX_PERIOD }, (_, index) => index + 1);
  }

  /** Rückgabe: { isAllDay, free: Set der freien Stunden, names, hasUnknownTime } oder null. */
  getDay(date) {
    if (!this.days.has(date)) this.days.set(date, this.#createDay(date));
    return this.days.get(date);
  }

  #createDay(date) {
    const events = this.events.filter((event) => event.from <= date && event.to >= date);
    if (!events.length) return null;
    const day = { isAllDay: false, free: new Set(), names: [], hasUnknownTime: false };
    for (const event of events) {
      // An mittleren Tagen eines mehrtägigen Termins gelten Beginn und Ende nicht.
      const start = date === event.from ? { time: event.timeFrom, period: event.periodFrom } : {};
      const end = date === event.to ? { time: event.timeTo, period: event.periodTo } : {};
      if (!day.names.includes(event.title)) day.names.push(event.title);
      if (!start.time && !start.period && !end.time && !end.period) {
        day.isAllDay = true;
        continue;
      }
      if (start.period || end.period) {
        for (let n = Number(start.period) || 1; n <= (Number(end.period) || Validator.MAX_PERIOD); n++) day.free.add(n);
      } else {
        const timed = this.lessons.filter((lesson) => lesson.start && lesson.end);
        if (!timed.length) day.hasUnknownTime = true;
        // Eine nur teilweise betroffene Stunde findet statt.
        for (const lesson of timed) {
          if (lesson.start >= (start.time || '00:00') && lesson.end <= (end.time || '23:59')) day.free.add(lesson.number);
        }
      }
    }
    if (day.free.size && this.numbers.every((number) => day.free.has(number))) day.isAllDay = true;
    return day;
  }

  /** Betrifft die Ausnahme an diesem Tag nur freie Stunden? Rückgabe: { isFree, text } oder null. */
  checkAbsence(absence, date) {
    const day = this.getDay(date);
    if (!day) return null;
    const name = day.names.join(', ');
    if (day.isAllDay) return { isFree: true, text: name };
    if (!day.free.size) {
      return day.hasUnknownTime ? { isFree: false, text: `zeitweise (${name})` } : null;
    }
    const first = date === absence.from && absence.periodFrom ? Number(absence.periodFrom) : 1;
    const last = date === absence.to && absence.periodTo ? Number(absence.periodTo) : Validator.MAX_PERIOD;
    const needed = this.numbers.filter((number) => number >= first && number <= last);
    const text = `${this.describeHours(day)} (${name})`;
    return { isFree: needed.length > 0 && needed.every((number) => day.free.has(number)), text };
  }

  /** "ab Stunde 5", "bis Stunde 2" oder "Stunde 3 - 4". */
  describeHours(day) {
    const { numbers } = this;
    const free = numbers.filter((number) => day.free.has(number));
    const isBlock = free.at(-1) - free[0] === free.length - 1;
    if (!isBlock) return `Stunde ${free.join(', ')}`;
    if (free.at(-1) === numbers.at(-1)) return `ab Stunde ${free[0]}`;
    if (free[0] === numbers[0]) return `bis Stunde ${free.at(-1)}`;
    return `Stunde ${Validator.displayPeriod(Validator.joinPeriod(String(free[0]), String(free.at(-1))))}`;
  }

  /** Text der Warnung für einen Planeintrag in unterrichtsfreier Zeit oder ''. */
  findConflict(entry) {
    const day = this.getDay(entry.date);
    if (!day) return '';
    const name = day.names.join(', ');
    if (day.isAllDay) return `Der Tag ist laut Kalender unterrichtsfrei (${name}).`;
    const slots = Validator.parsePeriod(entry.period) ?? [];
    // Eine Pause wie "5/6" ist frei, wenn beide Stunden daneben frei sind. Vor der ersten und nach der letzten Stunde zählt
    // nur die eine, die es gibt.
    const isFree = (slot) => {
      const parts = slot.split('/').map(Number);
      const existing = parts.filter((number) => this.numbers.includes(number));
      return (existing.length ? existing : parts).every((number) => day.free.has(number));
    };
    return slots.some(isFree) ? `Laut Kalender unterrichtsfrei: ${this.describeHours(day)} (${name}).` : '';
  }
}
