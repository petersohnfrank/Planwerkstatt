/* ===== Stundenplan: Sperrzeiten im Wochenraster eintragen. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.lockDialog = byId('lock-dialog');
    this.lockForm = byId('lock-form');
    this.lockTarget = byId('lock-target');
    this.lockGrid = byId('lock-grid');
    // Arbeitskopie aller Sperrzeiten des Plans; so lässt sich zwischen Lehrkräften, Klassen und Räumen wechseln.
    // original ist der Stand beim Öffnen.
    this.lockDraft = { timetableId: null, locks: [], original: [] };
    byId('open-locks').addEventListener('click', () => this.openLocks());
    byId('lock-cancel').addEventListener('click', () => this.lockDialog.close());
    byId('lock-clear').addEventListener('click', () => {
      const own = Locks.filter(this.lockDraft.locks, this.getLockTarget());
      this.setLocks(own, false);
    });
    this.lockTarget.addEventListener('change', () => {
      this.lockAnchor = null;
      this.updateLocks();
    });
    // Zuletzt angeklicktes Feld, von dem aus Umschalt + Klick einen Bereich bildet.
    this.lockAnchor = null;
    this.lockGrid.addEventListener('click', ({ target, shiftKey }) => {
      const button = target.closest('button');
      if (button) this.clickLock(button.dataset, shiftKey);
    });
    // Sonst markiert der Browser beim Klick mit Umschalt auch Text.
    this.lockGrid.addEventListener('mousedown', (event) => { if (event.shiftKey) event.preventDefault(); });
    this.registerForm(this.lockDialog, this.lockForm, () => this.submitLocks());
    this.lockForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitLocks();
    });
  }
}, class {
  openLocks() {
    const timetable = this.getTimetable();
    if (!timetable) return;
    const groups = this.createResourceGroups();
    if (!groups.length || !this.store.data.periods.length) {
      this.notify(`Für Sperrzeiten fehlen in den Stammdaten noch ${groups.length ? 'Zeiten in der Stundentafel' : 'Lehrkräfte, Klassen oder Räume'}.`, 'warning');
      return;
    }
    const original = structuredClone(timetable.locks);
    this.lockDraft = { timetableId: timetable.id, locks: original, original };
    this.lockTarget.replaceChildren(...groups);
    // Für Aufsichtsbereiche gibt es keine Sperrzeiten.
    const { type, id } = this.weekView?.type === 'area' ? {} : this.weekView ?? {};
    const first = this.lockTarget.querySelector('option[value^="teacher:"]') ?? this.lockTarget.options[0];
    this.lockTarget.value = type ? `${type}:${id}` : first.value;
    this.lockAnchor = null;
    this.createLockGrid();
    this.updateLocks();
    this.savedFormState = this.getFormState(this.lockForm);
    this.lockDialog.showModal();
    this.lockTarget.focus();
  }

  getLockTarget() {
    const [type, id] = this.lockTarget.value.split(':');
    return { type, id };
  }

  /** Spalten sind die Unterrichtstage, Zeilen alle Zeiten der Stundentafel, auch Pausen. */
  createLockGrid() {
    const days = this.store.data.settings.schoolDays;
    const periods = this.store.sorted('periods');
    const createHead = (data, text, label) => el('th', { scope: data['data-day'] ? 'col' : 'row' },
      el('button', { type: 'button', class: 'lock-head', title: label, 'aria-label': label, ...data }, text));
    this.lockGrid.replaceChildren(el('table', { class: 'lock-table', 'aria-label': 'Nicht verfügbare Zeiten' },
      el('thead', {}, el('tr', {}, el('td', {}), ...days.map((day) =>
        createHead({ 'data-day': day }, WEEKDAYS[day - 1], `${WEEKDAYS[day - 1]} ganz umschalten`)))),
      el('tbody', {}, ...periods.map(({ id, short, name, start, end }) => el('tr', { class: WeekPlan.isBreak({ short }) ? 'is-break' : null },
        createHead({ 'data-period': id }, /^\d+$/.test(short) ? `${short}.` : short, `${short} an allen Tagen umschalten`),
        ...days.map((day) => el('td', {}, el('button', {
          type: 'button', class: 'lock-cell', 'data-day': day, 'data-period': id,
          title: [name, start && `${start}–${end}`].filter(Boolean).join(', '),
          'aria-label': `${WEEKDAYS[day - 1]}, ${short}, nicht verfügbar`
        }))))))));
  }

  /**
   * Ein Tag oder eine Zeit allein schaltet die ganze Spalte oder Zeile um. Mit oder ohne Strg bleibt das Übrige stehen.
   * Mit Umschalt erhält das Rechteck ab dem zuletzt angeklickten Feld dessen Zustand.
   */
  clickLock({ day, period }, isRange) {
    const { anchor, isLocked } = this.lockAnchor ?? {};
    if (isRange && anchor) {
      this.setLocks(this.getLockCells([anchor.day, day], [anchor.period, period]), isLocked);
      return;
    }
    const cells = this.getLockCells([day, day], [period, period]);
    const isNowLocked = !cells.every((cell) => Locks.has(this.lockDraft.locks, cell));
    this.lockAnchor = { anchor: { day, period }, isLocked: isNowLocked };
    this.setLocks(cells, isNowLocked);
  }

  /** Felder zwischen zwei Tagen und zwei Zeiten; fehlt auf einer Seite der Tag oder die Zeit, zählen alle. */
  getLockCells(dayRange, periodRange) {
    const { type, id } = this.getLockTarget();
    const cells = [...this.lockGrid.querySelectorAll('.lock-cell')].map(({ dataset }) => dataset);
    const getRange = (key, range) => {
      const all = [...new Set(cells.map((cell) => cell[key]))];
      if (range.includes(undefined)) return all;
      const [start, end] = range.map((value) => all.indexOf(value)).sort((a, b) => a - b);
      return all.slice(start, end + 1);
    };
    const [days, periods] = [getRange('day', dayRange), getRange('period', periodRange)];
    return cells.filter((cell) => days.includes(cell.day) && periods.includes(cell.period))
      .map((cell) => ({ type, targetId: id, day: Number(cell.day), periodId: cell.period }));
  }

  setLocks(cells, isLocked) {
    this.lockDraft.locks = Locks.set(this.lockDraft.locks, cells, isLocked);
    this.updateLocks();
  }

  updateLocks() {
    const { locks } = this.lockDraft;
    const target = this.getLockTarget();
    let shown = 0;
    for (const cell of this.lockGrid.querySelectorAll('.lock-cell')) {
      const isLocked = Locks.has(locks, { type: target.type, targetId: target.id, day: Number(cell.dataset.day), periodId: cell.dataset.period });
      cell.setAttribute('aria-pressed', String(isLocked));
      cell.textContent = isLocked ? 'gesperrt' : '';
      if (isLocked) shown++;
    }
    const own = Locks.filter(locks, target).length;
    const hidden = own - shown;
    document.getElementById('lock-count').textContent = `${own === 1 ? '1 Sperrzeit' : `${own} Sperrzeiten`}.`
      + (hidden ? ` Davon nicht im Raster: ${hidden}, weil es den Unterrichtstag oder die Zeit nicht mehr gibt. „Alle freigeben“ entfernt auch diese.` : '');
    document.getElementById('lock-clear').disabled = !own;
    // Das versteckte Feld meldet dem Formularschutz, ob etwas geändert ist.
    this.lockForm.elements.state.value = Locks.serialize(locks);
  }

  submitLocks() {
    const { timetableId, locks, original } = this.lockDraft;
    const timetable = this.findTimetable(timetableId);
    const isChanged = timetable && Locks.serialize(original) !== Locks.serialize(locks);
    if (isChanged) this.store.changeTimetable(timetableId, (current) => Locks.save(current, locks, original));
    this.lockDialog.close();
    this.render();
    if (!timetable) this.notify('Der Plan ist nicht mehr vorhanden. Es wurde nichts gespeichert.', 'warning');
    else if (isChanged) this.hideNoticeLater(this.notify('Die Sperrzeiten sind gespeichert.'));
    document.getElementById('open-locks').focus();
  }
});
