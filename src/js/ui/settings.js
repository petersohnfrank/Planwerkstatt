/* ===== Ansicht „Einstellungen“, Hell/Dunkel und Löschen aller Daten. ===== */
UI.addPart({
  view: 'einstellungen',

  setup() {
    const byId = (id) => document.getElementById(id);
    this.themeSelect = byId('theme-select');
    this.darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this.zoomSelect = byId('setting-zoom');
    this.emailCheckbox = byId('setting-email');
    this.timetableCheckbox = byId('setting-timetable');
    this.settingsLinks = [...byId('settings-nav').querySelectorAll('a')];
    this.settingsAreas = [...document.querySelectorAll('[data-settings]')];

    this.themeSelect.value = this.store.theme;
    this.applyTheme();
    this.themeSelect.addEventListener('change', () => {
      this.store.setTheme(this.themeSelect.value);
      this.applyTheme();
    });
    const tabsSelect = byId('setting-tabs');
    tabsSelect.value = this.store.tabsBelow ? 'below' : 'above';
    tabsSelect.addEventListener('change', () => {
      this.store.setTabsBelow(tabsSelect.value === 'below');
      this.placeTabs();
    });
    const stripesCheckbox = byId('setting-stripes');
    stripesCheckbox.checked = this.store.hasStripes;
    this.applyStripes();
    stripesCheckbox.addEventListener('change', () => {
      this.store.setStripes(stripesCheckbox.checked);
      this.applyStripes();
    });
    this.darkQuery.addEventListener('change', () => this.applyTheme());

    this.zoomSelect.append(...ZOOM_LEVELS.map((zoom) =>
      el('option', { value: zoom }, `${zoom} %${zoom === 100 ? ' (Standard)' : ''}`)));
    this.zoomSelect.addEventListener('change', () => {
      this.store.updateSetting('zoom', Number(this.zoomSelect.value));
      this.applySettings();
    });
    this.emailCheckbox.addEventListener('change', () => {
      this.store.updateSetting('emailNotifications', this.emailCheckbox.checked);
      this.applySettings();
    });
    this.timetableCheckbox.addEventListener('change', () => {
      this.store.updateSetting('timetable', this.timetableCheckbox.checked);
      this.applySettings();
    });
    this.schoolYearInputs = { schoolYearFrom: byId('school-year-from'), schoolYearTo: byId('school-year-to'),
      secondHalfFrom: byId('second-half-from') };
    for (const [key, input] of Object.entries(this.schoolYearInputs)) {
      input.addEventListener('change', () => this.saveSchoolYear(key, input));
    }
    this.schoolDayBoxes = WEEKDAYS.map((name, index) => {
      const input = el('input', { type: 'checkbox', value: index + 1, onchange: () => this.saveSchoolDays(input) });
      byId('school-days').append(el('label', { class: 'check' }, input, name));
      return input;
    });
    byId('app-version').textContent = `${APP_NAME}, Version ${APP_VERSION}`;
    byId('wipe-data').addEventListener('click', () => this.wipeData());
  },

  render(area) {
    this.showSettingsArea(area);
    this.renderClearLists();
  },

  start() {
    if (history.state?.isWiped) {
      history.replaceState(null, '');
      this.notify('Alle Daten der App wurden aus diesem Browser gelöscht.');
    }
  }
}, class {
  /** Ohne oder mit unbekanntem Bereich erscheint der erste. */
  showSettingsArea(area) {
    const active = this.settingsAreas.find((item) => item.dataset.settings === area) ?? this.settingsAreas[0];
    for (const item of this.settingsAreas) item.hidden = item !== active;
    for (const link of this.settingsLinks) {
      this.markCurrent(link, link.hash === `#einstellungen/${active.dataset.settings}`);
    }
  }

  applySettings() {
    const { zoom, emailNotifications, timetable } = this.store.data.settings;
    document.documentElement.style.setProperty('--zoom', zoom / 100);
    document.getElementById('open-notify').hidden = !emailNotifications;
    this.zoomSelect.value = zoom;
    this.emailCheckbox.checked = emailNotifications;
    document.getElementById('timetable-tab').hidden = !timetable;
    this.timetableCheckbox.checked = timetable;
    for (const [key, input] of Object.entries(this.schoolYearInputs)) {
      if (input.value !== this.store.data.settings[key]) input.value = this.store.data.settings[key];
    }
    for (const box of this.schoolDayBoxes) box.checked = this.store.data.settings.schoolDays.includes(Number(box.value));
    this.renderSchoolYear();
  }

  /** Der letzte Unterrichtstag lässt sich nicht abwählen. */
  saveSchoolDays(input) {
    const days = this.schoolDayBoxes.filter((box) => box.checked).map((box) => Number(box.value));
    if (!days.length) {
      input.checked = true;
      return;
    }
    const day = Number(input.value);
    const uses = input.checked ? '' : Timetables.describeDayUses(this.store.data.timetables, day);
    this.store.updateSetting('schoolDays', days);
    this.renderSchoolYear();
    if (uses) {
      this.notify(`${WEEKDAYS[day - 1]} ist kein Unterrichtstag mehr. Im Stundenplan stehen dort noch: ${uses}. Sie bleiben erhalten.`, 'warning');
    }
  }

  /** Halb eingetippte Daten überschreiben den gespeicherten Wert nicht. */
  saveSchoolYear(key, input) {
    const isComplete = input.value ? SchoolYear.isDate(input.value) : !input.validity.badInput;
    if (isComplete) this.store.updateSetting(key, input.value);
    this.renderSchoolYear(isComplete ? '' : 'Bitte das Datum vollständig eingeben.');
  }

  renderSchoolYear(problem = '') {
    document.getElementById('school-year-status').textContent = problem || this.store.getSchoolYear().describe();
  }

  applyTheme() {
    const systemTheme = this.darkQuery.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme =
      this.store.theme === 'system' ? systemTheme : this.store.theme;
  }

  applyStripes() {
    document.documentElement.toggleAttribute('data-stripes', this.store.hasStripes);
  }

  async wipeData() {
    if (this.isUploading) return;
    const lockHint = this.store.isSphLocked
      ? ' Achtung: Die Ansicht im Schulportal kann noch gesperrt sein. Bitte vorher unter „Export & Log“ freigeben.' : '';
    if (!await this.confirm('Alle Daten aus dem Browser löschen?',
      `Vertretungen, Stundenpläne, Ausnahmen, Termine, Stammdaten, Vorlagen, API-Key, Export-Log und Einstellungen werden aus diesem Browser entfernt. Was nicht über „Speichern“ gesichert ist, geht endgültig verloren.${lockHint}`,
      'Endgültig löschen')) return;
    if (!await this.store.wipe()) {
      this.notify('Der Browser hat das Löschen nicht vollständig zugelassen. Bitte die Websitedaten in den Browsereinstellungen löschen.', 'error');
      return;
    }
    // Neu laden entfernt auch die Daten im Arbeitsspeicher und in ausgeblendeten Ansichten.
    history.replaceState({ isWiped: true }, '');
    location.reload();
  }
});
