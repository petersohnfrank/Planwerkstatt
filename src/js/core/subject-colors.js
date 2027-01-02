/* ===== Farben der Fächer im Wochenplan ===== */
class SubjectColors {
  /** Farbtöne verbreiteter Fächer; verglichen werden Bezeichnung und Kürzel. */
  static #HUES = [[/^deu/i, 205], [/^mat/i, 20], [/^sac/i, 95], [/^eng/i, 330], [/^(ev|kath?)?\.? ?rel/i, 265], [/^eth/i, 285], [/^spo/i, 150],
    [/^mus/i, 45], [/^kun/i, 350], [/^(foe|för)/i, 180]];

  /** subjects in der Reihenfolge der Anzeige. */
  static getHue(subjects, id) {
    const index = subjects.findIndex((subject) => subject.id === id);
    const { name = '', short = '' } = subjects[index] ?? {};
    const known = SubjectColors.#HUES.find(([pattern]) => pattern.test(name) || pattern.test(short));
    // Der goldene Winkel gibt benachbarten Fächern deutlich verschiedene Farbtöne.
    return known?.[1] ?? Math.round((index + 1) * 137.5) % 360;
  }
}
