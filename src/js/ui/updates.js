/* ===== Versionswechsel: veraltete App und Sicherung vor der Umstellung. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.outdatedDialog = byId('outdated-dialog');
    byId('outdated-link').href = RELEASE_URL;
    // Der Browser schließt Dialoge bei wiederholtem Esc trotzdem.
    this.outdatedDialog.addEventListener('close', () => { if (this.store.isLocked) this.outdatedDialog.showModal(); });
    byId('save-backup').addEventListener('click', () => this.saveBackup());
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

  /** Meldet nach dem Laden eine Umstellung auf ein neues Datenformat. */
  notifyUpgrade() {
    const { upgrade } = this.store;
    if (!upgrade) return;
    this.store.upgrade = null;
    if (upgrade.isBackedUp) {
      this.notify('Die Daten wurden auf das Format dieser Version umgestellt. Der vorherige Stand liegt als Sicherung unter „Einstellungen“.');
    } else {
      this.notify('Die Daten wurden auf das Format dieser Version umgestellt. Für eine Sicherung des vorherigen Stands fehlte im Browser der Platz. Bitte prüfen, ob alles vorhanden ist, und „Als Datei speichern“.', 'warning');
    }
  }

  saveBackup() {
    const text = this.store.storage.readUpgradeBackup();
    if (!text) return;
    this.downloadFile('vertretungsplan_sicherung.json', text, 'application/json');
    this.notify('Die Sicherung wird heruntergeladen. Sie lässt sich mit „Datei öffnen“ laden.');
  }
});
