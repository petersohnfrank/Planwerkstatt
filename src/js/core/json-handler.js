/* ===== JSON_Handler ===== */
class JSON_Handler {
  /** Version des Dateiformats, unabhängig von APP_VERSION. */
  static VERSION = 1;

  static serialize(data) {
    return JSON.stringify({ app: 'vertretungsplan', version: JSON_Handler.VERSION, appVersion: APP_VERSION, ...data }, null, 2);
  }

  /**
   * Prüft und bereinigt den Inhalt einer App-Datei; wirft bei unbrauchbaren Dateien.
   * fallback liefert Listen und Einstellungen, die in älteren Dateien noch fehlen.
   */
  static parse(text, fallback = {}) {
    let raw;
    try {
      raw = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch {
      throw new Error('Die Datei enthält kein gültiges JSON.');
    }
    const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
    const missing = Object.keys(LISTS).filter((name) =>
      !LISTS[name].optional && !Array.isArray(raw?.[name]));
    if (!isObject(raw?.school) || missing.length) {
      throw new Error('Die Datei ist keine vollständige Datei dieser App.');
    }
    if (raw.version > JSON_Handler.VERSION) {
      throw new Error('Die Datei stammt aus einer neueren Version dieser App.');
    }

    const toText = (value) =>
      ['string', 'number'].includes(typeof value) ? String(value).trim() : '';
    const data = Store.createEmptyData();
    for (const key of Object.keys(data.school)) data.school[key] = toText(raw.school[key]);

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
        const item = { id };
        for (const field of list.fields) {
          if (isMultiField(field)) {
            item[field.key] = Array.isArray(source[field.key]) ? source[field.key].map(toText) : [];
          } else {
            const value = toText(source[field.key]);
            item[field.key] = field.type === 'time' ? normalizeTime(value) : value;
          }
        }
        return item;
      });
    }
    for (const item of data.absenceNotes) {
      item.types = [...new Set(item.types)].filter((type) => Object.hasOwn(Absences.TYPES, type));
    }
    const classIds = new Set(data.classes.map((item) => item.id));
    for (const group of data.groups) {
      group.classIds = [...new Set(group.classIds)].filter((id) => classIds.has(id));
    }

    if (Array.isArray(raw.entries)) {
      const usedIds = new Set();
      data.entries = raw.entries.filter(isObject).map((source) => {
        let id = toText(source.id);
        if (!id || usedIds.has(id)) id = createId();
        usedIds.add(id);
        const entry = { id };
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
          const item = { id, type: source.type };
          for (const key of ['name', 'from', 'to', 'periodFrom', 'periodTo', 'note']) item[key] = toText(source[key]);
          item.from = normalizeDate(item.from);
          item.to = normalizeDate(item.to) || item.from;
          return item;
        });
    }
    data.settings = normalizeSettings(raw.settings ?? fallback.settings);
    if (Array.isArray(raw.notifications)) {
      data.notifications = raw.notifications.filter(isObject).map((item) => ({
        teacher: toText(item.teacher),
        timestamp: toText(item.timestamp),
        entries: (Array.isArray(item.entries) ? item.entries : []).filter(isObject).map((entry) => ({
          id: toText(entry.id), date: toText(entry.date), text: toText(entry.text)
        }))
      }));
    }
    if (Array.isArray(raw.exportLog)) {
      data.exportLog = raw.exportLog.filter(isObject).map((entry) => ({
        timestamp: toText(entry.timestamp),
        action: toText(entry.action),
        target: toText(entry.target),
        status: toText(entry.status)
      }));
    }
    return data;
  }
}
