/* ===== Dateien öffnen, speichern und einlesen. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.onFile = null;
    this.fileInput = byId('file-input');
    this.fileInput.addEventListener('change', () => this.handleFile());
    byId('open-file').addEventListener('click', () =>
      this.pickFile('.json,application/json', (file) => this.openAppFile(file)));
    byId('save-file').addEventListener('click', () => this.saveAppFile());
    byId('import-master').addEventListener('click', () =>
      this.pickFile('.json,application/json', (file) => this.importMasterFile(file)));
  }
}, class {
  pickFile(accept, handler) {
    this.onFile = handler;
    this.fileInput.accept = accept;
    this.fileInput.value = '';
    this.fileInput.click();
  }

  async handleFile() {
    const [file] = this.fileInput.files;
    if (!file || !this.onFile) return;
    try {
      await this.onFile(file);
    } catch (error) {
      this.notify(`„${file.name}“ wurde nicht übernommen. ${error.message}`, 'error');
    }
  }

  /** Liest UTF-8; ältere Windows-Dateien werden als Windows-1252 gelesen. */
  async readText(file) {
    const buffer = await file.arrayBuffer();
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch {
      return new TextDecoder('windows-1252').decode(buffer);
    }
  }

  /**
   * Liest eine App-Datei und fragt bei Bedarf nach ihrem Passwort. Rückgabe: { text, vault, remember }
   * oder null nach Abbruch; vault nur, wenn die Datei einen anderen Schlüssel hat als dieser Browser.
   */
  async readAppFile(file, canRemember) {
    const text = await this.readText(file);
    const envelope = Vault.parseDocument(text);
    if (!envelope) return { text, vault: null };
    const { vault } = this.store.storage;
    if (vault?.keyId === envelope.keyId) return { text: await vault.openDocument(envelope), vault: null };
    return this.askSecret({
      title: 'Datei entsperren', text: `„${file.name}“ ist verschlüsselt.`, canRemember, getEnvelope: () => envelope
    });
  }

  async openAppFile(file) {
    const content = await this.readAppFile(file, true);
    if (!content) return;
    let oldVersion = null;
    const data = JSON_Handler.parse(content.text, { settings: this.store.data.settings },
      (appVersion) => { oldVersion = appVersion; });
    if (this.store.hasData() && !await this.confirm('Datei öffnen?',
      `„${file.name}“ ersetzt alle aktuellen Stammdaten, Vorlagen, Stundenpläne, Planeinträge, Ausnahmen, Termine, Einstellungen und das Export-Log.`, 'Ersetzen')) return;
    const isSaved = await this.store.replaceAll(data, content.vault);
    if (content.vault && isSaved) {
      // Ein für die bisherigen Daten gemerktes Gerät kennt den neuen Schlüssel nicht.
      await this.setRemembered(content.remember);
    }
    this.render();
    if (!isSaved) return;
    this.notify(`„${file.name}“ wurde geöffnet.${content.vault ? ' In diesem Browser gilt jetzt das Passwort der Datei.' : ''}`
      + (oldVersion === null ? '' : ` Ihr Inhalt${oldVersion ? ` aus Version ${oldVersion}` : ''} wurde auf das aktuelle Format umgestellt, die Datei selbst ist unverändert.`));
  }

  async importMasterFile(file) {
    const content = await this.readAppFile(file, false);
    if (!content) return;
    const data = JSON_Handler.parse(content.text, this.store.data);
    const newIds = new Set(Object.keys(LISTS).flatMap((name) => data[name].map(({ id }) => id)));
    const uses = this.store.describeUses(Object.keys(LISTS)
      .flatMap((name) => this.store.data[name].map(({ id }) => id)).filter((id) => !newIds.has(id)));
    if (this.store.hasMasterData() && !await this.confirm('Stammdaten ersetzen?',
      `Die Stammdaten aus „${file.name}“ ersetzen alle aktuellen Stammdaten einschließlich Schule, API-Key und Vorlagen. Stundenpläne und Planeinträge bleiben erhalten.${uses ? ` Einige Stammdaten fehlen in der Datei. ${uses}` : ''}`,
      'Ersetzen')) return;
    this.store.replaceMasterData(data);
    this.render();
    this.notify(`Stammdaten und Vorlagen aus „${file.name}“ wurden übernommen. Stundenpläne und Planeinträge sind unverändert.`);
  }

  downloadFile(fileName, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = el('a', { href: url, download: fileName });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  async saveAppFile() {
    if (this.store.isLocked) return;
    const now = new Date();
    const pad = (number) => String(number).padStart(2, '0');
    const fileName = `vertretungsplan_${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
      + `_${pad(now.getHours())}${pad(now.getMinutes())}.json`;
    this.store.addLog('JSON-Datei gespeichert', fileName, 'Download gestartet');

    this.downloadFile(fileName, await this.store.createFileText(), 'application/json');
    if (location.hash === '#export') this.renderLog();
    const hasKey = this.store.data.school.apiKey && !this.store.isProtected;
    this.notify(`„${fileName}“ wird heruntergeladen.${hasKey ? ' Der API-Key ist nicht enthalten, weil kein Passwort eingerichtet ist.' : ''}`);
  }
});
