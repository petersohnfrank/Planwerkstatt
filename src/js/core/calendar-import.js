/* ===== Termine übernehmen: aus dem Schulportal oder aus dem Ferienabruf ===== */
class CalendarImport {
  static COLUMNS = { title: 'Titel', kind: 'Art', from: 'Von_Datum', timeFrom: 'Von_Uhrzeit', to: 'Bis_Datum', timeTo: 'Bis_Uhrzeit' };
  static OPTIONAL = { description: ['Beschreibung'], place: ['Ort'], audience: ['Zielgruppe'], responsible: ['Verantwortlich'] };

  static createEvent(values) {
    return { ...Object.fromEntries(Calendar.KEYS.map((key) => [key, ''])), isFree: false, ...values };
  }

  /** Liest die Tabellen einer Datei (GroupImport.readTables). Rückgabe: { events, skipped } */
  static read(tables) {
    const columns = Object.values(CalendarImport.COLUMNS);
    const countKnown = ([header = []]) => header.filter((name) =>
      columns.some((column) => column.toLowerCase() === name.toLowerCase())).length;
    const [best = []] = [...tables].sort((a, b) => countKnown(b) - countKnown(a));
    const events = [];
    let skipped = 0;
    for (const row of CSV_Parser.mapColumns(best, CalendarImport.COLUMNS, CalendarImport.OPTIONAL)) {
      const [from, to] = [normalizeDate(row.from), normalizeDate(row.to || row.from)];
      const hasBadTime = [row.timeFrom, row.timeTo].some((time) => time && !normalizeTime(time));
      if (!row.title || !parseDate(from) || !parseDate(to) || to < from || hasBadTime) { skipped++; continue; }
      // Das Schulportal schreibt offene Zeiten als 00:00 und 23:59.
      const timeFrom = normalizeTime(row.timeFrom).replace('00:00', '');
      const timeTo = normalizeTime(row.timeTo).replace('23:59', '');
      events.push(CalendarImport.createEvent({ ...row, from, to, timeFrom, timeTo, isFree: Calendar.isFreeKind(row.kind) }));
    }
    if (!events.length) throw new Error('Die Datei enthält keinen lesbaren Termin.');
    return { events, skipped };
  }

  static #getTitle(event) {
    return event.title.toLowerCase().replace(/\s+/g, ' ').trim();
  }

  /** Das Schulportal vergibt in der Datei keine Kennung. Als gleich gilt: Titel, Beginn und Ende. */
  static getKey(event) {
    return [CalendarImport.#getTitle(event), event.from, event.to, event.timeFrom, event.timeTo, event.periodFrom, event.periodTo].join('|');
  }

  /**
   * Vergleicht mit dem Bestand, ohne etwas zu ändern. Rückgabe: { items, known }
   * items: [{ event, state, existing, isSelected }], state: 'new' | 'changed' (gleicher Titel und Tag,
   * andere Zeit) | 'free' (vorhanden, aber noch nicht als unterrichtsfrei gekennzeichnet).
   */
  static plan(existingEvents, events) {
    const byKey = new Map(existingEvents.map((event) => [CalendarImport.getKey(event), event]));
    const fileKeys = new Set(events.map(CalendarImport.getKey));
    const getDayKey = (event) => `${CalendarImport.#getTitle(event)}|${event.from}`;
    // Nur Termine, die so nicht mehr in der Datei stehen, können geändert worden sein.
    const candidates = new Map(existingEvents.filter((event) => !fileKeys.has(CalendarImport.getKey(event)))
      .map((event) => [getDayKey(event), event]));
    const seen = new Set();
    const items = [];
    let known = 0;
    for (const event of events) {
      const key = CalendarImport.getKey(event);
      const same = byKey.get(key);
      if (seen.has(key) || (same && (same.isFree || !event.isFree))) { known++; continue; }
      seen.add(key);
      if (same) {
        items.push({ event, state: 'free', existing: same, isSelected: true });
        continue;
      }
      const existing = candidates.get(getDayKey(event));
      candidates.delete(getDayKey(event));
      items.push({ event, state: existing ? 'changed' : 'new', existing: existing ?? null, isSelected: !existing && !event.isLocal });
    }
    items.sort((a, b) => Calendar.compare(a.event, b.event));
    return { items, known };
  }

  /** choices: [{ item, isFree }]. Rückgabe: Funktion zum Rückgängigmachen; false nach späteren Änderungen. */
  static apply(store, choices) {
    const before = JSON.stringify(store.data.events);
    for (const { item: { event, state, existing }, isFree } of choices) {
      // Eigene Angaben zu vorhandenen Terminen bleiben, geändert werden nur Zeit und Unterrichtsfrei.
      const { to, timeFrom, timeTo, periodFrom, periodTo } = event;
      if (state === 'changed') Object.assign(existing, { to, timeFrom, timeTo, periodFrom, periodTo, isFree });
      else if (state === 'free') existing.isFree = isFree;
      else {
        store.data.events.push({ id: createId(), isFree, ...Object.fromEntries(Calendar.KEYS.map((key) => [key, event[key]])) });
      }
    }
    store.persist();
    const after = JSON.stringify(store.data.events);
    return () => {
      if (JSON.stringify(store.data.events) !== after) return false;
      store.data.events = JSON.parse(before);
      store.persist();
      return true;
    };
  }
}
