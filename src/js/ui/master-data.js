/* ===== Ansichten „Stammdaten“ und „Vorlagen“: Listen anzeigen, bearbeiten, löschen und aus CSV einlesen. ===== */
UI.addPart({
  view: 'stammdaten',

  setup() {
    const byId = (id) => document.getElementById(id);
    this.masterNav = byId('master-nav');
    this.masterContent = byId('master-content');
    this.editDialog = byId('edit-dialog');
    this.editForm = byId('edit-form');
    this.editFields = byId('edit-fields');
    this.editing = null;
    // Bereich, für den die Buttons im Menüband gelten; null bei „Schule“.
    this.masterList = null;
    this.masterSelection = this.createSelection({
      content: this.masterContent,
      countLabel: (count) => this.countEntries(count),
      onClear: () => this.restoreFocus(),
      onDelete: () => this.deleteSelectedItems()
    });
    this.addItemButton = byId('add-item');
    this.importCsvButton = byId('import-csv');
    this.addItemButton.addEventListener('click', () => this.openEdit(this.masterList));
    this.importCsvButton.addEventListener('click', () => this.pickMasterCsv(this.masterList));
    this.registerForm(this.editDialog, this.editForm, () => this.submitEdit(false));

    this.editForm.addEventListener('submit', (event) => {
      event.preventDefault();
      this.submitEdit(false);
    });
    byId('edit-next').addEventListener('click', () => this.submitEdit(true));
    byId('edit-cancel').addEventListener('click', () => this.editDialog.close());
    this.editDialog.addEventListener('close', () => this.restoreFocus(this.editing?.lastId));
  },

  render(area) {
    this.renderMaster('stammdaten', area);
  }
}, class {
  renderMaster(view, area) {
    const requested = Object.keys(LISTS).find((name) => LISTS[name].slug === area);
    // Adressen aus der Zeit, als die Vorlagen noch zu den Stammdaten gehörten.
    if (requested && getListView(requested) !== view) {
      location.replace(`#${getListView(requested)}/${area}`);
      return;
    }
    const names = Object.keys(LISTS).filter((name) => getListView(name) === view);
    // Die Stammdaten beginnen mit „Schule“, die Vorlagen mit ihrer ersten Liste.
    const activeName = requested ?? (view === 'stammdaten' ? undefined : names[0]);
    this.moveMasterArea(view);
    const createLink = (slug, title, isCurrent, count) => {
      const link = el('a', { href: `#${view}/${slug}` }, title);
      if (count !== undefined) link.append(el('span', { class: 'count' }, `(${count})`));
      this.markCurrent(link, isCurrent);
      return el('li', {}, link);
    };
    // Der Fokus soll beim Neuaufbau der Bereichsnavigation nicht verloren gehen.
    const focusedHref = this.masterNav.contains(document.activeElement)
      ? document.activeElement.getAttribute('href') : null;
    this.masterNav.replaceChildren(
      ...(view === 'stammdaten' ? [createLink(UI.SCHOOL_SLUG, 'Schule', !activeName)] : []),
      ...names.map((name) =>
        createLink(LISTS[name].slug, LISTS[name].title, name === activeName, this.store.data[name].length))
    );
    if (focusedHref) this.masterNav.querySelector(`[href="${focusedHref}"]`)?.focus();

    const list = LISTS[activeName];
    this.masterList = activeName ?? null;
    this.addItemButton.hidden = !list;
    this.importCsvButton.hidden = !list?.csv;
    // Der Import ersetzt alle Bereiche und steht deshalb nur bei „Schule“.
    document.getElementById('import-master').hidden = Boolean(list);
    if (list) this.addItemButton.querySelector('span').textContent = `${list.singular} hinzufügen`;
    if (list?.csv) this.importCsvButton.querySelector('span').textContent = list.csv.button;

    if (activeName) this.renderList(activeName);
    else this.renderSchool();
  }

  /** Beide Ansichten nutzen dieselbe Bereichsleiste und Tabelle; sie stehen immer in der angezeigten. */
  moveMasterArea(view) {
    const nav = this.masterNav.parentElement;
    const section = this.views.find((item) => item.dataset.view === view);
    if (nav.parentElement !== section) section.append(nav, this.masterContent);
    nav.setAttribute('aria-label', `${LIST_VIEWS[view]}-Bereiche`);
    document.getElementById('ribbon-master').textContent = LIST_VIEWS[view];
  }

  renderSchool() {
    const { school } = this.store.data;
    const createField = (key, label, attributes = {}) => {
      const input = el('input', {
        id: `school-${key}`, type: 'text', autocomplete: 'off', ...attributes,
        oninput: () => this.store.updateSchool(key, input.value)
      });
      input.value = school[key];
      return el('div', { class: 'field' }, el('label', { for: input.id }, label), input);
    };
    const keyField = createField('apiKey', 'SPH-API-Key', {
      type: 'password', autocomplete: 'new-password', 'aria-describedby': 'api-key-hint'
    });
    const keyInput = keyField.querySelector('input');
    const showKey = el('input', {
      type: 'checkbox',
      onchange: () => { keyInput.type = showKey.checked ? 'text' : 'password'; }
    });
    keyField.append(
      el('label', { class: 'check' }, showKey, 'API-Key anzeigen'),
      el('p', { class: 'hint', id: 'api-key-hint' },
        this.store.isProtected ? 'Der Key wird verschlüsselt gespeichert, im Browser und in Dateien.'
          : 'Der Key steht unverschlüsselt in diesem Browser. In gespeicherten Dateien fehlt er, solange kein Passwort eingerichtet ist. ',
        this.store.isProtected ? '' : el('a', { href: '#einstellungen/sicherheit' }, 'Zur Verschlüsselung'))
    );
    const mailField = createField('mailUrl', 'Adresse des Webmail-Postfachs', {
      type: 'url', placeholder: 'https://…/owa/', 'aria-describedby': 'mail-url-hint'
    });
    mailField.append(el('p', { class: 'hint', id: 'mail-url-hint' },
      'Adresse aus der Browserzeile des geöffneten Postfachs, beginnend mit https://. Ohne Angabe lassen sich die Texte nur kopieren.'));
    this.masterContent.replaceChildren(
      el('h3', { style: 'margin:0' }, 'Schule'),
      el('div', { class: 'panel form-fields' },
        createField('name', 'Name'),
        createField('number', 'Schulnummer', { inputmode: 'numeric' }),
        keyField,
        mailField)
    );
  }

  pickMasterCsv(name) {
    this.pickFile(LISTS[name].csv.accept ?? '.csv,text/csv', (file) =>
      (name === 'groups' ? this.importGroupsFile(file) : this.importCsvFile(name, file)));
  }

  renderList(name) {
    const list = LISTS[name];
    const items = this.store.sorted(name);
    const addLabel = `${list.singular} hinzufügen`;
    this.masterContent.replaceChildren(
      el('div', { class: 'actions' }, el('h3', { style: 'margin:0' }, list.title),
        el('button', {
          class: 'btn btn-small', type: 'button', id: 'add-item-icon', title: addLabel, 'aria-label': addLabel,
          onclick: () => this.openEdit(name)
        }, createIcon('add'), 'Hinzufügen')),
      ...(list.info ? [el('p', { class: 'hint' }, list.info(this.store))] : []),
      ...(items.length ? this.createPagedList(name, items) : [this.createEmptyState(
        `Noch keine ${name === 'kindTemplates' ? 'eigenen ' : ''}${list.title === 'Stundentafel' ? 'Stunden' : list.title} vorhanden.`,
        list.csv ? 'Einträge lassen sich einzeln hinzufügen oder aus einer Datei importieren.' : '')])
    );
    // Erst jetzt stehen die Kästchen im Bereich.
    if (items.length) this.masterSelection.update();
    else this.masterSelection.show([]);
  }

  createListTable(name, items) {
    const list = LISTS[name];
    const rows = items.map((item) => {
      const cells = list.fields.map((field) => el('td', { class: field.key === list.key ? 'key-cell' : null }, this.formatValue(item, field)));
      const warning = list.warning?.(item, this.store);
      if (warning) cells.at(-1).append(el('span', { class: 'warning-text' }, warning));
      const label = item[list.key] || 'ohne Bezeichnung';
      return el('tr', {}, this.createSelectCell(item.id, `${list.singular} ${label}`), ...cells, this.createRowActions(item.id, label,
        () => this.openEdit(name, item.id), () => this.deleteItem(name, item.id)));
    });
    return this.createTable(list.title, [
      this.createSelectBox(items.map((item) => item.id), 'Alle Einträge dieser Seite markieren'),
      ...list.fields.map((field) => field.label), 'Aktionen'], rows);
  }

  /** Kennungen eines Felds, zu denen es keinen Eintrag mehr gibt. */
  getMissingLinks(item, field) {
    const { list, missing } = LINKED_LISTS[field.type];
    return missing && item ? item[field.key].filter((id) => !this.store.find(list, id)) : [];
  }

  formatValue(item, field) {
    if (field.type === 'absenceTypes') {
      return item.types.length ? Object.entries(Absences.TYPES)
        .filter(([type]) => item.types.includes(type)).map(([, { label }]) => label).join(', ') : 'Alle';
    }
    if (field.type === 'weeks') return String(Cycles.countWeeks(item, this.store.getSchoolYear()));
    if (field.type === 'factor') return Cycles.formatFactor(item[field.key]) || '–';
    if (!LINKED_LISTS[field.type]) return item[field.key] || '–';
    const { list } = LINKED_LISTS[field.type];
    const names = this.store.sorted(list)
      .filter((entry) => item[field.key].includes(entry.id)).map((entry) => entry[LISTS[list].key]);
    return [...names, ...this.getMissingLinks(item, field).map(() => LINKED_LISTS[field.type].missing)].join(', ') || '–';
  }

  openEdit(name, id = null) {
    const list = LISTS[name];
    const item = id ? this.store.find(name, id) : null;
    this.editing = { name, id, lastId: id };
    document.getElementById('edit-title').textContent =
      `${list.singular} ${id ? 'bearbeiten' : 'hinzufügen'}`;
    document.getElementById('edit-next').hidden = Boolean(id);
    this.editFields.replaceChildren(...list.fields.map((field) => this.createEditField(field, item)));
    this.savedFormState = this.getFormState(this.editForm);
    if (!this.editDialog.open) this.editDialog.showModal();
    this.editFields.querySelector('input')?.focus();
  }

  createEditField(field, item) {
    if (field.type === 'weeks') return this.createWeeksField(field, item);
    const isFactor = field.type === 'factor';
    if (LINKED_LISTS[field.type]) {
      const { list, empty, missing } = LINKED_LISTS[field.type];
      const entries = [...this.store.sorted(list).map((entry) => [entry.id, entry[LISTS[list].key]]),
        ...this.getMissingLinks(item, field).map((id) => [id, missing])];
      const boxes = entries.map(([id, label]) => el('label', { class: 'check' },
        el('input', {
          type: 'checkbox', name: field.key, value: id,
          checked: item?.[field.key].includes(id) ?? false
        }), label));
      return el('fieldset', { class: 'checks' }, el('legend', {}, field.label),
        entries.length ? el('div', { class: 'check-list' }, ...boxes)
          : el('p', { class: 'hint' }, empty));
    }
    if (field.type === 'absenceTypes') {
      return el('fieldset', { class: 'checks' }, el('legend', {}, field.label),
        el('div', { class: 'check-list' }, ...Object.entries(Absences.TYPES).map(([value, { label }]) =>
          el('label', { class: 'check' }, el('input', {
            type: 'checkbox', name: field.key, value, checked: item?.types.includes(value) ?? false
          }), label))));
    }
    const input = el('input', {
      id: `edit-${field.key}`, name: field.key, type: isFactor ? 'text' : field.type ?? 'text',
      inputmode: isFactor ? 'decimal' : null,
      step: field.type === 'number' ? 'any' : null,
      required: Boolean(field.required),
      'aria-describedby': field.hint ? `edit-${field.key}-hint` : null,
      list: field.suggest ? `edit-${field.key}-list` : null,
      oninput: () => input.setCustomValidity('')
    });
    input.value = isFactor ? Cycles.formatFactor(item?.[field.key] ?? '') : item?.[field.key] ?? '';
    const box = el('div', { class: 'field' },
      el('label', { for: input.id }, field.label + (field.required ? ' (Pflichtfeld)' : '')), input);
    if (field.suggest) {
      box.append(el('datalist', { id: `edit-${field.key}-list` }, ...this.store.sorted(field.suggest).map(({ short, name }) =>
        el('option', { value: short, label: name ? `${short} – ${name}` : null }))));
    }
    if (field.hint) box.append(el('p', { class: 'hint', id: `${input.id}-hint` }, field.hint));
    return box;
  }

  submitEdit(addNext) {
    const { name, id } = this.editing;
    const list = LISTS[name];
    const form = new FormData(this.editForm);
    const values = Object.fromEntries(list.fields.map((field) => [
      field.key,
      isMultiField(field) ? form.getAll(field.key) : (form.get(field.key) ?? '').trim()
    ]));

    const keyInput = document.getElementById(`edit-${list.key}`);
    const keyLabel = list.fields.find((field) => field.key === list.key).label;
    let problem = '';
    if (!values[list.key]) problem = `Bitte ${keyLabel} angeben.`;
    // Ein unveränderter Schlüssel darf bleiben, auch wenn ältere Daten ihn doppelt enthalten.
    else if (values[list.key] !== this.store.find(name, id)?.[list.key] && this.store.isKeyTaken(name, values[list.key], id)) {
      problem = `„${values[list.key]}“ ist bereits vorhanden.`;
    }
    keyInput.setCustomValidity(problem);
    for (const { key } of list.fields.filter(({ type }) => type === 'factor')) {
      values[key] = Cycles.normalizeFactor(values[key]);
      document.getElementById(`edit-${key}`).setCustomValidity(values[key] ? '' : 'Bitte einen Faktor von 0,001 bis 1,000 angeben.');
    }
    if (!this.editForm.reportValidity()) return;
    const badCounts = [];
    for (const { key, label } of list.fields.filter(({ type }) => type === 'number')) {
      const count = normalizeCount(values[key]);
      if (values[key] && !count) badCounts.push(`„${label}“`);
      values[key] = count;
    }

    const saved = this.store.saveItem(name, values, id);
    this.showListItem(name, saved.id);
    this.render();
    if (badCounts.length) this.notify(`${badCounts.join(', ')}: Möglich sind ganze Zahlen ab 1. Das Feld ist leer geblieben.`, 'warning');
    if (addNext) this.openEdit(name);
    this.editing.lastId = saved.id;
    if (!addNext) this.editDialog.close();
  }

  /** Setzt den Fokus, wenn das auslösende Element neu aufgebaut wurde. */
  restoreFocus(id) {
    if (!this.isFocusLost()) return;
    const button = id && this.masterContent.querySelector(`[data-edit="${CSS.escape(id)}"]`);
    (button || document.getElementById('add-item') || this.main).focus();
  }

  async deleteItem(name, id) {
    const list = LISTS[name];
    const item = this.store.find(name, id);
    if (!item) return;
    const label = item[list.key] || 'ohne Bezeichnung';
    let text = `„${label}“ wird aus den ${LIST_VIEWS[getListView(name)]} entfernt.`;
    if (name === 'classes') {
      const groups = this.store.sorted('groups').filter((group) => group.classIds.includes(id));
      if (groups.length) {
        text += ` Die Zuordnung in diesen Lerngruppen entfällt: ${groups.map((group) => group.name).join(', ')}.`;
      }
    }
    const uses = this.store.describeUses([id]);
    if (uses) text += ` ${uses}`;
    if (!await this.confirm(`${list.singular} löschen?`, text, 'Löschen')) return;
    const undo = this.store.deleteItem(name, id);
    this.render();
    this.restoreFocus();
    this.notify(`${list.singular} „${label}“ ist gelöscht.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        const isRestored = undo();
        if (isRestored) this.showListItem(name, id);
        this.render();
        if (isRestored) this.notify(`${list.singular} „${label}“ ist wiederhergestellt.`);
        else this.notify(`„${label}“ wurde inzwischen neu angelegt und deshalb nicht wiederhergestellt.`, 'warning');
        this.restoreFocus(id);
      }
    });
  }

  async deleteSelectedItems() {
    const name = this.masterList;
    const list = LISTS[name];
    const items = this.masterSelection.getItems();
    if (!items.length) return;
    const ids = items.map((item) => item.id);
    const label = this.countEntries(items.length);
    let text = `Aus „${list.title}“ entfernt werden: ${this.summarize(items.map((item) => item[list.key] || 'ohne Bezeichnung'))}.`;
    const groups = name === 'classes'
      ? this.store.data.groups.filter((group) => group.classIds.some((id) => ids.includes(id))).length : 0;
    if (groups) text += ` Die Zuordnung entfällt in ${groups === 1 ? '1 Lerngruppe' : `${groups} Lerngruppen`}.`;
    const uses = this.store.describeUses(ids);
    if (uses) text += ` ${uses}`;
    if (!await this.confirm(`${label} löschen?`, text, 'Löschen')) return;
    const undo = this.store.deleteItems(name, ids);
    this.render();
    this.restoreFocus();
    this.notify(`${label} gelöscht.`, 'info', {
      label: 'Rückgängig',
      run: () => {
        const restored = undo();
        if (restored.length) this.showListItem(name, restored[0]);
        this.render();
        if (restored.length === ids.length) this.notify(`${label} wiederhergestellt.`);
        else this.notify(`${restored.length} von ${ids.length} Einträgen wiederhergestellt. Die übrigen wurden inzwischen neu angelegt.`, 'warning');
        this.restoreFocus(restored[0]);
      }
    });
  }

  async importCsvFile(name, file) {
    const result = this.store.importCsv(name, await this.readText(file));
    this.render();
    const parts = [`${result.added} neu`, `${result.updated} abgeglichen`];
    if (result.skipped) parts.push(`übersprungene Zeilen ohne Kürzel: ${result.skipped}`);
    if (result.badTimes) parts.push(`nicht übernommene ungültige Uhrzeiten: ${result.badTimes}`);
    if (result.respelled.length) {
      parts.push(`nur in Groß- und Kleinschreibung verschieden und deshalb zusammengeführt, bitte prüfen: ${result.respelled.join(', ')}`);
    }
    const isEmpty = !result.added && !result.updated;
    this.notify(`${LISTS[name].title} aus „${file.name}“: ${parts.join(', ')}.`,
      isEmpty || result.skipped || result.badTimes || result.respelled.length ? 'warning' : 'info');
  }
});

UI.addPart({
  view: 'vorlagen',

  render(area) {
    this.renderMaster('vorlagen', area);
  }
}, class {});
