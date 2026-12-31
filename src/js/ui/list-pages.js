/* ===== Stammdaten: Suche und Seiten für alle Listen. ===== */
UI.addPart({
  setup() {
    // Suche und Seite gelten für die angezeigte Liste und beginnen in jeder neu.
    this.listView = { name: null, query: '', page: 1 };
  }
}, class {
  /** Rückgabe: Elemente für Suche, Tabelle und Seitenleiste. */
  createPagedList(name, items) {
    if (this.listView.name !== name) this.listView = { name, query: '', page: 1 };
    const view = this.listView;
    // Die Texte ändern sich beim Tippen nicht und werden deshalb nur einmal ermittelt.
    const texts = new Map();
    const getText = (item) => {
      if (!texts.has(item)) texts.set(item, this.getListText(name, item));
      return texts.get(item);
    };
    const content = el('div', {});
    const status = el('span', { class: 'hint', role: 'status' });
    const pageText = el('span', { id: 'list-page' });
    const createButton = (id, label, step) => el('button', {
      class: 'btn btn-small', type: 'button', id, onclick: () => showPage(view.page + step)
    }, label);
    const back = createButton('list-back', 'Zurück', -1);
    const next = createButton('list-next', 'Weiter', 1);

    const update = () => {
      const found = ListPage.search(items, view.query, getText);
      const part = ListPage.slice(found, view.page, this.store.pageSize);
      view.page = part.page;
      content.replaceChildren(found.length ? this.createListTable(name, part.items)
        : this.createEmptyState('Nichts gefunden.', 'Die Suche findet Teile von Wörtern in allen Spalten.'));
      // Die Markierung bleibt beim Blättern erhalten, bei einer Suche nur für die Treffer.
      this.masterSelection.show(found);
      const range = part.pageCount > 1 ? `${part.start + 1}–${part.start + part.items.length} von ` : '';
      status.textContent = view.query.trim()
        ? `${range}${found.length} gefunden (insgesamt ${items.length})` : `${range}${items.length} ${range ? 'Einträgen' : items.length === 1 ? 'Eintrag' : 'Einträge'}`;
      pageText.textContent = `Seite ${part.page} von ${part.pageCount}`;
      back.disabled = part.page === 1;
      next.disabled = part.page === part.pageCount;
    };
    const showPage = (page) => {
      const button = document.activeElement;
      view.page = page;
      update();
      // Ein abgeschalteter Button verliert den Fokus.
      if (button === back && back.disabled) next.focus({ preventScroll: true });
      if (button === next && next.disabled) back.focus({ preventScroll: true });
      const top = head.getBoundingClientRect().top - document.querySelector('.app-header').offsetHeight;
      if (top < 0) head.scrollIntoView({ block: 'start' });
    };

    const search = el('input', {
      type: 'search', id: 'list-search', autocomplete: 'off', placeholder: 'Suchen',
      'aria-label': `${LISTS[name].title} durchsuchen`,
      oninput: () => {
        Object.assign(view, { query: search.value, page: 1 });
        update();
      }
    });
    search.value = view.query;
    const size = el('select', {
      id: 'list-size',
      onchange: () => {
        // Der erste sichtbare Eintrag bleibt nach dem Wechsel auf der angezeigten Seite.
        const first = (view.page - 1) * this.store.pageSize;
        this.store.setPageSize(Number(size.value));
        showPage(ListPage.getPageOf(first, this.store.pageSize));
      }
    }, ...ListPage.SIZES.map((value) => el('option', { value: String(value) }, value ? String(value) : 'Alle')));
    size.value = String(this.store.pageSize);

    const head = el('div', { class: 'list-head' }, search, status);
    update();
    const pages = el('nav', { class: 'list-pages', 'aria-label': `Seiten: ${LISTS[name].title}` },
      back, pageText, next, el('label', { class: 'list-size' }, 'Zeilen je Seite', size));
    return [head, content, el('div', { class: 'list-foot' }, this.masterSelection.bar, pages)];
  }

  getListText(name, item) {
    return LISTS[name].fields.map((field) => this.formatValue(item, field)).join('\n');
  }

  /** Blättert zu einem gespeicherten Eintrag; eine Suche, die ihn ausblendet, wird geleert. */
  showListItem(name, id) {
    const view = this.listView;
    if (view.name !== name) return;
    const getIndex = () => ListPage.search(this.store.sorted(name), view.query, (item) => this.getListText(name, item))
      .findIndex((item) => item.id === id);
    if (getIndex() < 0) view.query = '';
    view.page = ListPage.getPageOf(Math.max(0, getIndex()), this.store.pageSize);
  }
});
