/* ===== Einstellungen: Kalender und einzelne Listen der Stammdaten und Vorlagen leeren. ===== */
UI.addPart({
  setup() {
    this.clearLists = document.getElementById('clear-lists');
  }
}, class {
  /** Die Listen in der Reihenfolge der Anzeige: [Name, Überschrift]. */
  getClearableLists() {
    return [['events', 'Kalender'], ...Object.entries(LISTS).map(([name, { title }]) => [name, title])];
  }

  renderClearLists() {
    this.clearLists.replaceChildren(...this.getClearableLists().map(([name, title]) => {
      const count = this.store.data[name].length;
      return el('li', {},
        el('span', {}, title),
        el('span', { class: 'clear-count' }, this.describeCount(count)),
        el('button', {
          class: 'btn btn-danger', type: 'button', 'data-clear': name, disabled: count === 0,
          'aria-label': `${title} leeren`, onclick: () => this.clearList(name, title)
        }, 'Leeren'));
    }));
  }

  describeCount(count) {
    if (!count) return 'leer';
    return count === 1 ? '1 Eintrag' : `${count} Einträge`;
  }

  /** Was über das Leeren der Liste hinaus passiert. */
  describeClearing(name) {
    if (name === 'events') return 'Damit gelten auch keine unterrichtsfreien Zeiten mehr.';
    if (name === 'teachers') return 'Damit fehlen auch die E-Mail-Adressen für die Benachrichtigung.';
    if (name === 'periods') return 'Uhrzeiten unterrichtsfreier Termine lassen sich dann keinen Stunden mehr zuordnen.';
    const count = name === 'classes' ? this.store.data.groups.filter(({ classIds }) => classIds.length).length : 0;
    if (!count) return '';
    return count === 1 ? 'Bei einer Lerngruppe entfällt die Zuordnung zu Klassen.'
      : `Bei ${count} Lerngruppen entfällt die Zuordnung zu Klassen.`;
  }

  async clearList(name, title) {
    const count = this.describeCount(this.store.data[name].length);
    const text = [`Entfernt wird der gesamte Inhalt (${count}).`, this.describeClearing(name),
      this.store.describeUses(this.store.data[name].map(({ id }) => id)),
      'Vertretungen, Stundenpläne, Ausnahmen und die übrigen Listen bleiben erhalten.'].filter(Boolean).join(' ');
    if (!await this.confirm(`${title} leeren?`, text, 'Leeren')) return;
    const undo = this.store.clearList(name);
    this.render();
    this.focusClearList(name);
    this.notify(`${title}: geleert (${count}).`, 'info', {
      label: 'Rückgängig',
      run: () => {
        const isRestored = undo();
        this.render();
        if (isRestored) this.notify(`${title}: wiederhergestellt (${count}).`);
        else this.notify(`${title}: Die Liste wurde inzwischen geändert und deshalb nicht wiederhergestellt.`, 'warning');
        this.focusClearList(name);
      }
    });
  }

  /** Eine geleerte Liste hat keinen bedienbaren Button mehr, dann erhält die Überschrift den Fokus. */
  focusClearList(name) {
    if (!this.clearLists.offsetParent) return;
    const button = this.clearLists.querySelector(`[data-clear="${name}"]:not(:disabled)`);
    (button ?? document.getElementById('clear-title')).focus();
  }
});
