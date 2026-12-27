/* ===== Upload ins Schulportal und Freigabe der Ansicht. ===== */
UI.addPart({
  setup() {
    this.uploadSummary = document.getElementById('upload-summary');
    this.uploadButtons = [...document.querySelectorAll('[data-upload]')];
    this.unlockButton = document.getElementById('unlock-sph');
    this.isUploading = false;
    for (const button of this.uploadButtons) button.addEventListener('click', () => this.uploadToSph());
    this.unlockButton.addEventListener('click', () => this.unlockSph());
    window.addEventListener('beforeunload', (event) => {
      if (this.isUploading) event.preventDefault();
    });
  },

  start() {
    if (this.store.isSphLocked) {
      this.notify('Der letzte Upload wurde nicht sauber beendet. Die Ansicht im Schulportal kann noch gesperrt sein. Unter „Export & Log“ lässt sie sich freigeben.', 'warning');
    }
  }
}, class {
  renderUploadSummary() {
    const { included, omitted } = this.selectUploadEntries();
    this.uploadSummary.textContent = `Einträge für den Upload: ${included.length}.`
      + (omitted ? ` Ausgelassen, weil Datum oder Stunde fehlt oder ungültig ist: ${omitted}.` : '');
  }

  /** Das SPH nimmt nur vollständige Pläne an, daher gilt hier kein wählbarer Zeitraum. */
  selectUploadEntries() {
    return SPH_Export.select(this.store.sortedEntries(), toIsoDate(new Date()), '');
  }

  setUploading(isUploading) {
    this.isUploading = isUploading;
    for (const button of [...this.uploadButtons, this.unlockButton]) button.disabled = isUploading;
  }

  hasSphAccess() {
    const { number, apiKey } = this.store.data.school;
    if (number && apiKey) return true;
    this.notify('Für den Upload fehlen Schulnummer oder SPH-API-Key. Beides steht unter „Stammdaten“, Bereich „Schule“.', 'error');
    return false;
  }

  async uploadToSph() {
    if (this.isUploading || !this.hasSphAccess()) return;
    const { included, omitted } = this.selectUploadEntries();
    // Das Sperren setzt den Plan im SPH zurück; ein leerer Upload würde ihn nur löschen.
    if (!included.length) {
      this.notify('Es gibt keine Einträge ab heute. Der Plan im Schulportal bleibt unverändert.', 'warning');
      return;
    }

    this.setUploading(true);
    let result;
    try {
      result = await new SPH_API({ ...this.store.data.school }).upload(SPH_Export.toCsv(included), {
        onStep: (text) => this.notify(`Upload läuft. ${text} …`),
        onLock: () => { this.store.isSphLocked = true; }
      });
    } finally {
      this.setUploading(false);
    }
    if (!result.unlockProblem) this.store.isSphLocked = false;

    const { text, status, type } = this.describeUpload(result, included.length, omitted);
    this.store.addLog('Upload ins Schulportal', `Alle Einträge ab heute: ${included.length}`, status);
    this.renderLog();
    this.notify(text, type);
  }

  describeUpload({ failedStep, problem, unlockProblem, verified }, count, omitted) {
    const parts = [];
    let status = 'Erfolgreich';
    let type = 'info';
    if (failedStep) {
      status = `Fehlgeschlagen: ${problem}`;
      type = 'error';
      parts.push(`Der Upload ist fehlgeschlagen. ${problem}`);
      if (failedStep === 'connect' || problem === SPH_API.INVALID_KEY) {
        parts.push('Der Plan im Schulportal ist unverändert.');
      } else {
        parts.push('Der Plan im Schulportal kann jetzt leer oder unvollständig sein. Bitte den Upload wiederholen.');
      }
    } else if (verified) {
      parts.push(`Der Upload war erfolgreich. Übertragene Einträge: ${count}.`);
    } else {
      status = 'Gesendet, Ergebnis nicht prüfbar';
      type = 'warning';
      parts.push(`Der Plan wurde an das Schulportal gesendet. Einträge: ${count}.`,
        'Der Browser darf die Antwort des Schulportals nicht lesen. Bitte im Portal prüfen, ob der Plan angekommen ist.');
    }

    if (unlockProblem) {
      status += '; Ansicht nicht freigegeben';
      type = 'error';
      parts.push(`Die Ansicht konnte nicht freigegeben werden. ${unlockProblem} Bitte unter „Export & Log“ freigeben.`);
    } else if (failedStep && failedStep !== 'connect' && problem !== SPH_API.INVALID_KEY) {
      parts.push(verified ? 'Die Ansicht ist wieder freigegeben.' : 'Die Freigabe der Ansicht wurde gesendet.');
    }
    if (omitted) {
      parts.push(`Ausgelassene Einträge ohne gültiges Datum oder ohne Stunde: ${omitted}.`);
      if (type === 'info') type = 'warning';
    }
    return { text: parts.join(' '), status, type };
  }

  async unlockSph() {
    if (this.isUploading || !this.hasSphAccess()) return;
    this.setUploading(true);
    this.notify('Die Ansicht im Schulportal wird freigegeben …');
    const api = new SPH_API({ ...this.store.data.school });
    let problem;
    try {
      problem = await api.isReachable() ? await api.unlock() : 'Das Schulportal ist nicht erreichbar.';
    } finally {
      this.setUploading(false);
    }
    if (!problem) this.store.isSphLocked = false;

    let status = 'Erfolgreich';
    if (problem) status = `Fehlgeschlagen: ${problem}`;
    else if (!api.readable) status = 'Gesendet, Ergebnis nicht prüfbar';
    this.store.addLog('Freigabe im Schulportal', '–', status);
    this.renderLog();
    if (problem) this.notify(`Die Ansicht konnte nicht freigegeben werden. ${problem}`, 'error');
    else if (api.readable) this.notify('Die Ansicht im Schulportal ist freigegeben.');
    else this.notify('Die Freigabe wurde gesendet. Bitte im Portal prüfen, ob der Plan sichtbar ist.', 'warning');
  }
});
