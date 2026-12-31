/* ===== Markieren von Tabellenzeilen: gemeinsam für Vertretungen, Fehlzeiten und Stammdaten. ===== */
class TableSelection {
  /**
   * content: Bereich mit der Tabelle; bar: Leiste, die nur bei markierten Zeilen erscheint
   * onUpdate: erhält die Anzahl markierter Zeilen und wie viele davon auf anderen Seiten stehen
   */
  constructor({ content, bar, onUpdate }) {
    Object.assign(this, { content, bar, onUpdate, ids: new Set(), items: [] });
    content.addEventListener('change', ({ target }) => {
      if (target.dataset.select) this.select(target.dataset.select.split(' '), target.checked);
    });
  }

  /** Durch Filter oder Suche Ausgeblendetes verliert die Markierung, damit nichts Unsichtbares gelöscht wird. */
  show(items) {
    this.items = items;
    this.ids = new Set(items.map((item) => item.id).filter((id) => this.ids.has(id)));
    this.update();
  }

  select(ids, isSelected) {
    for (const id of ids) {
      if (isSelected) this.ids.add(id);
      else this.ids.delete(id);
    }
    this.update();
  }

  clear() {
    this.select([...this.ids], false);
  }

  getItems() {
    return this.items.filter((item) => this.ids.has(item.id));
  }

  /** Aktualisiert Kästchen und Leiste, ohne die Tabelle neu aufzubauen. */
  update() {
    let onPage = 0;
    for (const box of this.content.querySelectorAll('[data-select]')) {
      const ids = box.dataset.select.split(' ');
      const count = ids.filter((id) => this.ids.has(id)).length;
      box.checked = count === ids.length;
      box.indeterminate = count > 0 && count < ids.length;
      const row = box.closest('.select-cell')?.parentElement;
      row?.classList.toggle('selected', box.checked);
      if (row && box.checked) onPage++;
    }
    this.bar.hidden = !this.ids.size;
    this.onUpdate(this.ids.size, this.ids.size - onPage);
  }
}

UI.addPart({}, class {
  /** Kästchen für eine Zeile, eine Gruppe oder alle angezeigten Zeilen. */
  createSelectBox(ids, label) {
    return el('label', { class: 'select-box', title: label }, el('input', {
      type: 'checkbox', 'aria-label': label, 'data-select': ids.join(' '), disabled: !ids.length
    }));
  }

  createSelectCell(id, label) {
    return el('td', { class: 'select-cell' }, this.createSelectBox([id], `${label} markieren`));
  }

  /** Markierung mit eigener Leiste zum Aufheben und Löschen. Die Leiste steht danach in selection.bar. */
  createSelection({ content, countLabel, onClear, onDelete }) {
    const status = el('p', { role: 'status' });
    const all = el('button', {
      class: 'btn', type: 'button', 'data-selection': 'all',
      onclick: () => {
        selection.select(selection.items.map((item) => item.id), true);
        // Der Button ist danach ausgeblendet und verliert den Fokus.
        clear.focus();
      }
    });
    const clear = el('button', {
      class: 'btn', type: 'button', 'data-selection': 'clear',
      onclick: () => {
        selection.clear();
        onClear();
      }
    }, 'Markierung aufheben');
    const bar = el('div', { class: 'selection-bar', role: 'group', 'aria-label': 'Markierte Einträge', hidden: true },
      status, el('div', { class: 'actions' }, all, clear, el('button', {
        class: 'btn btn-danger', type: 'button', 'data-selection': 'delete', onclick: onDelete
      }, 'Markierte löschen')));
    const selection = new TableSelection({
      content,
      bar,
      onUpdate: (count, elsewhere) => {
        const total = selection.items.length;
        status.textContent = !count ? ''
          : `${countLabel(count)} markiert${elsewhere ? `, davon auf anderen Seiten: ${elsewhere}` : ''}.`;
        all.textContent = `Alle ${total} markieren`;
        // Nur nötig, wenn nicht alle Zeilen auf der angezeigten Seite stehen.
        all.hidden = count === total || content.querySelectorAll('.select-cell').length >= total;
      }
    });
    return selection;
  }

  /** Nennt höchstens zehn Namen, damit die Rückfrage lesbar bleibt. */
  summarize(names) {
    const MAX_NAMES = 10;
    const rest = names.length - MAX_NAMES;
    return names.slice(0, MAX_NAMES).join('; ') + (rest > 0 ? ` und ${rest} weitere` : '');
  }

  countEntries(count) {
    return count === 1 ? '1 Eintrag' : `${count} Einträge`;
  }
});
