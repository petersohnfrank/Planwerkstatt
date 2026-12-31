/* ===== Perioden: Kalenderwochen, in denen ein Unterricht stattfindet, und ihr Faktor ===== */
/** weeks: Kennungen wie "2026-W32"; factor: Verhältnis zum wöchentlichen Unterricht als Text, z. B. "0.500". */
class Cycles {
  static DEFAULT_FACTOR = '1.000';

  /** Schnellauswahl mit dem vorgeschlagenen Faktor. */
  static PRESETS = [
    { key: 'all', label: 'Alle Wochen', factor: '1.000', test: () => true },
    { key: 'even', label: 'Gerade Wochen', factor: '0.500', test: ({ number }) => number % 2 === 0 },
    { key: 'odd', label: 'Ungerade Wochen', factor: '0.500', test: ({ number }) => number % 2 === 1 },
    { key: 'first', label: '1. Halbjahr', factor: '0.500', needsHalf: true, test: ({ half }) => half === 1 },
    { key: 'second', label: '2. Halbjahr', factor: '0.500', needsHalf: true, test: ({ half }) => half === 2 },
    // Der Faktor bleibt stehen.
    { key: 'none', label: 'Auswahl aufheben', factor: '', test: () => false }
  ];

  /** Liest "0,5" oder "0.5" und rundet auf drei Stellen; außerhalb von 0,001 bis 1,000 ergibt sich ''. */
  static normalizeFactor(value) {
    const text = value.trim().replace(',', '.');
    if (!/^(\d+\.?\d*|\.\d+)$/.test(text)) return '';
    const factor = Number(text).toFixed(3);
    return Number(factor) > 0 && Number(factor) <= 1 ? factor : '';
  }

  static formatFactor(factor) {
    return factor.replace('.', ',');
  }

  static normalizeWeeks(weeks) {
    return [...new Set(weeks)].filter((week) => /^\d{4}-W\d{2}$/.test(week)).sort();
  }

  /** Anzahl der Wochen mit Unterricht; ohne festgelegtes Schuljahr alle gewählten. */
  static countWeeks({ weeks }, schoolYear) {
    if (!schoolYear.weeks.length) return weeks.length;
    return schoolYear.teachingWeeks.filter(({ id }) => weeks.includes(id)).length;
  }

  static getWarning(cycle, schoolYear) {
    const count = Cycles.countWeeks(cycle, schoolYear);
    const lost = cycle.weeks.length - count;
    return [
      !cycle.factor && 'Der Faktor fehlt.',
      !cycle.weeks.length && 'Keine Kalenderwoche ausgewählt.',
      lost && `In den Ferien oder außerhalb des Schuljahres: ${lost === 1 ? '1 Woche' : `${lost} Wochen`}.`
    ].filter(Boolean).join(' ');
  }

  static describeDefault(schoolYear) {
    const count = schoolYear.teachingWeeks.length;
    return `Standard und immer vorhanden: wöchentlich, alle Unterrichtswochen${count ? ` (${count})` : ''}, Faktor ${Cycles.formatFactor(Cycles.DEFAULT_FACTOR)}. `
      + 'Hier stehen davon abweichende Perioden, zum Beispiel vierzehntägig, ein Halbjahr oder Blockunterricht.';
  }
}
