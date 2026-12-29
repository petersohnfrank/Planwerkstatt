/* ===== SPH_API: Upload ins Schulportal (SPH-Knowledgebase Art. 702) ===== */
class SPH_API {
  static URL = 'https://start.schulportal.hessen.de/vertretungsplan.php';
  static PORTAL_URL = 'https://start.schulportal.hessen.de/';

  /** Startseite des Portals; mit Schulnummer entfällt dort die Auswahl der Schule. */
  static getPortalUrl(schoolNumber) {
    return SPH_API.PORTAL_URL + (schoolNumber ? `?i=${encodeURIComponent(schoolNumber)}` : '');
  }
  static TYPE = 'csv-Kuerzel';
  static TIMEOUT_MS = 60000;
  static UNLOCK_ATTEMPTS = 3;
  static RETRY_DELAY_MS = 2000;

  constructor(school) {
    this.school = school;
    // null: noch unbekannt, ob der Browser die Antworten des SPH lesen darf.
    this.readable = null;
  }

  /**
   * Sendet einen Schritt. Rückgabe: Antworttext oder null, wenn die Antwort nicht lesbar ist.
   * Wirft, wenn das SPH nicht erreichbar ist.
   */
  async post(fields) {
    const body = new FormData();
    const all = { c: this.school.apiKey, i: this.school.number, a: SPH_API.TYPE, upload: '1', ...fields };
    for (const [name, value] of Object.entries(all)) body.append(name, value);
    const request = (mode) => fetch(SPH_API.URL, {
      method: 'POST', body, mode, credentials: 'omit', signal: AbortSignal.timeout(SPH_API.TIMEOUT_MS)
    });

    if (this.readable !== false) {
      try {
        const text = (await (await request('cors')).text()).trim();
        this.readable = true;
        return text;
      } catch (error) {
        if (this.readable || error.name === 'TimeoutError') throw error;
        // Ohne CORS-Freigabe kommt die Anfrage an, nur die Antwort bleibt verborgen.
        // Sie wird deshalb nicht wiederholt.
        this.readable = false;
        return null;
      }
    }
    await request('no-cors');
    return null;
  }

  /** Prüft ohne Daten, ob das SPH erreichbar ist, bevor etwas gesperrt wird. */
  async isReachable() {
    try {
      await fetch(SPH_API.URL, {
        mode: 'no-cors', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(SPH_API.TIMEOUT_MS)
      });
      return true;
    } catch {
      return false;
    }
  }

  /** Führt einen Schritt aus. Rückgabe: Fehlertext oder ''. */
  async runStep(fields) {
    try {
      const answer = await this.post(fields);
      if (answer === null || answer === '1') return '';
      if (answer === '-2') return SPH_API.INVALID_KEY;
      return `Antwort des Schulportals: „${answer.slice(0, 80) || 'leer'}“.`;
    } catch {
      return 'Das Schulportal war nicht erreichbar.';
    }
  }

  static INVALID_KEY = 'Das Schulportal lehnt Schulnummer oder API-Key ab.';

  async unlock() {
    let problem = '';
    for (let attempt = 1; attempt <= SPH_API.UNLOCK_ATTEMPTS; attempt++) {
      problem = await this.runStep({ unlock: '1' });
      if (!problem || problem === SPH_API.INVALID_KEY) break;
      if (attempt < SPH_API.UNLOCK_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, SPH_API.RETRY_DELAY_MS));
      }
    }
    return problem;
  }

  /**
   * Sperren, übertragen, freigeben. Nach einem Fehler wird immer freigegeben.
   * Ergebnis: { failedStep: ''|'connect'|'lock'|'data', problem, unlockProblem, verified }
   */
  async upload(csv, { onStep, onLock }) {
    const result = (failedStep, problem, unlockProblem = '') =>
      ({ failedStep, problem, unlockProblem, verified: this.readable === true });

    onStep('Verbindung wird geprüft');
    if (!await this.isReachable()) return result('connect', 'Das Schulportal ist nicht erreichbar.');

    onStep('Schritt 1 von 3: Ansicht wird gesperrt');
    onLock();
    let problem = await this.runStep({ reset: '1' });
    // Mit abgelehntem Key wurde nichts gesperrt, eine Freigabe würde ebenso abgelehnt.
    if (problem === SPH_API.INVALID_KEY) return result('lock', problem);
    let failedStep = problem ? 'lock' : '';

    if (!problem) {
      onStep('Schritt 2 von 3: Plan wird übertragen');
      problem = await this.runStep({ d: new File([csv], 'vertretungsplan.csv', { type: 'text/csv' }) });
      if (problem) failedStep = 'data';
    }

    onStep('Schritt 3 von 3: Ansicht wird freigegeben');
    return result(failedStep, problem, await this.unlock());
  }
}
