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

  async openAppFile(file) {
    const data = JSON_Handler.parse(await this.readText(file), { settings: this.store.data.settings });
    if (this.store.hasData() && !await this.confirm('Datei öffnen?',
      `„${file.name}“ ersetzt alle aktuellen Stammdaten, Planeinträge, Fehlzeiten, Einstellungen und das Export-Log.`, 'Ersetzen')) return;
    this.store.replaceAll(data);
    this.render();
    this.notify(`„${file.name}“ wurde geöffnet.`);
  }

  async importMasterFile(file) {
    const data = JSON_Handler.parse(await this.readText(file), this.store.data);
    if (this.store.hasMasterData() && !await this.confirm('Stammdaten ersetzen?',
      `Die Stammdaten aus „${file.name}“ ersetzen alle aktuellen Stammdaten einschließlich Schule und API-Key. Planeinträge bleiben erhalten.`,
      'Ersetzen')) return;
    this.store.replaceMasterData(data);
    this.render();
    this.notify(`Die Stammdaten aus „${file.name}“ wurden übernommen. Planeinträge sind unverändert.`);
  }

  downloadFile(fileName, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = el('a', { href: url, download: fileName });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  saveAppFile() {
    const now = new Date();
    const pad = (number) => String(number).padStart(2, '0');
    const fileName = `vertretungsplan_${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
      + `_${pad(now.getHours())}${pad(now.getMinutes())}.json`;
    this.store.addLog('JSON-Datei gespeichert', fileName, 'Download gestartet');

    this.downloadFile(fileName, JSON_Handler.serialize(this.store.data), 'application/json');
    if (location.hash === '#export') this.renderLog();
    this.notify(`„${fileName}“ wird heruntergeladen.`);
  }
});
