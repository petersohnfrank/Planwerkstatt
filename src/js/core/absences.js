/* ===== Ausnahmen: Abgleich mit dem Plan ===== */
/** Eine Ausnahme läuft durchgehend von (Tag, Stunde) bis (Tag, Stunde); leere Stunden = ganztägig. */
class Absences {
  // handled: Felder eines Eintrags, die zeigen, dass die Ausnahme dort berücksichtigt ist.
  static TYPES = {
    teacher: { label: 'Lehrkraft', nameLabel: 'Kürzel', list: 'teachers', handled: ['teacher'] },
    class: { label: 'Klasse', nameLabel: 'Klasse', list: 'classes', handled: ['class', 'classOld'] },
    room: { label: 'Raum', nameLabel: 'Raum', list: 'rooms', handled: ['roomOld'] }
  };
  static MAX_DAYS = 400;

  /** Gemeinsame Namen von Ausnahme und Eintragsfeld. */
  static hasName({ name }, text) {
    const names = splitList(name.toLowerCase());
    return splitList(text.toLowerCase()).some((item) => names.includes(item));
  }

  static covers(absence, entry) {
    // Der schnelle Vergleich zuerst: Jeder Eintrag wird mit jeder Ausnahme verglichen.
    if (entry.date < absence.from || entry.date > absence.to || !parseDate(entry.date)) return false;
    const start = entry.date === absence.from && absence.periodFrom ? Number(absence.periodFrom) : 0;
    // Wer ab der 1. Stunde fehlt, fehlt auch bei der Aufsicht davor ("0/1").
    const first = start <= 1 ? 0 : start;
    const last = entry.date === absence.to && absence.periodTo ? Number(absence.periodTo) : Infinity;
    const slots = Validator.parsePeriod(entry.period);
    // Ohne lesbare Stunde zählt der ganze Tag.
    return !slots || slots.some((slot) => periodOrder(slot) >= first && periodOrder(slot) <= last);
  }

  static isHandledBy(absence, entry) {
    return Absences.covers(absence, entry)
      && Absences.TYPES[absence.type].handled.some((field) => Absences.hasName(absence, entry[field]));
  }

  /** Eintrag, der jemanden oder etwas trotz Ausnahme einplant. Rückgabe: { field, text } oder null. */
  static findConflict(absence, entry) {
    if (!Absences.covers(absence, entry)) return null;
    const isFree = Validator.ROOM_FREE_KINDS.includes(entry.kind);
    // Den Zeitraum erst bei einem Konflikt als Text aufbereiten, das dauert vergleichsweise lange.
    const span = () => Absences.describeSpan(absence);
    if (absence.type === 'teacher' && Absences.hasName(absence, entry.substitute)) {
      return { field: 'substitute', text: `Vertreter ${absence.name} ist laut Ausnahmen abwesend (${span()}).` };
    }
    if (absence.type === 'class' && !isFree && Absences.hasName(absence, entry.class)) {
      return { field: 'class', text: `Klasse ${absence.name} ist laut Ausnahmen abwesend (${span()}).` };
    }
    if (absence.type === 'room' && !isFree && Absences.hasName(absence, entry.room)) {
      return { field: 'room', text: `Raum ${absence.name} ist laut Ausnahmen gesperrt (${span()}).` };
    }
    return null;
  }

  /** Schultage ab heute (bei vergangenen Ausnahmen alle); liegt keiner im Zeitraum, zählen alle Tage. */
  static getDays({ from, to }, today, schoolDays = DEFAULT_SCHOOL_DAYS) {
    const start = parseDate(to >= today && from < today ? today : from);
    if (!start || !parseDate(to)) return [];
    const days = [];
    for (let i = 0; i < Absences.MAX_DAYS; i++) {
      const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      if (toIsoDate(day) > to) break;
      days.push(day);
    }
    const found = days.filter((day) => isSchoolDay(day, schoolDays));
    return (found.length ? found : days).map(toIsoDate);
  }

  /** Überschneidet sich die Ausnahme mit dem Zeitraum? Leere Grenzen sind offen, ungültige Daten bleiben sichtbar. */
  static isInRange(absence, from, to) {
    if (!parseDate(absence.from) || !parseDate(absence.to)) return true;
    return (!from || absence.to >= from) && (!to || absence.from <= to);
  }

  static describeSpan({ from, to, periodFrom, periodTo }) {
    const format = (value) => parseDate(value)?.toLocaleDateString('de-DE',
      { day: '2-digit', month: '2-digit', year: 'numeric' }) ?? value;
    if (from === to) {
      if (periodFrom && periodTo) {
        return `${format(from)}, Stunde ${Validator.displayPeriod(Validator.joinPeriod(periodFrom, periodTo))}`;
      }
      return [format(from), periodFrom && `ab Stunde ${periodFrom}`, periodTo && `bis Stunde ${periodTo}`]
        .filter(Boolean).join(', ');
    }
    return `${format(from)}${periodFrom ? ` (ab Stunde ${periodFrom})` : ''} bis ${format(to)}${periodTo ? ` (bis Stunde ${periodTo})` : ''}`;
  }

  /** Vorbelegung für einen neuen Planeintrag an diesem Tag. */
  static createDefaults(absence, date) {
    const { type, name, from, to, periodFrom, periodTo } = absence;
    const isFullDay = !(date === from && periodFrom) && !(date === to && periodTo);
    const defaults = { date, [type === 'room' ? 'roomOld' : type]: name };
    if (from === to && periodFrom && periodTo) defaults.period = Validator.joinPeriod(periodFrom, periodTo);
    // Das SPH sieht "Entfall" nur vor, wenn die Klasse den ganzen Tag abwesend ist.
    if (type === 'class' && isFullDay) defaults.kind = 'Entfall';
    return defaults;
  }
}
