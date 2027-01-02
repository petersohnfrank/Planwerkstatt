/* ===== UI: Grundgerüst der Oberfläche ===== */
/**
 * Die Ansichten und Dialoge stehen in eigenen Dateien und melden sich mit UI.addPart() an.
 * Ihre Methoden gehören danach zur selben UI-Instanz.
 */
class UI {
  static DEFAULT_VIEW = 'plan';
  static SCHOOL_SLUG = 'schule';
  static parts = [];

  /**
   * hooks (alle optional, this = UI-Instanz):
   *   view    Name der Ansicht (data-view und Hash)
   *   setup   einmalig vor dem ersten Rendern: Elemente merken, Ereignisse verbinden
   *   start   einmalig nach dem ersten Rendern, etwa für Meldungen beim Start
   *   render  baut die Ansicht auf; erhält den Hash-Teil nach dem Schrägstrich
   *   create  legt per Strg+N oder Alt+N einen neuen Datensatz dieser Ansicht an
   */
  static addPart(hooks, methods) {
    for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(methods.prototype))) {
      if (name === 'constructor') continue;
      if (Object.hasOwn(UI.prototype, name)) throw new Error(`UI-Methode ${name} ist doppelt vergeben.`);
      Object.defineProperty(UI.prototype, name, descriptor);
    }
    UI.parts.push(hooks);
  }

  constructor(store) {
    this.store = store;
    this.main = document.getElementById('main');
    this.views = [...document.querySelectorAll('[data-view]')];
    this.navLinks = [...document.querySelectorAll('.app-nav a')];
    this.activeView = UI.DEFAULT_VIEW;
    this.forms = [];
    this.savedFormState = '';
  }

  init() {
    this.callHooks('setup');
    this.store.storage.onError = () => this.notify(
      'Der Browser kann den Stand nicht zwischenspeichern. Bitte über „Speichern“ sichern.', 'error');
    if (!this.store.load()) {
      this.notify('Der zwischengespeicherte Stand ist nicht lesbar. Bitte die letzte gespeicherte Datei öffnen.', 'error');
    }
    this.render();

    window.addEventListener('hashchange', () => this.render());
    // Änderungen aus einem zweiten Tab übernehmen, statt sie zu überschreiben.
    window.addEventListener('storage', (event) => {
      this.syncFromOtherTab(event);
    });
    // Der Hash steuert die Ansicht, daher setzt der Skip-Link nur den Fokus.
    document.getElementById('skip-link').addEventListener('click', (event) => {
      event.preventDefault();
      this.main.focus();
    });
    document.addEventListener('keydown', (event) => this.handleShortcut(event));
    // Browser erlauben das Abfangen von "cancel" nicht jedes Mal, daher zusätzlich der Tastendruck.
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      // Gedrückt gehaltenes Esc soll die Rückfrage nicht gleich wieder schließen.
      if (event.repeat) event.preventDefault();
      else this.guardFormClose(event);
    });
    this.callHooks('start');
  }

  async syncFromOtherTab({ key, newValue }) {
    if (key === BrowserStorage.VAULT_KEY) {
      // Gesperrt wird der neueste Stand erst beim Entsperren gelesen.
      if (this.store.isLocked && newValue) return;
      if (await this.store.syncProtected()) this.render();
      // Schutz ein- oder ausgeschaltet, Passwort geändert oder alles gelöscht.
      else location.reload();
    } else if (key === BrowserStorage.DATA_KEY && !this.store.isLocked && !this.store.isProtected) {
      if (this.store.load()) this.render();
      if (this.store.newerVersion) this.showOutdated();
    }
  }

  callHooks(name) {
    for (const part of UI.parts) part[name]?.call(this);
  }

  /* ----- Ansichten ----- */

  render() {
    this.applySettings();
    this.renderProtection();
    // Der Reiter „Ausnahmen“ hieß früher „Fehlzeiten“; gespeicherte Adressen gelten weiter.
    if (location.hash === '#fehlzeiten') history.replaceState(null, '', '#ausnahmen');
    const [requested, area] = location.hash.slice(1).split('/');
    const isKnown = this.views.some((view) => view.dataset.view === requested)
      && (requested !== 'stundenplan' || this.store.data.settings.timetable);
    this.activeView = isKnown ? requested : UI.DEFAULT_VIEW;

    for (const view of this.views) {
      view.hidden = view.dataset.view !== this.activeView;
    }
    for (const link of this.navLinks) {
      this.markCurrent(link, link.hash === `#${this.activeView}`);
    }
    this.renderRibbon();
    this.findPart(this.activeView)?.render?.call(this, area);
    this.markEmptyDates();
  }

  findPart(view) {
    return UI.parts.find((part) => part.view === view);
  }

  markCurrent(link, isCurrent) {
    if (isCurrent) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  isViewActive(name) {
    return !this.views.find((view) => view.dataset.view === name).hidden;
  }

  /** Beim Schließen kann noch ein Feld im geschlossenen Dialog als aktiv gelten. */
  isFocusLost() {
    const active = document.activeElement;
    return !active || active === document.body || Boolean(active.closest('dialog:not([open])'));
  }

  handleShortcut(event) {
    if (event.shiftKey) return;
    const command = (event.ctrlKey || event.metaKey) && !event.altKey;
    const alt = event.altKey && !event.ctrlKey && !event.metaKey;
    const isSave = command && event.key.toLowerCase() === 's';
    // Viele Browser reservieren Strg+N für ein neues Fenster, daher zusätzlich Alt+N.
    const isNew = (command || alt) && event.code === 'KeyN';
    if (!isSave && !isNew) return;

    event.preventDefault();
    const openForm = this.forms.find(({ dialog }) => dialog.open);
    // Rückfragen und andere Dialoge haben Vorrang.
    const isBlocked = [...document.querySelectorAll('dialog[open]')]
      .some((dialog) => dialog !== openForm?.dialog);
    if (event.repeat || isBlocked) return;
    if (isSave) {
      // Eine offene Auswahlliste übernimmt erst beim Schließen.
      this.closeChoice();
      if (openForm) openForm.save();
      else this.saveAppFile();
    } else if (!openForm) {
      const part = this.findPart(this.activeView);
      if (part?.create) {
        part.create.call(this);
      } else {
        location.hash = UI.DEFAULT_VIEW;
        this.findPart(UI.DEFAULT_VIEW).create.call(this);
      }
    }
  }

  /* ----- Formulare in Dialogen ----- */

  /**
   * Meldet ein Formular an: Strg+S ruft save auf, Esc fragt bei geänderten Eingaben nach.
   * Beim Öffnen this.savedFormState = this.getFormState(form) setzen.
   */
  registerForm(dialog, form, save) {
    this.forms.push({ dialog, form, save });
    dialog.addEventListener('cancel', (event) => this.guardFormClose(event));
  }

  /** Vergleichbarer Stand aller Felder, auch halb eingetippter Datumsangaben. */
  getFormState(form) {
    return JSON.stringify([...form.elements].filter((field) => field.type !== 'button').map((field) =>
      [field.value, field.checked, field.validity.badInput]));
  }

  /** Schützt Eingaben vor versehentlichem Schließen, etwa mit Esc. */
  guardFormClose(event) {
    const { dialog, form } = this.forms.find((item) => item.dialog.open) ?? {};
    if (!dialog || this.confirmDialog.open) return;
    if (this.getFormState(form) === this.savedFormState) return;
    event.preventDefault();
    this.confirm('Eingaben verwerfen?', 'Die Eingaben in diesem Formular sind noch nicht gespeichert.',
      'Verwerfen', 'Weiter bearbeiten').then((isDiscarded) => { if (isDiscarded) dialog.close(); });
  }
}
