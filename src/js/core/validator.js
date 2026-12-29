/* ===== Validator: weiche Prüfung der Planeinträge ===== */
class Validator {
  static SWAP_KINDS = ['Tausch', 'Lehrertausch'];
  static ROOM_FREE_KINDS = ['Entfall', 'Freisetzung'];
  static MAX_PERIOD = 20;

  /** Zerlegt "1", "1-2" oder "2/3" in belegte Zeiten; sonst null. */
  static parsePeriod(value) {
    const single = /^(\d+)\.?$/.exec(value);
    const pair = /^(\d+)\.?\s*([-–/])\s*(\d+)\.?$/.exec(value);
    if (single) return [String(Number(single[1]))];
    if (!pair) return null;
    const [first, last] = [Number(pair[1]), Number(pair[3])];
    if (first >= last || last > Validator.MAX_PERIOD) return null;
    if (pair[2] === '/') return [`${first}/${last}`];
    return Array.from({ length: last - first + 1 }, (_, index) => String(first + index));
  }

  /** Vereinheitlicht für das SPH: "1. – 4." wird "1-4"; Unbekanntes bleibt unverändert. */
  static formatPeriod(value, separator = '-') {
    const slots = Validator.parsePeriod(value);
    if (!slots) return value;
    return slots.length > 1 ? `${slots[0]}${separator}${slots.at(-1)}` : slots[0];
  }

  /** Darstellung im Plan: "1 - 4". */
  static displayPeriod(value) {
    return Validator.formatPeriod(value, ' - ');
  }

  /** Zerlegt einen Bereich für die Felder "von" und "bis". */
  static splitPeriod(value) {
    const range = /^(\d+)\.?\s*[-–]\s*(\d+)\.?$/.exec(value);
    return range ? [range[1], range[2]] : [value, ''];
  }

  static isReversed(value) {
    const [from, to] = Validator.splitPeriod(value);
    return Boolean(to) && Number(to) < Number(from);
  }

  static joinPeriod(from, to) {
    const [first, last] = [from, to].map((part) => Validator.formatPeriod(part));
    if (!first || !last || first === last) return first || last;
    return `${first}-${last}`;
  }

  /** Ergebnis: Map von Eintrags-ID auf [{ field, level: 'error'|'warning', text }]. */
  static check(entries, absences = [], today = toIsoDate(new Date()), freeTimes = null) {
    const result = new Map(entries.map((entry) => [entry.id, Validator.checkFields(entry, today)]));
    const add = (entry, field, text) => {
      const issues = result.get(entry.id);
      // Blöcke treffen sich in mehreren Stunden, gemeldet wird nur einmal.
      if (!issues.some((issue) => issue.text === text)) issues.push({ field, level: 'warning', text });
    };

    const bySlot = new Map();
    for (const entry of entries) {
      if (!parseDate(entry.date)) continue;
      for (const slot of Validator.parsePeriod(entry.period) ?? []) {
        const key = `${entry.date}|${slot}`;
        const others = bySlot.get(key) ?? [];
        for (const other of others) {
          Validator.comparePair(entry, other, add);
          Validator.comparePair(other, entry, add);
          Validator.compareRooms(entry, other, slot, add);
        }
        bySlot.set(key, [...others, entry]);
      }
      const freeText = freeTimes?.findConflict(entry);
      if (freeText) add(entry, 'date', freeText);
      for (const absence of absences) {
        const conflict = Absences.findConflict(absence, entry);
        if (conflict) add(entry, conflict.field, conflict.text);
      }
    }
    return result;
  }

  static checkFields(entry, today) {
    const issues = [];
    const add = (field, level, text) => issues.push({ field, level, text });
    if (!entry.date) add('date', 'error', 'Das Datum fehlt. Ohne Datum scheitert der SPH-Upload.');
    else if (!parseDate(entry.date)) add('date', 'error', `„${entry.date}“ ist kein gültiges Datum.`);
    else if (entry.date < today) add('date', 'warning', 'Das Datum liegt in der Vergangenheit. Das SPH ignoriert den Eintrag.');

    if (!entry.period) add('period', 'error', 'Die Stunde fehlt. Ohne Stunde scheitert der SPH-Upload.');
    else if (Validator.isReversed(entry.period)) {
      add('period', 'warning', `Die Stunde „bis“ liegt vor der Stunde „von“ (${entry.period}). Doppelbuchungen werden dafür nicht geprüft.`);
    } else if (!Validator.parsePeriod(entry.period)) {
      add('period', 'warning', `Die Stunde „${entry.period}“ hat kein SPH-Format wie „1“, „1-4“ oder „2/3“. Doppelbuchungen werden dafür nicht geprüft.`);
    }
    if (splitList(entry.group ?? '').length > 1) {
      add('group', 'warning', 'Das SPH übernimmt nur eine Lerngruppe je Eintrag. Bitte für jede Lerngruppe einen eigenen Eintrag anlegen.');
    }
    return issues;
  }

  /** Mitbetreuung und eine je Klasse erfasste Lerngruppe sind gewollte Überschneidungen. */
  static isIntended(a, b) {
    return a.kind === 'Mitbetreuung' || b.kind === 'Mitbetreuung'
      || Boolean(a.group && a.group === b.group && a.class !== b.class);
  }

  static describe(entry) {
    return `Stunde ${Validator.displayPeriod(entry.period)}${entry.class || entry.group ? `, ${entry.class || entry.group}` : ''}`;
  }

  /** Meldet Personenkonflikte beim ersten der beiden Einträge. */
  static comparePair(entry, other, add) {
    if (Validator.isIntended(entry, other)) return;
    const where = Validator.describe(other);
    // Wie überall in der App zählt bei Kürzeln die Groß- und Kleinschreibung nicht.
    const includes = (text, name) => splitList(text).some((item) => item.toLowerCase() === name.toLowerCase());
    const isSwap = [entry, other].some((item) => Validator.SWAP_KINDS.includes(item.kind));

    for (const name of splitList(entry.substitute)) {
      if (includes(other.substitute, name)) {
        add(entry, 'substitute', `Vertreter ${name} ist gleichzeitig eingeplant (${where}).`);
      } else if (!isSwap && includes(other.teacher, name)) {
        add(entry, 'substitute', `Vertreter ${name} ist gleichzeitig selbst als Lehrer eingetragen (${where}).`);
      }
    }
    for (const name of splitList(entry.teacher)) {
      if (includes(other.teacher, name)) {
        add(entry, 'teacher', `Lehrer ${name} ist gleichzeitig noch einmal eingetragen (${where}).`);
      } else if (!isSwap && includes(other.substitute, name)) {
        add(entry, 'teacher', `Lehrer ${name} ist gleichzeitig als Vertreter eingeplant (${where}).`);
      }
    }
  }

  static compareRooms(a, b, slot, add) {
    // In Pausen beaufsichtigen oft mehrere Personen denselben Ort.
    if (!a.room || slot.includes('/') || Validator.isIntended(a, b)) return;
    if ([a, b].some((entry) => Validator.ROOM_FREE_KINDS.includes(entry.kind))) return;
    for (const [entry, other] of [[a, b], [b, a]]) {
      const occupied = splitList(other.room.toLowerCase());
      for (const room of splitList(entry.room)) {
        if (!occupied.includes(room.toLowerCase())) continue;
        add(entry, 'room', `Raum ${room} ist gleichzeitig belegt (${Validator.describe(other)}).`);
      }
    }
  }
}
