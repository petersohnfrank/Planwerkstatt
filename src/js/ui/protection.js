/* ===== Passwortschutz: Entsperren, Passwort einrichten, Hinweis und Einstellungen dazu. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.protectDialog = byId('protect-dialog');
    this.protectForm = byId('protect-form');
    this.protectionHint = byId('protection-hint');
    this.unlockDialog = byId('unlock-dialog');
    this.unlockSecret = byId('unlock-secret');
    this.rememberCheckbox = byId('setting-remember');
    this.isHintDismissed = false;
    this.isDeviceRemembered = false;
    this.pendingVault = null;
    this.unlockRequest = null;

    this.registerForm(this.protectDialog, this.protectForm, () => this.submitProtection());
    this.protectForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitProtection();
    });
    this.protectForm.addEventListener('input', () => {
      for (const input of [byId('protect-password'), byId('protect-repeat')]) input.setCustomValidity('');
      byId('protect-noted').setCustomValidity('');
    });
    byId('protect-show').addEventListener('change', (event) => {
      for (const id of ['protect-password', 'protect-repeat']) byId(id).type = event.target.checked ? 'text' : 'password';
    });
    byId('protect-print').addEventListener('click', () => this.printRecoveryCode());
    byId('protect-cancel').addEventListener('click', () => this.protectDialog.close());
    this.protectDialog.addEventListener('close', () => {
      this.pendingVault = null;
      this.protectForm.reset();
      byId('protect-code').textContent = '';
    });

    byId('unlock-form').addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitUnlock();
    });
    byId('unlock-show').addEventListener('change', (event) => {
      this.unlockSecret.type = event.target.checked ? 'text' : 'password';
    });
    byId('unlock-cancel').addEventListener('click', () => this.unlockDialog.close());
    byId('unlock-wipe').addEventListener('click', () => this.wipeData());
    this.unlockDialog.addEventListener('close', () => this.finishUnlock(null));

    for (const id of ['protection-hint-setup', 'setup-password']) {
      byId(id).addEventListener('click', () => this.openProtection());
    }
    byId('protection-hint-later').addEventListener('click', () => {
      this.isHintDismissed = true;
      this.renderProtection();
      this.main.focus();
    });
    this.rememberCheckbox.addEventListener('change', () => this.setRemembered(this.rememberCheckbox.checked));
    byId('lock-app').addEventListener('click', () => this.lockApp());
    byId('remove-password').addEventListener('click', () => this.removeProtection());
    window.addEventListener('beforeunload', (event) => {
      if (this.store.storage.isWriting) event.preventDefault();
    });
  },

  start() {
    if (this.store.newerVersion) this.showOutdated();
    else if (this.store.isLocked) this.unlockApp();
    else this.notifyVersionChange();
  }
}, class {
  renderProtection() {
    const { isLocked, isProtected } = this.store;
    this.main.hidden = isLocked;
    this.renderBackup();
    this.protectionHint.hidden = isLocked || isProtected || this.isHintDismissed || !this.store.hasData();
    this.renderUpdates();
    document.getElementById('protection-status').textContent = isProtected
      ? 'Eingeschaltet. Die Daten in diesem Browser und in neu gespeicherten Dateien sind verschlüsselt.'
      : 'Ausgeschaltet. Die Daten in diesem Browser und in gespeicherten Dateien sind lesbar. Der API-Key wird deshalb nicht in Dateien gespeichert.';
    document.getElementById('setup-password').textContent = isProtected ? 'Passwort ändern' : 'Passwort einrichten';
    for (const id of ['remember-row', 'remove-password']) document.getElementById(id).hidden = !isProtected;
    // Ein gemerktes Gerät würde sich sofort wieder entsperren.
    document.getElementById('lock-app').hidden = !isProtected || this.isDeviceRemembered;
    this.rememberCheckbox.checked = this.isDeviceRemembered;
  }

  /* ----- Entsperren ----- */

  async unlockApp() {
    if (await this.store.unlockWithDevice()) {
      this.isDeviceRemembered = true;
      this.finishAppUnlock();
      return;
    }
    if (this.store.newerVersion) {
      this.showOutdated();
      return;
    }
    const result = await this.askSecret({
      title: 'Planwerkstatt ist gesperrt', text: 'Die Daten in diesem Browser sind verschlüsselt.', isStart: true,
      // Erst beim Entsperren lesen: Ein anderer Tab kann inzwischen gespeichert haben.
      getEnvelope: () => BrowserStorage.readEnvelope(),
      onOpen: (vault, text) => this.store.unlock(vault, text)
    });
    if (result.remember) await this.setRemembered(true);
    this.finishAppUnlock(result.type);
  }

  finishAppUnlock(type) {
    this.render();
    this.main.focus();
    this.notifyVersionChange();
    if (type === 'recovery') {
      this.notify('Mit dem Wiederherstellungscode entsperrt. Bitte jetzt ein neues Passwort einrichten.', 'warning',
        { label: 'Passwort ändern', run: () => this.openProtection() });
    } else if (this.store.storage.hasPlainLeftovers) {
      this.notifyLeftovers();
    }
  }

  notifyLeftovers() {
    this.notify('In diesem Browser liegt zusätzlich ein unverschlüsselter Stand, etwa aus einer älteren Version der App. Wird er nicht mehr gebraucht, bitte löschen.', 'warning', {
      label: 'Unverschlüsselten Stand löschen',
      run: async () => {
        if (!await this.confirm('Unverschlüsselten Stand löschen?',
          'Der verschlüsselte Stand, mit dem gerade gearbeitet wird, bleibt erhalten.', 'Löschen')) return;
        this.store.storage.removePlainLeftovers();
        this.notify('Der unverschlüsselte Stand ist gelöscht.');
      }
    });
  }

  /**
   * Fragt nach Passwort oder Code, bis die Daten offen sind. onOpen(vault, text) darf werfen.
   * Rückgabe: { vault, type, text, remember } oder null nach Abbruch.
   */
  askSecret({ title, text, getEnvelope, isStart = false, canRemember = isStart, onOpen = () => {} }) {
    document.getElementById('unlock-title').textContent = title;
    document.getElementById('unlock-text').textContent = text;
    document.getElementById('unlock-problem').textContent = '';
    document.getElementById('unlock-form').reset();
    this.unlockSecret.type = 'password';
    document.getElementById('unlock-remember-row').hidden = !canRemember;
    document.getElementById('unlock-wipe').hidden = !isStart;
    document.getElementById('unlock-cancel').hidden = isStart;
    this.unlockDialog.showModal();
    this.unlockSecret.focus();
    return new Promise((resolve) => { this.unlockRequest = { getEnvelope, isStart, onOpen, resolve }; });
  }

  async submitUnlock() {
    const request = this.unlockRequest;
    const submit = document.getElementById('unlock-submit');
    if (!request || submit.disabled) return;
    const problem = document.getElementById('unlock-problem');
    problem.textContent = '';
    submit.disabled = true;
    try {
      if (!Vault.isSupported) throw new Error('Dieser Browser kann die Daten nicht entschlüsseln.');
      const envelope = request.getEnvelope();
      const result = await Vault.unlock(envelope, this.unlockSecret.value);
      if (!result) throw new Error('Das Passwort oder der Code ist falsch.');
      const text = await result.vault.openDocument(envelope);
      // Während des Rechnens kann der Dialog abgebrochen worden sein.
      if (this.unlockRequest !== request) return;
      request.onOpen(result.vault, text);
      this.finishUnlock({ ...result, text, remember: document.getElementById('unlock-remember').checked });
    } catch (error) {
      problem.textContent = error.message;
      this.unlockSecret.select();
      this.unlockSecret.focus();
    } finally {
      submit.disabled = false;
    }
  }

  finishUnlock(result) {
    const request = this.unlockRequest;
    if (!request) return;
    if (!result && request.isStart) {
      // Der Browser schließt Dialoge bei wiederholtem Esc trotzdem; ohne Passwort geht es nicht weiter.
      this.unlockDialog.showModal();
      return;
    }
    this.unlockRequest = null;
    this.unlockSecret.value = '';
    if (this.unlockDialog.open) this.unlockDialog.close();
    request.resolve(result);
  }

  /* ----- Passwort einrichten oder ändern ----- */

  openProtection() {
    if (!Vault.isSupported) {
      this.notify('Dieser Browser unterstützt die Verschlüsselung nicht. Bitte einen aktuellen Browser verwenden.', 'error');
      return;
    }
    const { isProtected } = this.store;
    document.getElementById('protect-title').textContent = isProtected ? 'Passwort ändern' : 'Passwort einrichten';
    document.getElementById('protect-old-files').textContent = isProtected
      ? 'Bisher gespeicherte Dateien behalten ihr altes Passwort und ihren alten Code.'
      : 'Bisher gespeicherte Dateien bleiben unverschlüsselt. Bitte löschen, wenn sie nicht mehr gebraucht werden.';
    this.protectForm.reset();
    for (const id of ['protect-password', 'protect-repeat']) document.getElementById(id).type = 'password';
    this.showProtectionStep(false);
    this.savedFormState = this.getFormState(this.protectForm);
    this.protectDialog.showModal();
    document.getElementById('protect-password').focus();
  }

  showProtectionStep(isCode) {
    document.getElementById('protect-step-password').hidden = isCode;
    document.getElementById('protect-step-code').hidden = !isCode;
    document.getElementById('protect-submit').textContent = isCode ? 'Verschlüsselung einschalten' : 'Weiter';
  }

  /** Erst Passwort, dann Code; vor dem zweiten Schritt ändert sich nichts an den Daten. */
  async submitProtection() {
    const submit = document.getElementById('protect-submit');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      if (this.pendingVault) await this.activateProtection();
      else await this.prepareProtection();
    } finally {
      submit.disabled = false;
    }
  }

  async prepareProtection() {
    const [password, repeat] = ['protect-password', 'protect-repeat'].map((id) => document.getElementById(id));
    password.setCustomValidity(password.value.trim().length < Vault.MIN_PASSWORD_LENGTH
      ? `Bitte mindestens ${Vault.MIN_PASSWORD_LENGTH} Zeichen verwenden.` : '');
    repeat.setCustomValidity(repeat.value === password.value ? '' : 'Die Passwörter stimmen nicht überein.');
    if (!this.protectForm.reportValidity()) return;
    const { vault, recoveryCode } = await Vault.create(password.value);
    if (!this.protectDialog.open) return;
    this.pendingVault = vault;
    const code = document.getElementById('protect-code');
    code.textContent = recoveryCode;
    this.showProtectionStep(true);
    code.focus();
  }

  async activateProtection() {
    const noted = document.getElementById('protect-noted');
    noted.setCustomValidity(noted.checked ? '' : 'Bitte den Code zuerst drucken oder abschreiben.');
    if (!noted.reportValidity()) return;
    const isChange = this.store.isProtected;
    const isActive = await this.store.storage.protect(this.pendingVault);
    if (isActive) {
      try {
        // Der neue Schlüssel ersetzt den gemerkten, sonst bliebe das Gerät ungewollt gesperrt.
        if (this.isDeviceRemembered) await DeviceKey.save(this.store.storage.vault);
      } catch {
        this.isDeviceRemembered = false;
      }
    }
    this.protectDialog.close();
    this.render();
    if (!isActive) {
      this.notify('Die Verschlüsselung ließ sich nicht einschalten, weil der Browser nicht speichern konnte. Es gilt weiter der bisherige Schutz.', 'error');
    } else if (this.store.storage.hasPlainLeftovers) {
      this.notifyLeftovers();
    } else {
      this.notify(isChange
        ? 'Das neue Passwort gilt ab jetzt. Der alte Wiederherstellungscode gilt nur noch für ältere Dateien.'
        : 'Die Verschlüsselung ist eingeschaltet. Ältere gespeicherte Dateien sind weiterhin unverschlüsselt.');
    }
  }

  printRecoveryCode() {
    this.printNote = [
      el('h1', {}, 'Planwerkstatt: Wiederherstellungscode'),
      el('p', {}, `Erstellt am ${new Date().toLocaleDateString('de-DE')}. Bitte sicher und getrennt vom Rechner aufbewahren.`),
      el('p', { class: 'recovery-code' }, document.getElementById('protect-code').textContent),
      el('p', {}, 'Der Code öffnet die verschlüsselten Daten, wenn das Passwort vergessen wurde. Nach einer Änderung des Passworts gilt ein neuer Code.')
    ];
    window.print();
  }

  /* ----- Einstellungen ----- */

  async setRemembered(isRemembered) {
    try {
      if (isRemembered) await DeviceKey.save(this.store.storage.vault);
      else await DeviceKey.clear();
      this.isDeviceRemembered = isRemembered;
    } catch {
      this.notify('Der Browser hat die Änderung für dieses Gerät nicht gespeichert.', 'error');
    }
    this.renderProtection();
  }

  async lockApp() {
    if (this.isUploading) return;
    if (!await this.store.storage.whenSaved()) {
      this.notify('Der letzte Stand ist noch nicht gespeichert. Bitte zuerst auf „Speichern“ klicken.', 'error');
      return;
    }
    // Neu laden entfernt Daten und Schlüssel aus dem Arbeitsspeicher.
    location.reload();
  }

  async removeProtection() {
    if (!await this.confirm('Verschlüsselung ausschalten?',
      'Die Daten liegen danach wieder lesbar in diesem Browser und in neu gespeicherten Dateien. Bereits gespeicherte verschlüsselte Dateien behalten ihr Passwort.',
      'Ausschalten')) return;
    const isDone = await this.store.storage.unprotect();
    if (isDone) this.isDeviceRemembered = false;
    this.render();
    if (isDone) this.notify('Die Verschlüsselung ist ausgeschaltet.', 'warning');
    else this.notify('Der Browser konnte nicht speichern. Die Verschlüsselung bleibt eingeschaltet.', 'error');
  }
});
