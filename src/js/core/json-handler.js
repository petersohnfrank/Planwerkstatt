/* ===== JSON_Handler ===== */
class JSON_Handler {
  /** Angaben zur Datei selbst, die nicht zum Datenbestand gehören. */
  static META_KEYS = ['app', 'version', 'appVersion'];

  static serialize(data) {
    return JSON.stringify({ app: 'vertretungsplan', version: Migrations.VERSION, appVersion: APP_VERSION, ...data }, null, 2);
  }

  /**
   * Prüft und bereinigt den Inhalt einer App-Datei; wirft bei unbrauchbaren Dateien.
   * fallback liefert Listen und Einstellungen, die in älteren Dateien noch fehlen.
   * onUpgrade(appVersion) läuft, bevor ein älteres Format umgestellt wird.
   */
  static parse(text, fallback = {}, onUpgrade = undefined) {
    let raw;
    try {
      raw = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch {
      throw new Error('Die Datei enthält kein gültiges JSON.');
    }
    const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
    if (isObject(raw)) raw = Migrations.upgrade(raw, onUpgrade);
    const missing = Object.keys(LISTS).filter((name) =>
      !LISTS[name].optional && !Array.isArray(raw?.[name]));
    if (!isObject(raw?.school) || missing.length) {
      throw new Error('Die Datei ist keine vollständige Datei dieser App.');
    }

    const toText = (value) =>
      ['string', 'number'].includes(typeof value) ? String(value).trim() : '';
    const data = Store.createEmptyData();
    const { getUnknown } = Migrations;
    Object.assign(data, getUnknown(raw, [...JSON_Handler.META_KEYS, ...Object.keys(data)]));
    Object.assign(data.school, getUnknown(raw.school, Object.keys(data.school)));
    for (const key of Object.keys(Store.createEmptyData().school)) data.school[key] = toText(raw.school[key]);

    for (const [name, list] of Object.entries(LISTS)) {
      if (!Array.isArray(raw[name])) {
        data[name] = fallback[name] ?? [];
        continue;
      }
      const usedIds = new Set();
      data[name] = raw[name].filter(isObject).map((source) => {
        let id = toText(source.id);
        if (!id || usedIds.has(id)) id = createId();
        usedIds.add(id);
        const item = { ...getUnknown(source, list.fields.map((field) => field.key)), id };
        for (const field of list.fields) {
          if (isMultiField(field)) {
            item[field.key] = Array.isArray(source[field.key]) ? source[field.key].map(toText) : [];
          } else {
            const value = toText(source[field.key]);
            item[field.key] = field.type === 'time' ? normalizeTime(value)
              : field.type === 'number' ? normalizeCount(value) : value;
          }
        }
        return item;
      });
    }
    for (const item of data.absenceNotes) {
      item.types = [...new Set(item.types)].filter((type) => Object.hasOwn(Absences.TYPES, type));
    }
    for (const cycle of data.cycles) {
      cycle.weeks = Cycles.normalizeWeeks(cycle.weeks);
      cycle.factor = Cycles.normalizeFactor(cycle.factor);
    }
    // Fehlt eine Zeit in der Stundentafel, bleibt der Verweis stehen, z. B. bis zum „Rückgängig“.
    for (const area of data.supervisionAreas) area.periodIds = [...new Set(area.periodIds)].filter(Boolean);
    const classIds = new Set(data.classes.map((item) => item.id));
    for (const group of data.groups) {
      group.classIds = [...new Set(group.classIds)].filter((id) => classIds.has(id));
    }

    if (Array.isArray(raw.timetables)) data.timetables = Timetables.normalizeList(raw.timetables.filter(isObject));

    if (Array.isArray(raw.entries)) {
      const usedIds = new Set();
      data.entries = raw.entries.filter(isObject).map((source) => {
        let id = toText(source.id);
        if (!id || usedIds.has(id)) id = createId();
        usedIds.add(id);
        const entry = { ...getUnknown(source, ENTRY_FIELDS.map((field) => field.key)), id };
        for (const { key } of ENTRY_FIELDS) entry[key] = toText(source[key]);
        entry.date = normalizeDate(entry.date);
        return entry;
      });
    }
    if (Array.isArray(raw.absences)) {
      const usedIds = new Set();
      data.absences = raw.absences.filter((item) => isObject(item) && Object.hasOwn(Absences.TYPES, item.type))
        .map((source) => {
          let id = toText(source.id);
          if (!id || usedIds.has(id)) id = createId();
          usedIds.add(id);
          const keys = ['name', 'from', 'to', 'periodFrom', 'periodTo', 'note'];
          const item = { ...getUnknown(source, keys), id, type: source.type };
          for (const key of keys) item[key] = toText(source[key]);
          item.from = normalizeDate(item.from);
          item.to = normalizeDate(item.to) || item.from;
          return item;
        });
    }
    if (Array.isArray(raw.events)) {
      const usedIds = new Set();
      data.events = raw.events.filter(isObject).map((source) => {
        let id = toText(source.id);
        if (!id || usedIds.has(id)) id = createId();
        usedIds.add(id);
        const event = { ...getUnknown(source, [...Calendar.KEYS, 'isFree']), id, isFree: source.isFree === true };
        for (const key of Calendar.KEYS) event[key] = toText(source[key]);
        event.from = normalizeDate(event.from);
        event.to = normalizeDate(event.to) || event.from;
        for (const key of ['timeFrom', 'timeTo']) event[key] = normalizeTime(event[key]);
        for (const key of ['periodFrom', 'periodTo']) if (!/^\d{1,2}$/.test(event[key])) event[key] = '';
        return event;
      });
    }
    data.settings = normalizeSettings(raw.settings ?? fallback.settings);
    if (Array.isArray(raw.notifications)) {
      data.notifications = raw.notifications.filter(isObject).map((item) => ({
        ...getUnknown(item, []),
        teacher: toText(item.teacher),
        timestamp: toText(item.timestamp),
        entries: (Array.isArray(item.entries) ? item.entries : []).filter(isObject).map((entry) => ({
          id: toText(entry.id), date: toText(entry.date), text: toText(entry.text)
        }))
      }));
    }
    if (Array.isArray(raw.exportLog)) {
      data.exportLog = raw.exportLog.filter(isObject).map((entry) => ({
        ...getUnknown(entry, []),
        timestamp: toText(entry.timestamp),
        action: toText(entry.action),
        target: toText(entry.target),
        status: toText(entry.status)
      }));
    }
    return data;
  }
}
