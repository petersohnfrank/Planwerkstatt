/* ===== Updates suchen und laden, Versionswechsel, veraltete App. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.outdatedDialog = byId('outdated-dialog');
    byId('outdated-link').href = `${PROJECT_URL}/releases/latest`;
    // Der Browser schließt Dialoge bei wiederholtem Esc trotzdem.
    this.outdatedDialog.addEventListener('close', () => { if (this.store.isLocked) this.outdatedDialog.showModal(); });
    byId('save-backup').addEventListener('click', () => this.saveBackup());

    this.updater = new Updater();
    this.updateDialog = byId('update-dialog');
    this.isUpdateDismissed = false;
    this.isCheckingUpdates = false;
    this.updateProblem = '';
    byId('check-updates').addEventListener('click', () => {
      // Dort steht das Ergebnis.
      location.hash = 'einstellungen/app';
      this.checkUpdates();
    });
    byId('setting-updates').addEventListener('change', (event) => this.setAutoUpdates(event.target.checked));
    for (const id of ['update-hint-open', 'show-update']) byId(id).addEventListener('click', () => this.openUpdate());
    byId('update-hint-later').addEventListener('click', () => {
      this.isUpdateDismissed = true;
      this.renderProtection();
      this.main.focus();
    });
    for (const [id, auto] of [['update-question-yes', true], ['update-question-no', false]]) {
      byId(id).addEventListener('click', () => {
        this.setAutoUpdates(auto);
        this.main.focus();
      });
    }
    byId('update-close').addEventListener('click', () => this.updateDialog.close());
    // Der Link selbst lädt die neue App, davor werden die Daten gesichert.
    byId('update-download').addEventListener('click', () => {
      if (this.updater.available?.hasFile && this.store.hasData()) this.saveAppFile();
    });
  },

  start() {
    if (this.updater.isDue()) this.checkUpdates(true);
  }
}, class {
  /** Die Daten im Browser sind neuer als diese App. Es bleibt gesperrt, damit nichts überschrieben wird. */
  showOutdated() {
    const { appVersion } = this.store.newerVersion;
    document.getElementById('outdated-text').textContent =
      `Die Daten in diesem Browser wurden mit ${appVersion ? `Version ${appVersion}` : 'einer neueren Version'} gespeichert. Diese App hat Version ${APP_VERSION} und kann sie nicht lesen.`;
    for (const dialog of document.querySelectorAll('dialog[open]')) {
      if (dialog !== this.outdatedDialog) dialog.close();
    }
    if (!this.outdatedDialog.open) this.outdatedDialog.showModal();
  }

  renderBackup() {
    document.getElementById('backup-row').hidden = this.store.isLocked || !this.store.storage.hasUpgradeBackup;
  }

  /** Bestätigt nach dem Laden den Wechsel auf eine neuere App-Version und die Umstellung der Daten. */
  notifyVersionChange() {
    const { upgrade, savedVersion } = this.store;
    this.store.upgrade = null;
    this.store.savedVersion = '';
    const isUpdated = savedVersion && Updater.isNewer(APP_VERSION, savedVersion);
    if (!upgrade && !isUpdated) return;
    // Merkt sich die neue Version, damit die Meldung nur einmal erscheint.
    this.store.persist();
    const texts = isUpdated ? [`${APP_NAME} wurde von Version ${savedVersion} auf ${APP_VERSION} aktualisiert.`] : [];
    if (upgrade?.isBackedUp === false) {
      this.notify([...texts, 'Die Daten wurden auf das neue Format umgestellt. Für eine Sicherung des vorherigen Stands fehlte im Browser der Platz. Bitte prüfen, ob alles vorhanden ist, und dann auf „Speichern“ klicken.'].join(' '), 'warning');
      return;
    }
    // Die Warnung vor einer gesperrten Ansicht im Schulportal ist wichtiger.
    if (this.store.isSphLocked) return;
    if (upgrade) texts.push('Die Daten wurden auf das neue Format umgestellt. Der vorherige Stand liegt als Sicherung unter „Einstellungen“, Bereich „Daten“.');
    this.notify(texts.join(' '), 'info', isUpdated ? {
      label: 'Neuerungen ansehen', run: () => window.open(Updater.getReleaseUrl(APP_VERSION), '_blank', 'noopener,noreferrer')
    } : null);
  }

  /* ----- Nach Updates suchen ----- */

  /** Es erscheint höchstens eine Hinweisleiste: Update, dann fehlender Passwortschutz, dann die Frage. */
  renderUpdates() {
    const { state, available } = this.updater;
    const byId = (id) => document.getElementById(id);
    const showUpdate = Boolean(available) && !this.isUpdateDismissed;
    byId('update-hint').hidden = !showUpdate;
    if (showUpdate) {
      byId('update-hint-text').textContent = `Version ${available.version} ist verfügbar. Installiert ist ${APP_VERSION}.`;
      this.protectionHint.hidden = true;
    }
    byId('update-question').hidden = state.auto !== null || showUpdate || !this.protectionHint.hidden;
    byId('setting-updates').checked = state.auto === true;
    byId('show-update').hidden = !available;
    byId('check-updates').disabled = this.isCheckingUpdates;
    if (this.isCheckingUpdates) byId('update-status').textContent = 'Es wird nach Updates gesucht …';
    else if (this.updateProblem) byId('update-status').textContent = this.updateProblem;
    else if (available) byId('update-status').textContent = `Version ${available.version} ist verfügbar.`;
    else {
      const checked = state.lastCheck && new Date(state.lastCheck).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
      byId('update-status').textContent = checked ? `Diese Version ist aktuell. Zuletzt geprüft: ${checked}.` : 'Noch nicht nach Updates gesucht.';
    }
  }

  setAutoUpdates(auto) {
    this.updater.setAuto(auto);
    this.renderProtection();
    if (this.updater.isDue()) this.checkUpdates(true);
  }

  /** isSilent: Die automatische Prüfung stört nicht, wenn etwa die Internetverbindung fehlt. */
  async checkUpdates(isSilent = false) {
    if (this.isCheckingUpdates) return;
    this.isCheckingUpdates = true;
    this.updateProblem = '';
    this.renderUpdates();
    let available = null;
    try {
      available = await this.updater.check();
      this.isUpdateDismissed = false;
    } catch (error) {
      if (!isSilent) this.updateProblem = error.message;
    }
    this.isCheckingUpdates = false;
    this.renderProtection();
    if (isSilent) return;
    if (available) this.openUpdate();
    // Der Status in den Einstellungen ist nicht zu sehen, wenn inzwischen ein anderer Bereich offen ist.
    else this.notify(document.getElementById('update-status').textContent, this.updateProblem ? 'warning' : 'info');
  }

  openUpdate() {
    const { available } = this.updater;
    if (!available || document.querySelector('dialog[open]')) return;
    const { version, notes, hasFile } = available;
    const byId = (id) => document.getElementById(id);
    byId('update-title').textContent = `Version ${version} ist verfügbar`;
    // Die Beschreibung kommt von außen und wird nur als Text gezeigt, ohne Markdown-Zeichen.
    byId('update-notes').textContent = notes.replaceAll('**', '').replace(/^#+\s*/gm, '').trim() || 'Keine Beschreibung vorhanden.';
    byId('update-steps').hidden = !hasFile;
    byId('update-no-file').hidden = hasFile;
    const link = byId('update-download');
    link.textContent = hasFile ? 'Daten sichern und Update laden' : 'Projektseite öffnen';
    link.href = hasFile ? Updater.getDownloadUrl(version) : Updater.getReleaseUrl(version);
    this.updateDialog.showModal();
  }

  saveBackup() {
    const text = this.store.storage.readUpgradeBackup();
    if (!text) return;
    this.downloadFile('vertretungsplan_sicherung.json', text, 'application/json');
    this.notify('Die Sicherung wird heruntergeladen. Sie lässt sich mit „Datei öffnen“ laden.');
  }
});
