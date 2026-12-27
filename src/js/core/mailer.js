/* ===== Mailer: Mailentwürfe für Vertretungslehrkräfte (Webmail) ===== */
class Mailer {
  // Webserver weisen sehr lange Adressen ab; dann geht der Text über die Zwischenablage.
  static MAX_URL_LENGTH = 2000;

  static formatDay(date, weekday = false) {
    return parseDate(date).toLocaleDateString('de-DE', {
      day: '2-digit', month: '2-digit', year: 'numeric', ...(weekday ? { weekday: 'long' } : {})
    });
  }

  /** Eine Zeile je Vertretung, bewusst ohne die abwesende Lehrkraft. */
  static describe(entry) {
    const withFormer = (label, value, former) => {
      if (value) return `${label} ${value}${former ? ` (statt ${former})` : ''}`;
      return former ? `${label} statt ${former}` : '';
    };
    const parts = [
      withFormer('Klasse', entry.class, entry.classOld),
      entry.group && `Lerngruppe ${entry.group}`,
      withFormer('Fach', entry.subject, entry.subjectOld),
      withFormer('Raum', entry.room, entry.roomOld),
      entry.kind
    ].filter(Boolean).join(', ');
    const notes = [entry.note, entry.note2].filter(Boolean).join('; ');
    return [
      `${entry.period ? `Stunde ${Validator.displayPeriod(entry.period)}` : 'Stunde offen'}${parts ? `: ${parts}` : ''}`,
      notes && `Hinweis: ${notes}`
    ].filter(Boolean).join('. ');
  }

  /**
   * Fasst die Vertretungen je Lehrkraft zusammen und vergleicht sie mit der letzten Mail.
   * items: { id, date, text, change: ''|'new'|'changed'|'cancelled' }
   */
  static collect(entries, notifications, isInRange) {
    const people = new Map();
    const getPerson = (short) => {
      const key = short.toLowerCase();
      if (!people.has(key)) {
        const sent = notifications.find((item) => item.teacher.toLowerCase() === key);
        people.set(key, { short, sent, items: [] });
      }
      return people.get(key);
    };

    const assigned = new Set();
    for (const entry of entries) {
      if (!parseDate(entry.date)) continue;
      for (const short of new Set(splitList(entry.substitute))) {
        if (!/[\p{L}\p{N}]/u.test(short)) continue;
        assigned.add(`${short.toLowerCase()}|${entry.id}`);
        if (!isInRange(entry.date)) continue;
        const person = getPerson(short);
        const text = Mailer.describe(entry);
        const before = person.sent?.entries.find((item) => item.id === entry.id);
        let change = '';
        if (!before) change = 'new';
        else if (before.text !== text || before.date !== entry.date) change = 'changed';
        person.items.push({ id: entry.id, date: entry.date, text, change });
      }
    }
    // Angekündigte Vertretungen, die gelöscht oder jemand anderem zugeteilt wurden.
    for (const { teacher, entries: sentEntries } of notifications) {
      for (const item of sentEntries) {
        if (assigned.has(`${teacher.toLowerCase()}|${item.id}`) || !isInRange(item.date)) continue;
        getPerson(teacher).items.push({ ...item, change: 'cancelled' });
      }
    }
    return [...people.values()];
  }

  static compose(person, teacher, schoolName) {
    const active = person.items.filter((item) => item.change !== 'cancelled');
    const cancelled = person.items.filter((item) => item.change === 'cancelled');
    const dates = person.items.map((item) => item.date).sort();
    const [first, last] = [dates[0], dates.at(-1)].map((date) => Mailer.formatDay(date));
    const subject = `Vertretungsplan ${first === last ? first : `${first} bis ${last}`}`;

    const listByDay = (items) => {
      const lines = [];
      let day = '';
      for (const item of items) {
        if (item.date !== day) {
          day = item.date;
          lines.push('', Mailer.formatDay(day, true));
        }
        // Beim ersten Anschreiben ist alles neu, eine Markierung wäre überflüssig.
        const mark = person.sent ? { new: 'NEU: ', changed: 'GEÄNDERT: ' }[item.change] ?? '' : '';
        lines.push(`- ${mark}${item.text}`);
      }
      return lines;
    };
    const name = teacher ? [teacher.firstName, teacher.lastName].filter(Boolean).join(' ') : '';
    const lines = [`Guten Tag${name ? ` ${name}` : ''},`];
    if (active.length) lines.push('', 'für Sie sind folgende Vertretungen eingetragen:', ...listByDay(active));
    if (cancelled.length) lines.push('', 'Diese Vertretungen entfallen für Sie:', ...listByDay(cancelled));
    lines.push('', 'Viele Grüße');
    if (schoolName) lines.push(schoolName);
    return { subject, body: lines.join('\n') };
  }

  /** Basisadresse aus den Stammdaten; auch eine aus dem Browser kopierte Adresse ist erlaubt. */
  static getBaseUrl(setting) {
    try {
      const url = new URL(setting);
      return url.protocol === 'https:' ? url.origin + url.pathname : null;
    } catch {
      return null;
    }
  }

  /** Rückgabe: { url, hasBody }. Zu lange Texte bleiben außen vor. */
  static createLink(baseUrl, to, { subject, body }) {
    const start = `${baseUrl}?path=/mail/action/compose&to=${encodeURIComponent(to)}&subject=${encodeURIComponent(subject)}`;
    const full = `${start}&body=${encodeURIComponent(body)}`;
    return full.length <= Mailer.MAX_URL_LENGTH ? { url: full, hasBody: true } : { url: start, hasBody: false };
  }
}
