/* ===== Beschreibung der Stammdaten-Listen ===== */
const compareText = (a, b) => a.localeCompare(b, 'de', { numeric: true });

const LISTS = {
  teachers: {
    slug: 'lehrkraefte', title: 'Lehrkräfte', singular: 'Lehrkraft', key: 'short',
    fields: [
      { key: 'short', label: 'Kürzel', required: true },
      { key: 'lastName', label: 'Nachname' },
      { key: 'firstName', label: 'Vorname' },
      { key: 'email', label: 'E-Mail', type: 'email' }
    ],
    compare: (a, b) => compareText(a.lastName, b.lastName)
      || compareText(a.firstName, b.firstName) || compareText(a.short, b.short),
    csv: {
      button: 'CSV importieren (Schulportal)', delimiter: ';',
      columns: { short: 'Lehrer_Kuerzel', lastName: 'Nachname', firstName: 'Vorname' },
      optionalColumns: { email: ['E-Mail', 'Email', 'E-Mail-Adresse', 'Mail', 'Dienstmail'] }
    }
  },
  subjects: {
    slug: 'faecher', title: 'Fächer', singular: 'Fach', key: 'short',
    fields: [
      { key: 'short', label: 'Kürzel', required: true },
      { key: 'name', label: 'Fachbezeichnung' }
    ],
    compare: (a, b) => compareText(a.name || a.short, b.name || b.short)
  },
  periods: {
    slug: 'stundentafel', title: 'Stundentafel', singular: 'Stunde', key: 'short',
    fields: [
      { key: 'short', label: 'Kurzbezeichnung', required: true },
      { key: 'name', label: 'Bezeichnung' },
      { key: 'start', label: 'Beginn', type: 'time' },
      { key: 'end', label: 'Ende', type: 'time' }
    ],
    compare: (a, b) => compareText(a.start || '99', b.start || '99')
      || compareText(a.short, b.short),
    warning: (item) => item.start && item.end && item.end <= item.start
      ? 'Ende liegt nicht nach dem Beginn' : '',
    csv: {
      button: 'CSV importieren (tableExport)', delimiter: ',',
      columns: { short: 'Kurzform', name: 'Stunde', start: 'Von', end: 'Bis' }
    }
  },
  // „periods“ ist die Stundentafel, deshalb heißen die Perioden hier „cycles“.
  cycles: {
    slug: 'perioden', title: 'Perioden', singular: 'Periode', key: 'short',
    optional: true,
    info: (store) => Cycles.describeDefault(store.getSchoolYear()),
    fields: [
      { key: 'short', label: 'Kürzel', required: true },
      { key: 'name', label: 'Bezeichnung' },
      { key: 'weeks', label: 'Kalenderwochen', type: 'weeks' },
      {
        key: 'factor', label: 'Faktor', type: 'factor', required: true,
        hint: 'Verhältnis zum wöchentlichen Unterricht, z. B. 0,500 für vierzehntägig oder 0,250 für jede vierte Woche. Die Schnellauswahl schlägt ihn vor.'
      }
    ],
    compare: (a, b) => compareText(a.short, b.short),
    warning: (item, store) => Cycles.getWarning(item, store.getSchoolYear())
  },
  classes: {
    slug: 'klassen', title: 'Klassen', singular: 'Klasse', key: 'name',
    fields: [{ key: 'name', label: 'Bezeichnung', required: true }],
    compare: (a, b) => compareText(a.name, b.name)
  },
  groups: {
    slug: 'lerngruppen', title: 'Lerngruppen', singular: 'Lerngruppe', key: 'name',
    fields: [
      {
        key: 'name', label: 'Bezeichnung', required: true,
        hint: 'Bei klassenübergreifenden Kursen die LUSD-Bezeichnung samt Zweig, z. B. 01DEU12-ÜG.'
      },
      { key: 'subject', label: 'Fach', suggest: 'subjects', hint: 'Kürzel aus der Fächerliste, z. B. Deu.' },
      { key: 'title', label: 'Beschreibung' },
      {
        key: 'teachers', label: 'Lehrkräfte (Kürzel)',
        hint: 'Mehrere Kürzel durch Komma trennen, z. B. MUS, BEIS.'
      },
      { key: 'classIds', label: 'Zugeordnete Klassen', type: 'classes' }
    ],
    compare: (a, b) => compareText(a.name, b.name),
    // Die Spalten stehen in GroupImport.LAYOUTS.
    csv: { button: 'Importieren (Excel, CSV)', accept: '.xlsx,.xls,.csv,text/csv' }
  },
  rooms: {
    slug: 'raeume', title: 'Räume', singular: 'Raum', key: 'name',
    // Dateien aus früheren Ständen der App enthalten noch keine Räume.
    optional: true,
    fields: [{
      key: 'name', label: 'Bezeichnung', required: true,
      hint: 'Bitte ohne Komma. Im Plan trennt es mehrere Räume.'
    }],
    compare: (a, b) => compareText(a.name, b.name)
  },
  supervisionAreas: {
    slug: 'aufsichtsbereiche', title: 'Aufsichtsbereiche', singular: 'Aufsichtsbereich', key: 'short',
    optional: true,
    info: () => 'Orte für Aufsichten, zum Beispiel Schulhof oder Bushaltestelle. Sie gehören zum Stundenplan.',
    fields: [
      { key: 'short', label: 'Kürzel', required: true, hint: 'Bitte ohne Komma.' },
      { key: 'name', label: 'Bezeichnung', hint: 'Bitte ohne Komma. Sie steht bei Vertretungen im Feld „Raum“.' },
      { key: 'staff', label: 'Benötigte Lehrkräfte', type: 'number', hint: 'Ohne Angabe reicht eine.' },
      { key: 'periodIds', label: 'Besetzte Zeiten', type: 'periods' }
    ],
    compare: (a, b) => compareText(a.name || a.short, b.name || b.short)
  },
  noteTemplates: {
    view: 'vorlagen', slug: 'hinweisvorlagen', title: 'Hinweisvorlagen', singular: 'Vorlage', key: 'text',
    optional: true,
    fields: [{
      key: 'text', label: 'Hinweistext', required: true,
      hint: 'Erscheint im Eintragsformular als Vorschlag bei „Hinweis“ und „Hinweis 2“.'
    }],
    compare: (a, b) => compareText(a.text, b.text)
  },
  kindTemplates: {
    view: 'vorlagen', slug: 'arten', title: 'Arten', singular: 'Art', key: 'text',
    optional: true,
    info: () => `Schon eingebaut und immer vorgeschlagen: ${ENTRY_KINDS.join(', ')}. Hier stehen zusätzliche eigene Arten.`,
    fields: [{
      key: 'text', label: 'Bezeichnung', required: true,
      hint: 'Erscheint im Eintragsformular als Vorschlag bei „Art“.'
    }],
    compare: (a, b) => compareText(a.text, b.text)
  },
  absenceNotes: {
    view: 'vorlagen', slug: 'bemerkungsvorlagen', title: 'Bemerkungsvorlagen', singular: 'Bemerkungsvorlage', key: 'text',
    optional: true,
    info: () => 'Vorschläge für das Feld „Bemerkung“ bei den Ausnahmen, getrennt nach Lehrkraft, Klasse und Raum. Bitte keine Krankheitsangaben hinterlegen.',
    fields: [
      { key: 'text', label: 'Bemerkung', required: true },
      { key: 'types', label: 'Gilt für (ohne Auswahl für alle)', type: 'absenceTypes' }
    ],
    compare: (a, b) => compareText(a.text, b.text)
  }
};

/** Reiter mit Listen. Ohne Angabe bei der Liste gehört sie zu den Stammdaten. */
const LIST_VIEWS = { stammdaten: 'Stammdaten', vorlagen: 'Vorlagen' };
const getListView = (name) => LISTS[name].view ?? 'stammdaten';

/** Feldtypen, deren Wert eine Liste ist. */
const isMultiField = (field) => ['classes', 'periods', 'absenceTypes', 'weeks'].includes(field.type);

/**
 * Feldtypen, die Einträge einer anderen Liste zum Ankreuzen anbieten. Gespeichert werden deren Kennungen.
 * missing: Text für Kennungen, deren Eintrag gelöscht ist. Sie bleiben bis zum Abwählen erhalten.
 */
const LINKED_LISTS = {
  classes: { list: 'classes', empty: 'Noch keine Klassen vorhanden. Sie lassen sich später zuordnen.' },
  periods: { list: 'periods', missing: 'fehlende Zeit', empty: 'Noch keine Zeiten in der Stundentafel vorhanden. Sie lassen sich später zuordnen.' }
};

/** Anzahl als Text, z. B. "2"; Ungültiges ergibt "". */
function normalizeCount(value) {
  const number = value.trim() ? Number(value) : 0;
  return Number.isInteger(number) && number > 0 ? String(number) : '';
}

/** Wandelt "7:40" oder "07:40:00" in "07:40" um; Ungültiges ergibt "". */
function normalizeTime(value) {
  const match = /^(\d{1,2}):(\d{2})(:\d{2})?$/.exec(value.trim());
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return '';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}
