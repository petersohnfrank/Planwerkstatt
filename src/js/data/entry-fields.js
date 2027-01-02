/* ===== Beschreibung der Planeinträge (Reihenfolge = SPH-Spalten) ===== */
const ENTRY_FIELDS = [
  { key: 'date', column: 'Tag', label: 'Datum' },
  { key: 'teacher', column: 'Lehrer', label: 'Lehrer (abwesend)' },
  { key: 'period', column: 'Stunde', label: 'Stunde' },
  { key: 'class', column: 'Klasse', label: 'Klasse' },
  { key: 'kind', column: 'Art', label: 'Art' },
  { key: 'substitute', column: 'Vertreter', label: 'Vertreter' },
  { key: 'subject', column: 'Fach', label: 'Fach' },
  { key: 'room', column: 'Raum', label: 'Raum' },
  { key: 'note', column: 'Hinweis', label: 'Hinweis' },
  { key: 'roomOld', column: 'Raum_alt', label: 'Raum alt' },
  { key: 'subjectOld', column: 'Fach_alt', label: 'Fach alt' },
  { key: 'classOld', column: 'Klasse_alt', label: 'Klasse alt' },
  { key: 'note2', column: 'Hinweis2', label: 'Hinweis 2' },
  { key: 'group', column: 'Lerngruppe', label: 'Lerngruppe' }
];

const ENTRY_KINDS = [
  'Vertretung', 'verlegt (von)', 'Tausch', 'Betreuung', 'Sondereinsatz', 'Freisetzung',
  'Teil-Vertretung', 'Raumvertretung', 'Pausenaufsichtsvertretung', 'Lehrertausch',
  'Klausur/Arbeit', 'Aufsicht', 'Mitbetreuung', 'Entfall'
];

/** Der häufigste Fall zuerst. Ohne Hinweis bleibt ein selbst eingetippter stehen. */
const ENTRY_PRESETS = [
  { label: 'Vertretung', kind: 'Vertretung', note: '' },
  { label: 'Raumtausch', kind: 'Raumvertretung', note: 'Raumtausch' },
  { label: 'Entfall (f.a.)', kind: 'Entfall', note: 'f.a.' },
  { label: 'Selbstlernen', kind: 'Betreuung', note: 'Selbstlernen' },
  { label: 'Stunde vorgezogen', kind: 'verlegt (von)', note: 'Stunde vorgezogen von ' }
];

const toIsoDate = (date) => [
  String(date.getFullYear()).padStart(4, '0'),
  String(date.getMonth() + 1).padStart(2, '0'),
  String(date.getDate()).padStart(2, '0')
].join('-');

/** Letzter Unterrichtstag der laufenden Woche, meist Freitag; ist er vorbei, der der kommenden Woche. */
function getSchoolWeekEnd(date, schoolDays = DEFAULT_SCHOOL_DAYS) {
  const daysLeft = (schoolDays.at(-1) - date.getDay() + 7) % 7;
  return toIsoDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + daysLeft));
}

/** Liest jjjj-mm-tt oder tt.mm.jjjj; ungültige Angaben ergeben null. */
function parseDate(value) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const german = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value);
  if (!iso && !german) return null;
  const [year, month, day] = (iso ? iso.slice(1) : german.slice(1).reverse()).map(Number);
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** Vereinheitlicht gültige Daten; Ungültiges bleibt als Text sichtbar. */
function normalizeDate(value) {
  const date = parseDate(value);
  return date ? toIsoDate(date) : value;
}

/** Sortierwert: "2" vor "2/3" (Pause danach) vor "3"; "1-2" zählt ab 1. */
function periodOrder(value) {
  const match = /^(\d+)\.?\s*(\/)?/.exec(value);
  return match ? Number(match[1]) + (match[2] ? 0.5 : 0) : Infinity;
}

const PRESET_NOTES = ENTRY_PRESETS.map((preset) => preset.note.trim());

/** Bei einer Pausenaufsicht steht im Feld „Raum“ die Bezeichnung des Aufsichtsbereichs. */
const KNOWN_AREAS = { list: 'supervisionAreas', key: 'name' };

/**
 * Eintragsfelder, deren unbekannte Werte sich per Klick in die Stammdaten übernehmen lassen.
 * isList: Mehrere Werte sind möglich, durch Komma getrennt.
 * hasPicker: false = ohne Auswahlliste für mehrere Werte.
 * builtIn: fest eingebaute Werte, die nicht angeboten werden.
 * known: weitere Liste, deren Werte ebenfalls als bekannt gelten.
 */
const ADOPTABLE_FIELDS = {
  class: { list: 'classes', isList: true },
  classOld: { list: 'classes', isList: true },
  // Das SPH übernimmt nur eine Lerngruppe je Eintrag. Mehrere werden erkannt, damit davor gewarnt wird.
  group: { list: 'groups', isList: true, hasPicker: false },
  kind: { list: 'kindTemplates', builtIn: ENTRY_KINDS },
  note: { list: 'noteTemplates', builtIn: PRESET_NOTES },
  note2: { list: 'noteTemplates', builtIn: PRESET_NOTES },
  teacher: { list: 'teachers', isList: true },
  substitute: { list: 'teachers', isList: true },
  subject: { list: 'subjects' },
  subjectOld: { list: 'subjects' },
  room: { list: 'rooms', isList: true, known: KNOWN_AREAS },
  roomOld: { list: 'rooms', isList: true, known: KNOWN_AREAS }
};

/** "5a, 5b" wird zu ["5a", "5b"]. */
const splitList = (value) => value.split(',').map((part) => part.trim()).filter(Boolean);

/** Spaltenfilter: welche Werte eines Eintrags jeweils zählen. */
const ENTRY_FILTERS = {
  class: { label: 'Klasse', values: (entry) => [...splitList(entry.class), ...splitList(entry.classOld)] },
  group: { label: 'Lerngruppe', values: (entry) => splitList(entry.group) },
  teacher: { label: 'Lehrer', values: (entry) => splitList(entry.teacher) },
  substitute: { label: 'Vertreter', values: (entry) => splitList(entry.substitute) },
  room: { label: 'Raum', values: (entry) => [...splitList(entry.room), ...splitList(entry.roomOld)] }
};
