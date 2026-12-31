/* ===== Einstellungen der App ===== */
const ZOOM_LEVELS = [80, 90, 100, 110, 125, 150, 175];

/** Ergänzt fehlende und ersetzt ungültige Einstellungen durch Standardwerte. */
function normalizeSettings(settings) {
  const toDate = (value) => SchoolYear.isDate(value) ? value : '';
  return {
    // Einstellungen neuerer App-Versionen bleiben erhalten.
    ...Migrations.getUnknown(settings ?? {}, ['zoom', 'emailNotifications', 'schoolYearFrom', 'schoolYearTo']),
    zoom: ZOOM_LEVELS.includes(settings?.zoom) ? settings.zoom : 100,
    emailNotifications: settings?.emailNotifications !== false,
    schoolYearFrom: toDate(settings?.schoolYearFrom),
    schoolYearTo: toDate(settings?.schoolYearTo)
  };
}
