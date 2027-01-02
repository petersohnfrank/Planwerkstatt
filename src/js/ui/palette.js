/* ===== Stundenplan: Auswahlboxen links und der Ziehbereich, dessen Inhalt als Ganzes in den Plan gezogen wird. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.paletteBox = byId('palette-box');
    this.paletteLists = byId('palette-lists');
    this.paletteSource = byId('palette-source');
    // isMulti: mehrere Werte möglich; hasPlan: Ein Doppelklick öffnet den Plan dazu.
    this.paletteKinds = {
      teacher: { title: 'Lehrkräfte', list: 'teachers', isMulti: true, hasPlan: true },
      class: { title: 'Klassen', list: 'classes', isMulti: true, hasPlan: true },
      room: { title: 'Räume', list: 'rooms', isMulti: true, hasPlan: true },
      subject: { title: 'Fächer', list: 'subjects' },
      area: { title: 'Aufsichtsbereiche', list: 'supervisionAreas', hasPlan: true }
    };
    this.palette = this.createSelectionOf({});
    // Zuletzt angeklickter Wert je Liste, Anfang eines Bereichs mit Umschalt.
    this.paletteAnchors = {};
    byId('palette-clear').addEventListener('click', () => {
      this.fillPalette({});
      this.followPalette();
    });
    this.paletteSource.addEventListener('click', () => this.pickPalette());
    this.paletteLists.addEventListener('click', (event) => {
      const option = event.target.closest('[role="option"]');
      if (!option) return;
      // Ein Finger hat keine Strg-Taste, deshalb schaltet Antippen um.
      this.choosePalette(option, { isToggle: event.ctrlKey || event.metaKey || event.pointerType === 'touch', isRange: event.shiftKey });
      if (event.detail === 2 && !event.ctrlKey && !event.metaKey && !event.shiftKey) this.openPalettePlan(option);
    });
    this.paletteLists.addEventListener('mousedown', (event) => { if (event.shiftKey) event.preventDefault(); });
    this.paletteLists.addEventListener('keydown', (event) => this.handlePaletteKey(event));
  }
}, class {
  /** Auswahl mit allen Arten; nur vorhandene Stammdaten in der Reihenfolge der Liste. */
  createSelectionOf(values) {
    return Object.fromEntries(Object.entries(this.paletteKinds).map(([kind, { list }]) =>
      [kind, this.store.sorted(list).map(({ id }) => id).filter((id) => values[kind]?.includes(id))]));
  }

  fillPalette(values) {
    this.palette = this.createSelectionOf(values);
    this.paletteAnchors = {};
    this.updatePalette();
  }

  /** Baut die Listen neu auf, wenn sich die Stammdaten geändert haben. */
  renderPalette() {
    const lists = Object.entries(this.paletteKinds).map(([kind, config]) => [kind, config, this.store.sorted(config.list)]);
    const signature = JSON.stringify(lists.map(([, { list }, items]) => items.map((item) => [item.id, this.describeOption(list, item)])));
    if (signature !== this.paletteSignature) {
      this.paletteSignature = signature;
      this.paletteLists.replaceChildren(...lists.map(([kind, { title, list, isMulti }, items]) => el('section', {},
        el('h3', {}, title, el('span', { 'data-summary': kind })),
        items.length ? el('div', { role: 'listbox', 'data-kind': kind, 'aria-label': title, 'aria-multiselectable': isMulti ? 'true' : null },
          ...items.map((item) => el('div', {
            role: 'option', 'data-id': item.id, title: this.describeOption(list, item), 'aria-label': this.describeOption(list, item), tabindex: -1
          }, item[LISTS[list].key]))) : el('p', { class: 'hint' }, 'noch keine in den Stammdaten'))));
    }
    this.palette = this.createSelectionOf(this.palette);
    this.updatePalette();
  }

  /** Zeigt die Auswahl in Listen, Überschriften und Ziehbereich. */
  updatePalette() {
    for (const box of this.paletteLists.querySelectorAll('[role="listbox"]')) {
      const chosen = this.palette[box.dataset.kind];
      for (const option of box.children) option.setAttribute('aria-selected', String(chosen.includes(option.dataset.id)));
      // Mit Tab ist je Liste ein Wert erreichbar, der Rest mit den Pfeiltasten.
      const current = [...box.children].find((option) => option === document.activeElement) ?? box.querySelector('[aria-selected="true"]') ?? box.firstElementChild;
      for (const option of box.children) option.tabIndex = option === current ? 0 : -1;
    }
    for (const node of this.paletteLists.querySelectorAll('[data-summary]')) {
      const { list } = this.paletteKinds[node.dataset.summary];
      const items = this.palette[node.dataset.summary].map((id) => this.store.find(list, id));
      // Bei einem einzelnen Wert steht hier der volle Name, das Kürzel ist schon in der Liste hervorgehoben.
      node.textContent = items.length === 1 ? this.describeOption(list, items[0]).split(' – ').slice(-1)[0] : items.map((item) => item[LISTS[list].key]).join(', ');
    }
    const isEmpty = !this.describeSelection(this.palette);
    const getText = (kinds) => this.describeSelection(Object.fromEntries(Object.entries(this.palette).map(([kind, ids]) => [kind, kinds.includes(kind) ? ids : []])), kinds);
    this.paletteSource.disabled = isEmpty;
    this.paletteSource.title = isEmpty ? '' : 'In den Plan ziehen, oder anklicken und dann im Plan die Zeit wählen';
    this.paletteSource.replaceChildren(...(isEmpty ? [el('span', {}, 'Unten auswählen, dann von hier in den Plan ziehen.')]
      : [el('strong', {}, getText(['subject', 'area']) || 'Ohne Fach'), el('div', {}, getText(['teacher', 'class', 'room']) || 'noch keine Lehrkraft'), el('span', {}, 'In den Plan ziehen')]));
    this.updatePalettePick();
  }

  updatePalettePick() {
    this.paletteSource.setAttribute('aria-pressed', String(Boolean(this.weekPick?.isPalette)));
  }

  /** Zum Beispiel "Deu · 1a · MUS · R1". */
  describeSelection(selection, kinds = ['subject', 'area', 'class', 'teacher', 'room']) {
    return kinds.flatMap((kind) => {
      const { list } = this.paletteKinds[kind];
      return selection[kind].map((id) => this.store.find(list, id)?.[LISTS[list].key]).filter(Boolean);
    }).join(' · ');
  }

  /** Klick wählt einen Wert, mit isToggle wird er umgeschaltet, mit isRange gilt alles ab dem zuletzt angeklickten. */
  choosePalette(option, { isToggle = false, isRange = false }) {
    const box = option.parentElement;
    const { kind } = box.dataset;
    const { id } = option.dataset;
    const order = [...box.children].map(({ dataset }) => dataset.id);
    const chosen = this.palette[kind];
    const anchor = order.indexOf(this.paletteAnchors[kind]);
    if (!this.paletteKinds[kind].isMulti) {
      this.palette[kind] = isToggle && chosen.includes(id) ? [] : [id];
    } else if (isRange && anchor >= 0) {
      const [start, end] = [anchor, order.indexOf(id)].sort((a, b) => a - b);
      const range = order.slice(start, end + 1);
      this.palette[kind] = order.filter((item) => range.includes(item) || (isToggle && chosen.includes(item)));
    } else {
      const next = !isToggle ? [id] : chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id];
      this.palette[kind] = order.filter((item) => next.includes(item));
    }
    if (!isRange || anchor < 0) this.paletteAnchors[kind] = id;
    option.focus({ preventScroll: true });
    this.updatePalette();
    this.followPalette();
  }

  /** Wartet die Auswahl auf eine Zeit im Plan, nennt der Status die neue; ohne Auswahl endet das Setzen. */
  followPalette() {
    if (!this.weekPick?.isPalette) return;
    if (this.describeSelection(this.palette)) this.showWeekStatus();
    else this.clearWeekPick();
  }

  openPalettePlan(option) {
    const { kind } = option.parentElement.dataset;
    if (!this.paletteKinds[kind].hasPlan) return;
    const { id } = option.dataset;
    this.showWeekView(kind, id);
  }

  /** Pfeiltasten wählen wie ein Klick, mit Strg wandert nur der Fokus. Leertaste schaltet um, Eingabe öffnet den Plan. */
  handlePaletteKey(event) {
    const { target, key } = event;
    if (!target.matches('[role="option"]')) return;
    const isMoving = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[key];
    if (isMoving) {
      event.preventDefault();
      const next = isMoving > 0 ? target.nextElementSibling : target.previousElementSibling;
      if (!next) return;
      if (event.ctrlKey || event.metaKey) {
        next.focus();
        this.updatePalette();
      } else {
        this.choosePalette(next, { isRange: event.shiftKey });
      }
      next.scrollIntoView({ block: 'nearest' });
    } else if (key === ' ') {
      event.preventDefault();
      this.choosePalette(target, { isToggle: true });
    } else if (key === 'Enter') {
      event.preventDefault();
      this.openPalettePlan(target);
    }
  }
});
