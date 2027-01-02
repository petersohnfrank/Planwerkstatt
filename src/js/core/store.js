/* ===== Store: zentraler Zustand ===== */
class Store {
  static LOCK_KEY = 'vertretungsplan.sphGesperrt';
  static THEME_KEY = 'vertretungsplan.theme';
  static THEMES = ['system', 'light', 'dark'];
  static TABS_KEY = 'vertretungsplan.tabs';
  static STRIPES_KEY = 'vertretungsplan.stripes';
  static PRINT_KEY = 'vertretungsplan.printGroups';
  static PRINT_PAGES_KEY = 'vertretungsplan.printPages';
  static PAGE_SIZE_KEY = 'vertretungsplan.pageSize';
  static CALENDAR_KEY = 'vertretungsplan.calendarView';
  static CALENDAR_VIEWS = ['list', 'month'];

  constructor() {
    this.data = Store.createEmptyData();
    this.theme = this.#loadTheme();
    this.tabsBelow = this.#loadTabsBelow();
    this.hasStripes = this.#loadStripes();
    this.printKind = this.#loadPrintKind();
    this.printPages = this.#loadPrintPages();
    this.pageSize = this.#loadPageSize();
    this.calendarView = this.#loadCalendarView();
    this.storage = new BrowserStorage(() => JSON_Handler.serialize(this.data));
    // NewerVersionError, wenn die gespeicherten Daten neuer sind als diese App.
    this.newerVersion = null;
    // { isBackedUp } nach der Umstellung auf ein neues Datenformat, bis es gemeldet ist.
    this.upgrade = null;
    // Änderungen an Plänen für „Rückgängig“ und „Wiederholen“: [{ timetableId, changes }], nur bis zum Schließen der Seite.
    this.undoStack = [];
    this.redoStack = [];
    // App-Version, die den geladenen Stand gespeichert hat.
    this.savedVersion = '';
  }

  /** Lädt den Zwischenstand. Rückgabe false: Der Stand war nicht lesbar. Verschlüsselte Stände öffnet unlock(). */
  load() {
    try {
      const { text, isBroken } = this.storage.read();
      this.savedVersion = this.storage.savedVersion;
      this.data = text ? this.#parseSaved(text) : Store.createEmptyData();
      return !isBroken;
    } catch (error) {
      if (error instanceof NewerVersionError) {
        this.data = Store.createEmptyData();
        this.newerVersion = error;
        this.storage.isLocked = true;
        return true;
      }
      this.storage.backUpPlain();
      return false;
    }
  }

  /** Sichert den gespeicherten Stand, bevor er auf ein neues Format umgestellt wird. */
  #parseSaved(text) {
    return JSON_Handler.parse(text, {}, () => {
      this.upgrade = { isBackedUp: this.storage.backUpForUpgrade() };
    });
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
    this.data = this.#parseSaved(text);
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
    } catch (error) {
      if (error instanceof NewerVersionError) this.newerVersion = error;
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
    return this.hasMasterData() || this.data.timetables.length > 0 || this.data.entries.length > 0
      || this.data.absences.length > 0 || this.data.events.length > 0 || this.data.exportLog.length > 0;
  }

  sorted(name) {
    return [...this.data[name]].sort(LISTS[name].compare);
  }

  find(name, id) {
    return this.data[name].find((item) => item.id === id);
  }

  /** Groß- und Kleinschreibung zählt nicht, wie überall beim Vergleich von Kürzeln und Namen. */
  isKeyTaken(name, value, ownId) {
    const { key } = LISTS[name];
    return this.data[name].some((item) => item[key].toLowerCase() === value.toLowerCase() && item.id !== ownId);
  }

  updateSetting(key, value) {
    this.data.settings = normalizeSettings({ ...this.data.settings, [key]: value });
    this.persist();
  }

  /** Schuljahr mit seinen Wochen nach Einstellungen und Kalender. */
  getSchoolYear() {
    return new SchoolYear(this.data.settings, this.data.events);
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
    const undo = this.deleteItems(name, [id]);
    return () => undo().length > 0;
  }

  /**
   * Löscht mehrere Einträge einer Stammdaten-Liste.
   * Rückgabe: Funktion zum Rückgängigmachen; sie liefert die Kennungen der wiederhergestellten
   * Einträge. Ausgelassen werden solche, deren Schlüssel inzwischen neu vergeben ist.
   */
  deleteItems(name, ids) {
    const removed = ids.map((id) => {
      const key = this.find(name, id)?.[LISTS[name].key];
      const groups = name === 'classes'
        ? this.data.groups.filter((group) => group.classIds.includes(id)) : [];
      return { id, key, groups, restore: this.#remove(name, id) };
    });
    if (name === 'classes') {
      for (const group of new Set(removed.flatMap(({ groups }) => groups))) {
        group.classIds = group.classIds.filter((classId) => !ids.includes(classId));
      }
    }
    this.persist();
    // Ältere Daten können „Mus“ und „MUS“ enthalten; was schon vorher da war, steht nicht im Weg.
    const before = new Set(this.data[name].map((item) => item.id));
    return () => {
      const added = new Set(this.data[name].filter((item) => !before.has(item.id))
        .map((item) => item[LISTS[name].key].toLowerCase()));
      const free = removed.filter(({ key }) => !added.has(key.toLowerCase()));
      // Rückwärts wiederherstellen, damit jede gemerkte Stelle stimmt.
      for (const { restore } of [...free].reverse()) restore();
      for (const { id, groups } of free) {
        for (const group of groups) group.classIds = [...group.classIds, id];
      }
      if (free.length) this.persist();
      return free.map(({ id }) => id);
    };
  }

  /**
   * Leert den Kalender oder eine Stammdaten-Liste.
   * Rückgabe: Funktion zum Rückgängigmachen; sie liefert false, wenn sich die Liste seither geändert hat.
   */
  clearList(name) {
    const items = this.data[name];
    const emptied = [];
    const links = name === 'classes' ? this.data.groups.map((group) => [group, group.classIds]) : [];
    this.data[name] = emptied;
    for (const [group] of links) group.classIds = [];
    this.persist();
    return () => {
      // Neue Einträge oder eine inzwischen geöffnete Datei nicht überschreiben.
      if (this.data[name] !== emptied || emptied.length) return false;
      this.data[name] = items;
      for (const [group, classIds] of links) group.classIds = classIds;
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
    const { list: name, isList, builtIn = [], known: other } = ADOPTABLE_FIELDS[field];
    const known = new Set([...builtIn, ...this.data[name].map((item) => item[LISTS[name].key]),
      ...(other ? this.data[other.list].map((item) => item[other.key]) : [])]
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

  /** Gibt es den Text schon für andere Ausnahmen, wird nur die Zuordnung ergänzt. */
  adoptAbsenceNote(text, type) {
    const existing = this.data.absenceNotes.find((item) => item.text.toLowerCase() === text.toLowerCase());
    if (existing) existing.types = [...existing.types, type];
    else this.data.absenceNotes.push({ id: createId(), text, types: [type] });
    this.persist();
  }

  findTeacher(short) {
    return this.data.teachers.find((item) => item.short === short)
      ?? this.data.teachers.find((item) => item.short.toLowerCase() === short.toLowerCase());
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

  /* ----- Stundenpläne ----- */

  /** Legt einen Plan an, mit sourceId als Kopie dieses Plans. */
  addTimetable(values, sourceId) {
    const source = this.data.timetables.find(({ id }) => id === sourceId);
    const timetable = source ? Timetables.copy(source, values) : Timetables.create(values);
    this.data.timetables.push(timetable);
    this.persist();
    return timetable;
  }

  /** Ändert Name, Datum und Entwurf. Rückgabe: der Plan oder null, wenn es ihn nicht mehr gibt. */
  updateTimetable(id, { name, validFrom, isDraft }) {
    const timetable = this.data.timetables.find((item) => item.id === id);
    if (!timetable) return null;
    Object.assign(timetable, { name, validFrom, isDraft });
    this.persist();
    return timetable;
  }

  /** Rückgabe: Funktion zum Rückgängigmachen oder null, wenn es den Plan nicht gibt oder er der letzte ist. */
  deleteTimetable(id) {
    const { timetables } = this.data;
    return timetables.length > 1 && timetables.some((item) => item.id === id) ? this.#deleteWithUndo('timetables', [id]) : null;
  }

  /**
   * Einzige Stelle für Änderungen am Inhalt eines Plans; change erhält den Plan und darf mehrere Datensätze ändern.
   * Rückgabe: { result, undo } oder null, wenn es den Plan nicht mehr gibt.
   * undo liefert false, wenn die betroffenen Datensätze inzwischen anders sind.
   */
  changeTimetable(id, change) {
    const MAX_STEPS = 100;
    const timetable = this.data.timetables.find((item) => item.id === id);
    if (!timetable) return null;
    const snapshot = Timetables.getSnapshot(timetable);
    const result = change(timetable);
    const changes = Timetables.getChanges(snapshot, timetable);
    const entry = { timetableId: id, changes };
    if (changes.length) {
      this.undoStack = [...this.undoStack, entry].slice(-MAX_STEPS);
      this.redoStack = this.redoStack.filter(({ timetableId }) => timetableId !== id);
      this.persist();
    }
    return { result, undo: () => this.#revertEntry(entry) };
  }

  /** Nimmt einen Schritt zurück und merkt ihn zum Wiederholen. Rückgabe false: nicht mehr möglich. */
  #revertEntry(entry) {
    // Bereits über das Menüband zurückgenommen.
    if (this.redoStack.includes(entry)) return true;
    const timetable = this.data.timetables.find(({ id }) => id === entry.timetableId);
    const isDone = timetable && this.undoStack.includes(entry) && Timetables.revert(timetable, entry.changes);
    this.undoStack = this.undoStack.filter((item) => item !== entry);
    if (!isDone) return false;
    this.redoStack.push(entry);
    this.persist();
    return true;
  }

  canUndo(timetableId) {
    return this.undoStack.some((entry) => entry.timetableId === timetableId);
  }

  canRedo(timetableId) {
    return this.redoStack.some((entry) => entry.timetableId === timetableId);
  }

  /** Nimmt die letzte Änderung an diesem Plan zurück. Rückgabe: Erfolg. */
  undoTimetable(timetableId) {
    const entry = this.undoStack.findLast((item) => item.timetableId === timetableId);
    return Boolean(entry) && this.#revertEntry(entry);
  }

  redoTimetable(timetableId) {
    const entry = this.redoStack.findLast((item) => item.timetableId === timetableId);
    const timetable = this.data.timetables.find(({ id }) => id === timetableId);
    if (!entry || !timetable) return false;
    this.redoStack = this.redoStack.filter((item) => item !== entry);
    if (!Timetables.revert(timetable, Timetables.invert(entry.changes))) return false;
    this.undoStack.push(entry);
    this.persist();
    return true;
  }

  /** Wo Stammdaten im Stundenplan und bei Aufsichtsbereichen vorkommen, als Satz für Rückfragen; sonst ''. */
  describeUses(ids) {
    const areas = this.data.supervisionAreas.filter(({ id, periodIds }) =>
      !ids.includes(id) && periodIds.some((periodId) => ids.includes(periodId))).length;
    const uses = [Timetables.describeUses(this.data.timetables, ids),
      areas && `${areas} ${areas === 1 ? 'Aufsichtsbereich' : 'Aufsichtsbereiche'}`].filter(Boolean).join(', ');
    return uses ? `Noch verwendet: ${uses}. Dort fehlt dann diese Angabe, sonst bleibt alles erhalten.` : '';
  }

  deleteEntry(id) {
    return this.deleteEntries([id]);
  }

  deleteEntries(ids) {
    return this.#deleteWithUndo('entries', ids);
  }

  /** Legt die Einträge an einem anderen Tag noch einmal an. Rückgabe: die neuen Einträge. */
  copyEntries(ids, date) {
    const copies = ids.map((id) => {
      const entry = this.findEntry(id);
      return { id: createId(), ...Object.fromEntries(ENTRY_FIELDS.map(({ key }) => [key, entry[key]])), date };
    });
    this.data.entries.push(...copies);
    this.persist();
    return copies;
  }

  /** Prüft Einträge gegen Ausnahmen und Kalender; siehe Validator.check(). */
  checkEntries(entries) {
    return Validator.check(entries, this.data.absences, undefined, this.getFreeTimes());
  }

  /** Unterrichtsfreie Zeiten nach dem aktuellen Stand von Kalender und Stundentafel. */
  getFreeTimes() {
    return new FreeTimes(this.data.events, this.data.periods);
  }

  deleteEvent(id) {
    return this.#deleteWithUndo('events', [id]);
  }

  deleteAbsence(id) {
    return this.deleteAbsences([id]);
  }

  deleteAbsences(ids) {
    return this.#deleteWithUndo('absences', ids);
  }

  /** Rückgabe: Funktion zum Rückgängigmachen. */
  #deleteWithUndo(name, ids) {
    // Rückwärts wiederherstellen, damit jede gemerkte Stelle stimmt.
    const restores = ids.map((id) => this.#remove(name, id)).reverse();
    this.persist();
    return () => {
      for (const restore of restores) restore();
      this.persist();
    };
  }

  /** Ergänzt oder aktualisiert Einträge anhand des Kürzels; löscht nichts. */
  importCsv(name, text) {
    const list = LISTS[name];
    const rows = CSV_Parser.parseColumns(text, list.csv.delimiter, list.csv.columns,
      list.csv.optionalColumns);
    const timeKeys = list.fields.filter((field) => field.type === 'time').map((field) => field.key);
    // Gleiche Schreibweise geht vor, sonst zählt Groß- und Kleinschreibung nicht.
    const find = (value) => this.data[name].find((item) => item[list.key] === value)
      ?? this.data[name].find((item) => item[list.key].toLowerCase() === value.toLowerCase());
    const added = new Set();
    const updated = new Set();
    const respelled = new Set();
    let skipped = 0;
    let badTimes = 0;

    for (const row of rows) {
      if (!row[list.key]) { skipped++; continue; }
      for (const key of timeKeys) {
        const time = normalizeTime(row[key]);
        if (row[key] && !time) badTimes++;
        row[key] = time;
      }
      const existing = find(row[list.key]);
      if (existing) {
        const [before, after] = [existing[list.key], row[list.key]];
        if (before !== after) respelled.add(`${before} → ${after}`);
        // Leere Felder der CSV-Datei überschreiben keine vorhandenen Angaben.
        for (const [key, value] of Object.entries(row)) if (value) existing[key] = value;
        if (!added.has(existing)) updated.add(existing);
      } else {
        const item = { id: createId(), ...row };
        this.data[name].push(item);
        added.add(item);
      }
    }
    this.persist();
    return { added: added.size, updated: updated.size, skipped, badTimes, respelled: [...respelled] };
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
    this.undoStack = [];
    this.redoStack = [];
    if (vault) return this.storage.protect(vault);
    this.persist();
    return this.storage.whenSaved();
  }

  /** Übernimmt nur Stammdaten; Stundenpläne, Planeinträge, Ausnahmen, Termine, Export-Log und Einstellungen bleiben erhalten. */
  replaceMasterData(data) {
    this.#keepApiKey(data);
    const { timetables, entries, absences, events, notifications, exportLog, settings } = this.data;
    // Unbekannte Bereiche können Planeinträge neuerer Versionen sein, daher gelten hier die vorhandenen.
    const known = Object.keys(Store.createEmptyData());
    const masterData = Object.fromEntries(known.map((key) => [key, data[key]]));
    this.data = { ...Migrations.getUnknown(this.data, known), ...masterData, timetables, entries, absences, events, notifications, exportLog, settings };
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
      school: { name: '', number: '', apiKey: '', mailUrl: '', state: '' },
      teachers: [],
      subjects: [],
      periods: [],
      cycles: [],
      classes: [],
      groups: [],
      rooms: [],
      supervisionAreas: [],
      noteTemplates: [],
      kindTemplates: [],
      absenceNotes: [],
      timetables: [],
      entries: [],
      absences: [],
      events: [],
      notifications: [],
      exportLog: [],
      settings: normalizeSettings()
    };
  }

  /** Lage der Reiter zum Menüband; gilt wie die Darstellung nur für diesen Browser. */
  setTabsBelow(isBelow) {
    this.tabsBelow = isBelow;
    try {
      localStorage.setItem(Store.TABS_KEY, isBelow ? 'below' : 'above');
    } catch {
      // Ohne Speicherzugriff gilt die Auswahl nur bis zum Schließen der Seite.
    }
  }

  #loadTabsBelow() {
    try {
      return localStorage.getItem(Store.TABS_KEY) === 'below';
    } catch {
      return false;
    }
  }

  /** Jede zweite Tabellenzeile einfärben; gilt wie die Darstellung nur für diesen Browser. */
  setStripes(hasStripes) {
    this.hasStripes = hasStripes;
    try {
      localStorage.setItem(Store.STRIPES_KEY, hasStripes ? 'on' : 'off');
    } catch {
      // Ohne Speicherzugriff gilt die Auswahl nur bis zum Schließen der Seite.
    }
  }

  #loadStripes() {
    try {
      return localStorage.getItem(Store.STRIPES_KEY) === 'on';
    } catch {
      return false;
    }
  }

  /** Zuletzt gewählte Gruppierung des Ausdrucks; gilt nur für diesen Browser. */
  setPrintKind(kind) {
    this.printKind = Object.hasOwn(PrintGroups.KINDS, kind) ? kind : PrintGroups.DEFAULT_KIND;
    try {
      localStorage.setItem(Store.PRINT_KEY, this.printKind);
    } catch {
      // Ohne Speicherzugriff gilt die Auswahl nur bis zum Schließen der Seite.
    }
  }

  #loadPrintKind() {
    try {
      const saved = localStorage.getItem(Store.PRINT_KEY);
      return Object.hasOwn(PrintGroups.KINDS, saved) ? saved : PrintGroups.DEFAULT_KIND;
    } catch {
      return PrintGroups.DEFAULT_KIND;
    }
  }

  /** Beginnt im Ausdruck jede Gruppe auf einer neuen Seite? Gilt nur für diesen Browser. */
  setPrintPages(hasPages) {
    this.printPages = hasPages;
    try {
      localStorage.setItem(Store.PRINT_PAGES_KEY, hasPages ? 'yes' : 'no');
    } catch {
      // Ohne Speicherzugriff gilt die Auswahl nur bis zum Schließen der Seite.
    }
  }

  #loadPrintPages() {
    try {
      return localStorage.getItem(Store.PRINT_PAGES_KEY) === 'yes';
    } catch {
      return false;
    }
  }

  /** Zeilen je Seite in den Stammdaten, 0 für alle. Gilt nur für diesen Browser. */
  setPageSize(size) {
    this.pageSize = ListPage.SIZES.includes(size) ? size : ListPage.DEFAULT_SIZE;
    try {
      localStorage.setItem(Store.PAGE_SIZE_KEY, String(this.pageSize));
    } catch {
      // Ohne Speicherzugriff gilt die Auswahl nur bis zum Schließen der Seite.
    }
  }

  #loadPageSize() {
    try {
      const saved = localStorage.getItem(Store.PAGE_SIZE_KEY);
      return ListPage.SIZES.find((size) => String(size) === saved) ?? ListPage.DEFAULT_SIZE;
    } catch {
      return ListPage.DEFAULT_SIZE;
    }
  }

  /** Kalender als Liste oder Monat; gilt nur für diesen Browser. */
  setCalendarView(view) {
    this.calendarView = Store.CALENDAR_VIEWS.includes(view) ? view : 'list';
    try {
      localStorage.setItem(Store.CALENDAR_KEY, this.calendarView);
    } catch {
      // Ohne Speicherzugriff gilt die Auswahl nur bis zum Schließen der Seite.
    }
  }

  #loadCalendarView() {
    try {
      const saved = localStorage.getItem(Store.CALENDAR_KEY);
      return Store.CALENDAR_VIEWS.includes(saved) ? saved : 'list';
    } catch {
      return 'list';
    }
  }

  /** Namen der Klassen, die einer Lerngruppe zugeordnet sind. */
  getGroupClasses(groupName) {
    const group = this.data.groups.find(({ name }) => name.toLowerCase() === groupName.toLowerCase());
    return group ? this.sorted('classes').filter(({ id }) => group.classIds.includes(id)).map(({ name }) => name) : [];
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
