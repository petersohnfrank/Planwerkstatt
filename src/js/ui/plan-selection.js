/* ===== Markieren von Einträgen im Plan: gemeinsam löschen oder auf einen anderen Tag kopieren. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.selectedIds = new Set();
    this.shownEntries = [];
    this.selectionBar = byId('selection-bar');
    this.copyDialog = byId('copy-dialog');
    this.copyForm = byId('copy-form');
    this.copyDate = byId('copy-date');
    this.planContent.addEventListener('change', ({ target }) => {
      if (target.dataset.select) this.selectEntries(target.dataset.select.split(' '), target.checked);
    });
    byId('selection-clear').addEventListener('click', () => {
      this.selectEntries([...this.selectedIds], false);
      this.restoreEntryFocus();
    });
    byId('selection-delete').addEventListener('click', () => this.deleteSelected());
    byId('selection-copy').addEventListener('click', () => this.openCopyDay());
    byId('copy-cancel').addEventListener('click', () => this.copyDialog.close());
    this.copyDate.addEventListener('input', () => this.updateCopyHint());
    this.registerForm(this.copyDialog, this.copyForm, () => this.submitCopyDay());
    this.copyForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitCopyDay();
    });
  }
}, class {
  /** Kästchen für einen Eintrag, einen Tag oder alle angezeigten Einträge. */
  createSelectBox(ids, label) {
    return el('label', { class: 'select-box', title: label }, el('input', {
      type: 'checkbox', 'aria-label': label, 'data-select': ids.join(' '), disabled: !ids.length
    }));
  }

  /** Ausgeblendete Einträge verlieren ihre Markierung, damit nichts Unsichtbares gelöscht wird. */
  showSelection(entries) {
    this.shownEntries = entries;
    this.selectedIds = new Set(entries.map((entry) => entry.id).filter((id) => this.selectedIds.has(id)));
    this.updateSelection();
  }

  selectEntries(ids, isSelected) {
    for (const id of ids) {
      if (isSelected) this.selectedIds.add(id);
      else this.selectedIds.delete(id);
    }
    this.updateSelection();
  }

  /** Aktualisiert Kästchen und Leiste, ohne die Tabelle neu aufzubauen. */
  updateSelection() {
    for (const box of this.planContent.querySelectorAll('[data-select]')) {
      const ids = box.dataset.select.split(' ');
      const count = ids.filter((id) => this.selectedIds.has(id)).length;
      box.checked = count === ids.length;
      box.indeterminate = count > 0 && count < ids.length;
      box.closest('.select-cell')?.parentElement.classList.toggle('selected', box.checked);
    }
    const count = this.selectedIds.size;
    this.selectionBar.hidden = !count;
    const canCopy = Boolean(this.getSelectedDay());
    document.getElementById('selection-copy').disabled = !canCopy;
    document.getElementById('selection-status').textContent = !count ? ''
      : `${this.countEntries(count)} markiert.${canCopy ? '' : ' Kopieren geht nur mit Einträgen eines Tages.'}`;
  }

  countEntries(count) {
    return count === 1 ? '1 Eintrag' : `${count} Einträge`;
  }

  getSelectedEntries() {
    return this.shownEntries.filter((entry) => this.selectedIds.has(entry.id));
  }

  /** Gemeinsamer gültiger Tag der markierten Einträge, sonst ein leerer Text. */
  getSelectedDay() {
    const days = new Set(this.getSelectedEntries().map((entry) => entry.date));
    const [day] = days;
    return days.size === 1 && parseDate(day) ? day : '';
  }

  async deleteSelected() {
    const entries = this.getSelectedEntries();
    if (!entries.length) return;
    const days = Map.groupBy(entries, (entry) => (parseDate(entry.date) ? this.formatDate(entry.date) : 'ohne gültiges Datum'));
    const summary = [...days].map(([day, items]) => `${day} (${items.length})`).join('; ');
    const label = this.countEntries(entries.length);
    if (!await this.confirm(`${label} löschen?`, `Entfernt werden die markierten Einträge: ${summary}.`, 'Löschen')) return;
    const undo = this.store.deleteEntries(entries.map((entry) => entry.id));
    this.render();
    this.restoreEntryFocus();
    this.notify(`${label} gelöscht.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        undo();
        this.render();
        this.notify(`${label} wiederhergestellt.`);
        this.restoreEntryFocus(entries[0].id);
      }
    });
  }

  openCopyDay() {
    const day = parseDate(this.getSelectedDay());
    if (!day) return;
    // Vorschlag: der nächste Schultag.
    const next = new Date(day);
    do next.setDate(next.getDate() + 1); while (next.getDay() % 6 === 0);
    document.getElementById('copy-title').textContent = `${this.countEntries(this.selectedIds.size)} kopieren`;
    this.copyDate.value = toIsoDate(next);
    this.updateCopyHint();
    this.savedFormState = this.getFormState(this.copyForm);
    this.copyDialog.showModal();
    this.copyDate.focus();
  }

  updateCopyHint() {
    const { value } = this.copyDate;
    const day = this.getSelectedDay();
    const date = parseDate(value);
    this.copyDate.setCustomValidity(value === day ? 'Bitte einen anderen Tag als den der markierten Einträge wählen.' : '');
    const existing = this.store.data.entries.filter((entry) => entry.date === value).length;
    document.getElementById('copy-hint').textContent = !date ? '' : [
      `Von ${this.formatDate(day)} auf ${this.formatDate(value)}.`,
      date.getDay() % 6 === 0 && 'Das ist ein Wochenende.',
      value < toIsoDate(new Date()) && 'Der Tag liegt in der Vergangenheit.',
      existing && value !== day && `Dort gibt es schon ${this.countEntries(existing)}.`
    ].filter(Boolean).join(' ');
  }

  submitCopyDay() {
    if (!this.copyForm.reportValidity()) return;
    const date = this.copyDate.value;
    const copies = this.store.copyEntries(this.getSelectedEntries().map((entry) => entry.id), date);
    this.copyDialog.close();
    // Die Vorlagen bleiben markiert und lassen sich gleich auf weitere Tage kopieren.
    this.render();
    const hidden = copies.length - this.filterEntries(copies).visible.length;
    this.notify([
      `${this.countEntries(copies.length)} auf ${this.formatDate(date)} kopiert.`,
      hidden && `Wegen Zeitraum oder Filter nicht angezeigt: ${hidden}.`
    ].filter(Boolean).join(' '), hidden ? 'warning' : 'info');
  }
});
