/* ===== Updater: fragt GitHub nach der neuesten veröffentlichten Version ===== */
/** Lädt nie Programmcode nach. Aus der Antwort werden nur Versionsnummer und Text verwendet, keine Adressen. */
class Updater {
  static API_URL = 'https://api.github.com/repos/petersohnfrank/Planwerkstatt/releases/latest';
  static KEY = 'vertretungsplan.updates';
  static FILE = 'planwerkstatt.html';
  static INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
  static TIMEOUT_MS = 10000;
  static MAX_NOTES = 4000;

  constructor() {
    // Gilt je Browser und steht deshalb nicht in der App-Datei. auto: null = noch nicht gefragt.
    this.state = { auto: null, lastCheck: '', latest: null };
    try {
      const saved = JSON.parse(localStorage.getItem(Updater.KEY));
      if (typeof saved?.auto === 'boolean') this.state.auto = saved.auto;
      if (!Number.isNaN(Date.parse(saved?.lastCheck))) this.state.lastCheck = saved.lastCheck;
      this.state.latest = Updater.normalize(saved?.latest);
    } catch { /* unlesbar oder Speicher blockiert: Standardwerte */ }
  }

  static normalize(release) {
    const version = /^v?(\d+\.\d+\.\d+)$/.exec(release?.version)?.[1];
    if (!version) return null;
    return { version, notes: String(release.notes ?? '').slice(0, Updater.MAX_NOTES), hasFile: release.hasFile === true };
  }

  static isNewer(version, than = APP_VERSION) {
    const [a, b] = [version, than].map((text) => text.split('.').map(Number));
    const index = a.findIndex((number, i) => number !== b[i]);
    return index >= 0 && a[index] > b[index];
  }

  static getDownloadUrl(version) {
    return `${PROJECT_URL}/releases/download/v${version}/${Updater.FILE}`;
  }

  static getReleaseUrl(version) {
    return `${PROJECT_URL}/releases/tag/v${version}`;
  }

  /** Neuere Version aus der letzten Prüfung oder null. */
  get available() {
    const { latest } = this.state;
    return latest && Updater.isNewer(latest.version) ? latest : null;
  }

  setAuto(auto) {
    this.state.auto = auto;
    this.#save();
  }

  isDue(now = Date.now()) {
    const age = now - Date.parse(this.state.lastCheck);
    // Ein Datum in der Zukunft (verstellte Uhr) zählt nicht als geprüft.
    return this.state.auto === true && !(age >= 0 && age < Updater.INTERVAL_MS);
  }

  /** Rückgabe: neuere Version oder null. Wirft mit verständlichem Text, wenn die Prüfung nicht gelingt. */
  async check() {
    let response;
    let release;
    try {
      response = await fetch(Updater.API_URL, {
        credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(Updater.TIMEOUT_MS)
      });
      if (response.ok) release = await response.json();
    } catch {
      throw new Error('GitHub ist nicht erreichbar. Bitte die Internetverbindung prüfen.');
    }
    if ([403, 429].includes(response.status)) {
      throw new Error('GitHub nimmt von diesem Anschluss gerade keine weiteren Abfragen an. Bitte in einer Stunde noch einmal versuchen.');
    }
    const latest = Updater.normalize({
      version: release?.tag_name, notes: release?.body,
      hasFile: Array.isArray(release?.assets) && release.assets.some((asset) => asset?.name === Updater.FILE)
    });
    if (!latest) throw new Error('GitHub hat keine lesbare Versionsangabe geliefert.');
    this.state.latest = latest;
    this.state.lastCheck = new Date().toISOString();
    this.#save();
    return this.available;
  }

  #save() {
    try {
      localStorage.setItem(Updater.KEY, JSON.stringify(this.state));
    } catch { /* Speicher blockiert: gilt bis zum Neuladen */ }
  }
}
