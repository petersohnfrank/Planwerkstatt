/* ===== Einstellungen der App ===== */
const ZOOM_LEVELS = [80, 90, 100, 110, 125, 150, 175];
/** Wochentage nach ISO 8601: 1 = Montag bis 7 = Sonntag. */
const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const DEFAULT_SCHOOL_DAYS = [1, 2, 3, 4, 5];

const isSchoolDay = (date, schoolDays) => schoolDays.includes(date.getDay() || 7);

/** Sortierte Wochentage mit Unterricht; ohne gültige Angabe Montag bis Freitag. */
function normalizeSchoolDays(days) {
  const valid = Array.isArray(days) ? WEEKDAYS.map((_, index) => index + 1).filter((day) => days.includes(day)) : [];
  return valid.length ? valid : [...DEFAULT_SCHOOL_DAYS];
}

/** Ergänzt fehlende und ersetzt ungültige Einstellungen durch Standardwerte. */
function normalizeSettings(settings) {
  const toDate = (value) => SchoolYear.isDate(value) ? value : '';
  return {
    // Einstellungen neuerer App-Versionen bleiben erhalten.
    ...Migrations.getUnknown(settings ?? {}, ['zoom', 'emailNotifications', 'timetable',
      'schoolYearFrom', 'schoolYearTo', 'secondHalfFrom', 'schoolDays']),
    zoom: ZOOM_LEVELS.includes(settings?.zoom) ? settings.zoom : 100,
    emailNotifications: settings?.emailNotifications !== false,
    timetable: settings?.timetable !== false,
    schoolYearFrom: toDate(settings?.schoolYearFrom),
    schoolYearTo: toDate(settings?.schoolYearTo),
    secondHalfFrom: toDate(settings?.secondHalfFrom),
    schoolDays: normalizeSchoolDays(settings?.schoolDays)
  };
}
