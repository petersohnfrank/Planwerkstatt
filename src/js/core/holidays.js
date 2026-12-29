/* ===== Ferien und Feiertage je Bundesland abrufen (OpenHolidays API) ===== */
/** Übertragen werden nur Bundesland und Zeitraum. Die Antwort wird geprüft und nur als Text verwendet. */
class Holidays {
  static URL = 'https://openholidaysapi.org/';
  static TIMEOUT_MS = 15000;
  static DEFAULT_STATE = 'HE';
  static STATES = {
    BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg',
    HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen',
    RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen'
  };

  /** Das laufende und die beiden folgenden Schuljahre, jeweils August bis Juli: [2026, 2027, 2028] */
  static getSchoolYears(today = new Date()) {
    const first = today.getFullYear() - (today.getMonth() < 7 ? 1 : 0);
    return [first, first + 1, first + 2];
  }

  static async #load(path, kind, state, year) {
    const query = new URLSearchParams({
      countryIsoCode: 'DE', subdivisionCode: `DE-${state}`, languageIsoCode: 'DE',
      validFrom: `${year}-08-01`, validTo: `${year + 1}-07-31`
    });
    const response = await fetch(`${Holidays.URL}${path}?${query}`, {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(Holidays.TIMEOUT_MS)
    });
    if (!response.ok) throw new Error('Fehlerhafte Antwort');
    return Holidays.parse(await response.json(), kind);
  }

  static parse(answer, kind) {
    if (!Array.isArray(answer)) throw new Error('Fehlerhafte Antwort');
    return answer.flatMap((item) => {
      const [from, to] = [item?.startDate, item?.endDate].map((value) => String(value ?? ''));
      const names = Array.isArray(item?.name) ? item.name : [];
      const title = String((names.find((name) => name?.language === 'DE') ?? names[0])?.text ?? '').trim().slice(0, 100);
      const isIso = [from, to].every((value) => /^\d{4}-/.test(value) && parseDate(value));
      if (!title || !isIso || to < from) return [];
      // Manche Feiertage gelten nur in einzelnen Orten oder für halbe Tage.
      const isLocal = item.regionalScope === 'Local' || (item.temporalScope ?? 'FullDay') !== 'FullDay';
      return [{ ...CalendarImport.createEvent({ title, kind, from, to, isFree: true }), isLocal }];
    });
  }

  /** Wirft mit verständlichem Text, wenn der Abruf nicht gelingt. */
  static async fetch(state, year) {
    if (!Object.hasOwn(Holidays.STATES, state)) throw new Error('Bitte ein Bundesland wählen.');
    let lists;
    try {
      lists = await Promise.all([
        Holidays.#load('SchoolHolidays', 'Ferien', state, year), Holidays.#load('PublicHolidays', 'Feiertag', state, year)
      ]);
    } catch {
      throw new Error('Ferien und Feiertage lassen sich gerade nicht abrufen. Bitte die Internetverbindung prüfen oder später noch einmal versuchen.');
    }
    return { events: lists.flat(), hasSchoolHolidays: lists[0].length > 0 };
  }
}
