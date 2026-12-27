/* ===== Store: zentraler Zustand ===== */
class Store {
  static LOCK_KEY = 'vertretungsplan.sphGesperrt';
  static THEME_KEY = 'vertretungsplan.theme';
  static THEMES = ['system', 'light', 'dark'];

  constructor() {
    this.data = Store.createEmptyData();
    this.theme = this.#loadTheme();
    this.storage = new BrowserStorage(() => JSON_Handler.serialize(this.data));
  }

  /** Lädt den Zwischenstand. Rückgabe false: Der Stand war nicht lesbar. Verschlüsselte Stände öffnet unlock(). */
  load() {
    try {
      const { text, isBroken } = this.storage.read();
      this.data = text ? JSON_Handler.parse(text) : Store.createEmptyData();
      return !isBroken;
    } catch {
      this.storage.backUpPlain();
      return false;
    }
  }

  persist() {
    this.storage.write();
  }

  get isLocked() {
    return this.storage.isLocked;
  }

  get isProtected() {
    return Boolean(this.storage.vault);
  }

  /** Öffnet den gesperrten Zwischenstand; text ist sein entschlüsselter Inhalt. */
  unlock(vault, text) {
    this.data = JSON_Handler.parse(text);
    this.storage.vault = vault;
    this.storage.isLocked = false;
  }

  /** Entsperrt ohne Passwort, wenn das Gerät gemerkt ist. Rückgabe: Erfolg. */
  async unlockWithDevice() {
    try {
      const envelope = BrowserStorage.readEnvelope();
      const key = await DeviceKey.load(envelope.keyId);
      if (!key) return false;
      const vault = new Vault(envelope.keyId, key, envelope.access);
      this.unlock(vault, await vault.openDocument(envelope));
      return true;
    } catch {
      return false;
    }
  }

  /** Übernimmt Änderungen aus einem anderen Tab. Rückgabe false: Dort gilt ein anderer Schlüssel oder keiner. */
  async syncProtected() {
    try {
      const { vault } = this.storage;
      const envelope = BrowserStorage.readEnvelope();
      if (!vault || envelope?.keyId !== vault.keyId) return false;
      const revision = ++this.storage.revision;
      const data = JSON_Handler.parse(await vault.openDocument(envelope));
      if (this.storage.revision === revision) this.data = data;
      return true;
    } catch {
      return false;
    }
  }

  /** Inhalt einer App-Datei. Ohne Passwort bleibt der API-Key außen vor. */
  async createFileText() {
    if (this.isProtected) return this.storage.vault.sealDocument(JSON_Handler.serialize(this.data));
    return JSON_Handler.serialize({ ...this.data, school: { ...this.data.school, apiKey: '' } });
  }

  /** Merkt sich, dass die Ansicht im SPH noch gesperrt sein kann (auch nach einem Absturz). */
  get isSphLocked() {
    try {
      return localStorage.getItem(Store.LOCK_KEY) !== null;
    } catch {
      return false;
    }
  }

  set isSphLocked(locked) {
    try {
      if (locked) localStorage.setItem(Store.LOCK_KEY, new Date().toISOString());
      else localStorage.removeItem(Store.LOCK_KEY);
    } catch { /* Speicher blockiert: Die Freigabe ist weiterhin von Hand möglich. */ }
  }

  hasMasterData() {
    return Object.values(this.data.school).some(Boolean)
      || Object.keys(LISTS).some((name) => this.data[name].length > 0);
  }

  hasData() {
    return this.hasMasterData() || this.data.entries.length > 0
      || this.data.absences.length > 0 || this.data.exportLog.length > 0;
  }

  sorted(name) {
    return [...this.data[name]].sort(LISTS[name].compare);
  }

  find(name, id) {
    return this.data[name].find((item) => item.id === id);
  }

  isKeyTaken(name, value, ownId) {
    const { key } = LISTS[name];
    return this.data[name].some((item) => item[key] === value && item.id !== ownId);
  }

  updateSetting(key, value) {
    this.data.settings = normalizeSettings({ ...this.data.settings, [key]: value });
    this.persist();
  }

  updateSchool(key, value) {
    this.data.school[key] = value.trim();
    this.persist();
  }

  saveItem(name, values, id) {
    const existing = id && this.find(name, id);
    const item = existing ? Object.assign(existing, values) : { id: createId(), ...values };
    if (!existing) this.data[name].push(item);
    this.persist();
    return item;
  }

  /** Entfernt ein Element. Rückgabe: Funktion, die es an derselben Stelle wieder einfügt. */
  #remove(name, id) {
    const index = this.data[name].findIndex((item) => item.id === id);
    if (index < 0) return () => {};
    const [item] = this.data[name].splice(index, 1);
    return () => this.data[name].splice(index, 0, item);
  }

  /** Rückgabe: Funktion zum Rückgängigmachen; sie liefert false, wenn der Schlüssel neu vergeben ist. */
  deleteItem(name, id) {
    const key = this.find(name, id)?.[LISTS[name].key];
    const restore = this.#remove(name, id);
    const groups = name === 'classes'
      ? this.data.groups.filter((group) => group.classIds.includes(id)) : [];
    for (const group of groups) {
      group.classIds = group.classIds.filter((classId) => classId !== id);
    }
    this.persist();
    return () => {
      if (this.isKeyTaken(name, key, id)) return false;
      restore();
      for (const group of groups) group.classIds = [...group.classIds, id];
      this.persist();
      return true;
    };
  }

  /** Planeinträge nach Datum, Stunde und Klasse; ohne gültiges Datum am Ende. */
  sortedEntries() {
    const dateOrder = (entry) => (parseDate(entry.date) ? entry.date : '9999-99-99');
    const comparePeriod = (a, b) => {
      const [first, second] = [periodOrder(a.period), periodOrder(b.period)];
      return first === second ? 0 : first - second;
    };
    return [...this.data.entries].sort((a, b) => compareText(dateOrder(a), dateOrder(b))
      || comparePeriod(a, b) || compareText(a.period, b.period) || compareText(a.class, b.class));
  }

  findEntry(id) {
    return this.data.entries.find((entry) => entry.id === id);
  }

  saveEntry(values, id) {
    const existing = id && this.findEntry(id);
    const entry = existing ? Object.assign(existing, values) : { id: createId(), ...values };
    if (!existing) this.data.entries.push(entry);
    this.persist();
    return entry;
  }

  /** Werte eines Eintragsfelds, die in den Stammdaten fehlen (Groß-/Kleinschreibung zählt nicht). */
  getUnknownValues(field, text) {
    const { list: name, isList, builtIn = [] } = ADOPTABLE_FIELDS[field];
    const known = new Set([...builtIn, ...this.data[name].map((item) => item[LISTS[name].key])]
      .map((value) => value.toLowerCase()));
    return (isList ? splitList(text) : [text.trim()]).filter((value) => {
      // Platzhalter wie "---" sind keine Stammdaten.
      if (!/[\p{L}\p{N}]/u.test(value) || known.has(value.toLowerCase())) return false;
      known.add(value.toLowerCase());
      return true;
    });
  }

  /** Übernimmt einen Wert aus dem Eintragsformular in die Stammdaten. */
  adoptValue(field, value, details = {}) {
    const { list: name } = ADOPTABLE_FIELDS[field];
    const item = Object.fromEntries(LISTS[name].fields.map((field) =>
      [field.key, isMultiField(field) ? [] : '']));
    this.saveItem(name, { ...item, ...details, [LISTS[name].key]: value });
  }

  /** Bemerkungsvorlagen für Lehrkraft, Klasse oder Raum; ohne Zuordnung gelten sie für alle. */
  getAbsenceNotes(type) {
    return this.sorted('absenceNotes').filter(({ types }) => !types.length || types.includes(type))
      .map((item) => item.text);
  }

  /** Gibt es den Text schon für andere Fehlzeiten, wird nur die Zuordnung ergänzt. */
  adoptAbsenceNote(text, type) {
    const existing = this.data.absenceNotes.find((item) => item.text.toLowerCase() === text.toLowerCase());
    if (existing) existing.types = [...existing.types, type];
    else this.data.absenceNotes.push({ id: createId(), text, types: [type] });
    this.persist();
  }

  findTeacher(short) {
    return this.data.teachers.find((item) => item.short.toLowerCase() === short.toLowerCase());
  }

  /** Merkt sich den Inhalt der letzten Mail, um spätere Änderungen zu erkennen. */
  saveNotification(short, items) {
    const today = toIsoDate(new Date());
    const isSame = (item) => item.teacher.toLowerCase() === short.toLowerCase();
    const handled = new Set(items.map((item) => item.id));
    const others = this.data.notifications.find(isSame)?.entries
      .filter((entry) => !handled.has(entry.id) && entry.date >= today) ?? [];
    const sent = items.filter((item) => item.change !== 'cancelled')
      .map(({ id, date, text }) => ({ id, date, text }));
    this.data.notifications = this.data.notifications.filter((item) => !isSame(item));
    this.data.notifications.push({
      teacher: short, timestamp: new Date().toISOString(), entries: [...others, ...sent]
    });
    this.persist();
  }

  deleteEntry(id) {
    return this.#deleteWithUndo('entries', id);
  }

  deleteAbsence(id) {
    return this.#deleteWithUndo('absences', id);
  }

  /** Rückgabe: Funktion zum Rückgängigmachen. */
  #deleteWithUndo(name, id) {
    const restore = this.#remove(name, id);
    this.persist();
    return () => {
      restore();
      this.persist();
    };
  }

  /** Ergänzt oder aktualisiert Einträge anhand des Kürzels; löscht nichts. */
  importCsv(name, text) {
    const list = LISTS[name];
    const rows = CSV_Parser.parseColumns(text, list.csv.delimiter, list.csv.columns,
      list.csv.optionalColumns);
    const timeKeys = list.fields.filter((field) => field.type === 'time').map((field) => field.key);
    const byKey = new Map(this.data[name].map((item) => [item[list.key], item]));
    const added = new Set();
    const updated = new Set();
    let skipped = 0;
    let badTimes = 0;

    for (const row of rows) {
      if (!row[list.key]) { skipped++; continue; }
      for (const key of timeKeys) {
        const time = normalizeTime(row[key]);
        if (row[key] && !time) badTimes++;
        row[key] = time;
      }
      const existing = byKey.get(row[list.key]);
      if (existing) {
        // Leere Felder der CSV-Datei überschreiben keine vorhandenen Angaben.
        for (const [key, value] of Object.entries(row)) if (value) existing[key] = value;
        if (!added.has(existing)) updated.add(existing);
      } else {
        const item = { id: createId(), ...row };
        this.data[name].push(item);
        byKey.set(item[list.key], item);
        added.add(item);
      }
    }
    this.persist();
    return { added: added.size, updated: updated.size, skipped, badTimes };
  }

  /** Vergleicht eine Lerngruppen-CSV mit dem Bestand, ohne etwas zu ändern. */
  planGroupImport(text) {
    const { delimiter, columns, optionalColumns } = LISTS.groups.csv;
    const items = new Map();
    const unknownClasses = new Map();
    const unknownTeachers = new Map();
    const knownClasses = new Set(this.data.classes.map((item) => item.name.toLowerCase()));
    let skipped = 0;
    for (const row of CSV_Parser.parseColumns(text, delimiter, columns, optionalColumns)) {
      if (!row.name) { skipped++; continue; }
      const key = row.name.toLowerCase();
      // Steht eine Lerngruppe mehrfach in der Datei, zählen alle ihre Klassen und Lehrkräfte.
      const item = items.get(key) ?? { name: row.name, title: row.title, classNames: [], teachers: [] };
      item.title ||= row.title;
      item.classNames.push(...splitList(row.classes));
      // Die Datei trennt mehrere Kürzel mit Leerzeichen: "MUS BEIS".
      for (const short of row.teachers.split(/[\s,;]+/).filter(Boolean)) {
        if (!item.teachers.includes(short)) item.teachers.push(short);
        if (!this.findTeacher(short)) unknownTeachers.set(short.toLowerCase(), short);
      }
      items.set(key, item);
      for (const name of splitList(row.classes)) {
        const classKey = name.toLowerCase();
        if (!knownClasses.has(classKey) && !unknownClasses.has(classKey)) unknownClasses.set(classKey, name);
      }
    }
    // Sonst würde ein voller Import mit einer falschen Datei alles löschen.
    if (!items.size) throw new Error('Die CSV-Datei enthält keine Lerngruppe mit LUSD-Name.');
    const existing = new Set(this.data.groups.map((group) => group.name.toLowerCase()));
    const updated = [...items.keys()].filter((key) => existing.has(key)).length;
    return {
      items: [...items.values()], added: items.size - updated, updated, skipped,
      removed: this.sorted('groups').filter((group) => !items.has(group.name.toLowerCase()))
        .map((group) => group.name),
      unknownClasses: [...unknownClasses.values()],
      unknownTeachers: [...unknownTeachers.values()]
    };
  }

  /**
   * Voller Import: Der Bestand entspricht danach genau der Datei. Teilimport: löscht nichts.
   * Rückgabe: Funktion zum Rückgängigmachen; sie liefert false nach späteren Änderungen.
   */
  importGroups(plan, { isFull, addClasses }) {
    const getState = () => JSON.stringify([this.data.groups, this.data.classes]);
    const before = getState();
    if (addClasses) {
      this.data.classes.push(...plan.unknownClasses.map((name) => ({ id: createId(), name })));
    }
    const classIds = new Map(this.data.classes.map((item) => [item.name.toLowerCase(), item.id]));
    const existing = new Map(this.data.groups.map((group) => [group.name.toLowerCase(), group]));
    const imported = plan.items.map(({ name, title, classNames, teachers }) => {
      const group = existing.get(name.toLowerCase())
        ?? { id: createId(), title: '', teachers: '', classIds: [] };
      const ids = [...new Set(classNames.map((item) => classIds.get(item.toLowerCase())).filter(Boolean))];
      group.name = name;
      // Beim Teilimport überschreiben leere Angaben nichts.
      if (isFull || title) group.title = title;
      if (isFull || teachers.length) group.teachers = teachers.join(', ');
      if (isFull || ids.length) group.classIds = ids;
      return group;
    });
    this.data.groups = isFull ? imported
      : [...this.data.groups, ...imported.filter((group) => !this.data.groups.includes(group))];
    this.persist();
    const after = getState();
    return () => {
      if (getState() !== after) return false;
      [this.data.groups, this.data.classes] = JSON.parse(before);
      this.persist();
      return true;
    };
  }

  /** Unverschlüsselte Dateien enthalten keinen API-Key; für dieselbe Schule bleibt der vorhandene. */
  #keepApiKey({ school }) {
    const current = this.data.school;
    if (!school.apiKey && school.number === current.number) school.apiKey = current.apiKey;
  }

  /** vault: Schlüssel einer verschlüsselten Datei, der ab jetzt gilt. Rückgabe: Ist der Stand gespeichert? */
  async replaceAll(data, vault = null) {
    this.#keepApiKey(data);
    this.data = data;
    if (vault) return this.storage.protect(vault);
    this.persist();
    return this.storage.whenSaved();
  }

  /** Übernimmt nur Stammdaten; Planeinträge, Fehlzeiten, Export-Log und Einstellungen bleiben erhalten. */
  replaceMasterData(data) {
    this.#keepApiKey(data);
    const { entries, absences, notifications, exportLog, settings } = this.data;
    this.data = { ...data, entries, absences, notifications, exportLog, settings };
    this.persist();
  }

  clearLog() {
    this.data.exportLog = [];
    this.persist();
  }

  /** Entfernt alles, was die App im Browser abgelegt hat. Rückgabe: Erfolg. */
  wipe() {
    return this.storage.wipe();
  }

  addLog(action, target, status) {
    this.data.exportLog.push({ timestamp: new Date().toISOString(), action, target, status });
    this.persist();
  }

  static createEmptyData() {
    return {
      school: { name: '', number: '', apiKey: '', mailUrl: '' },
      teachers: [],
      subjects: [],
      periods: [],
      classes: [],
      groups: [],
      rooms: [],
      noteTemplates: [],
      kindTemplates: [],
      absenceNotes: [],
      entries: [],
      absences: [],
      notifications: [],
      exportLog: [],
      settings: normalizeSettings()
    };
  }

  setTheme(theme) {
    this.theme = Store.THEMES.includes(theme) ? theme : 'system';
    try {
      localStorage.setItem(Store.THEME_KEY, this.theme);
    } catch {
      // Speicher blockiert: Die Wahl gilt nur bis zum Neuladen.
    }
  }

  #loadTheme() {
    try {
      const saved = localStorage.getItem(Store.THEME_KEY);
      return Store.THEMES.includes(saved) ? saved : 'system';
    } catch {
      return 'system';
    }
  }
}
