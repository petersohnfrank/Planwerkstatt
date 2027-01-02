/* ===== Auswahlliste für Felder der UV, die Stammdaten enthalten: im Formular und direkt in der Tabelle. ===== */
UI.addPart({
  setup() {
    // Offene Liste: { button, panel, close } oder null.
    this.choice = null;
    const isOutside = (target) => this.choice && !this.choice.panel.contains(target) && !this.choice.button.contains(target);
    document.addEventListener('pointerdown', ({ target }) => { if (isOutside(target)) this.closeChoice(); });
    // Beim Scrollen und Ändern der Fenstergröße bleibt die Liste am Button.
    document.addEventListener('scroll', ({ target }) => { if (isOutside(target)) this.placeChoice(); }, true);
    window.addEventListener('resize', () => this.placeChoice());
  }
}, class {
  /** Kurzform der gewählten Stammdaten, z. B. "1a, 1b"; gelöschte erscheinen als „fehlende Klasse“. */
  describeLinks(key, ids) {
    const { list, missing } = Courses.LINKS[key];
    return ids.map((id) => this.store.find(list, id)?.[LISTS[list].key] ?? missing).join(', ');
  }

  /**
   * key: Feld aus Courses.LINKS; getIds liefert die gewählten Kennungen, onChoose erhält die neuen.
   * getContext ergänzt die Beschriftung für Screenreader, in der Tabelle um die UV.
   * Rückgabe: { button, update }; update zeigt den aktuellen Stand an.
   */
  createChoiceButton(key, getIds, onChoose, attributes = {}, getContext = () => '') {
    const text = el('span', {});
    const button = el('button', {
      class: 'choice-button', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'data-key': key, ...attributes,
      onclick: () => {
        if (this.choice?.button === button) this.closeChoice();
        else this.openChoice(button, key, getIds(), (ids) => { onChoose(ids); update(); });
      }
    }, text);
    const update = () => {
      const value = this.describeLinks(key, getIds());
      text.textContent = value;
      button.title = value;
      button.setAttribute('aria-label', `${Courses.LINKS[key].label}: ${value || 'leer'}${getContext()}`);
    };
    update();
    return { button, update };
  }

  /** Übernommen wird beim Schließen; Esc verwirft die Auswahl. */
  openChoice(button, key, ids, onChoose) {
    this.closeChoice();
    const SEARCH_FROM = 9;
    const { label, list, isMulti = false, missing } = Courses.LINKS[key];
    let chosen = [...ids];
    const options = [
      ...ids.filter((id) => !this.store.find(list, id)).map((id) => [id, missing]),
      ...this.store.sorted(list).map((item) => [item.id, this.describeOption(list, item)])
    ];
    const rows = options.map(([id, text]) => {
      if (!isMulti) {
        return el('button', {
          class: 'choice-option', type: 'button', 'aria-pressed': String(chosen.includes(id)),
          onclick: () => { chosen = [id]; this.closeChoice(); }
        }, text);
      }
      const box = el('input', {
        type: 'checkbox', value: id, checked: chosen.includes(id),
        onchange: () => { chosen = box.checked ? [...chosen, id] : chosen.filter((other) => other !== id); }
      });
      return el('label', { class: 'check' }, box, el('span', {}, text));
    });
    const search = el('input', {
      type: 'search', placeholder: 'Suchen', 'aria-label': `${label} suchen`,
      oninput: () => {
        const text = search.value.trim().toLowerCase();
        for (const row of rows) row.hidden = !row.textContent.toLowerCase().includes(text);
        this.placeChoice();
      }
    });
    const clear = el('button', {
      class: 'choice-option', type: 'button', onclick: () => { chosen = []; this.closeChoice(); }
    }, 'Ohne Angabe');
    const panel = el('div', { class: 'picker choice', popover: 'manual', role: 'dialog', 'aria-label': `${label} auswählen`, tabindex: -1 },
      ...(rows.length >= SEARCH_FROM ? [search] : []),
      el('div', { class: 'picker-list' }, ...(rows.length ? [clear, ...rows]
        : [el('p', { class: 'hint' }, `In den Stammdaten stehen noch keine ${LISTS[list].title}.`)])));
    panel.addEventListener('keydown', (event) => this.handleChoiceKey(event));
    panel.addEventListener('focusout', ({ relatedTarget }) => {
      if (relatedTarget && !panel.contains(relatedTarget) && !button.contains(relatedTarget)) this.closeChoice();
    });

    const close = (isCancelled) => {
      // Zuerst merken, dass nichts mehr offen ist: Das Entfernen löst weitere Ereignisse aus.
      this.choice = null;
      if (panel.contains(document.activeElement)) button.focus({ preventScroll: true });
      panel.remove();
      button.setAttribute('aria-expanded', 'false');
      // Gespeichert wird in der Reihenfolge der Liste, nicht der Klicks.
      chosen = options.map(([id]) => id).filter((id) => chosen.includes(id));
      if (!isCancelled && JSON.stringify(chosen) !== JSON.stringify(ids)) onChoose(chosen);
    };
    // Außerhalb eines offenen Dialogs wäre die Liste nicht bedienbar.
    (button.closest('dialog') ?? document.body).append(panel);
    this.choice = { button, panel, close };
    button.setAttribute('aria-expanded', 'true');
    panel.showPopover();
    this.placeChoice();
    // „Ohne Angabe“ zuletzt, sonst leert ein zweites Enter das Feld.
    const start = ['input[type="search"]', 'input:checked, [aria-pressed="true"]', 'input, [aria-pressed]', '.choice-option']
      .map((selector) => panel.querySelector(selector)).find(Boolean) ?? panel;
    start.focus({ preventScroll: true });
  }

  describeOption(list, item) {
    const name = list === 'teachers' ? [item.lastName, item.firstName].filter(Boolean).join(', ')
      : { subjects: item.name, groups: item.title, supervisionAreas: item.name }[list];
    const short = item[LISTS[list].key];
    return name ? `${short} – ${name}` : short;
  }

  closeChoice(isCancelled = false) {
    this.choice?.close(isCancelled);
  }

  /** Unter dem Button, bei Platzmangel darüber oder am Rand des Fensters. */
  placeChoice() {
    if (!this.choice) return;
    const { button, panel } = this.choice;
    const MARGIN = 8;
    const anchor = button.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = panel;
    const below = anchor.bottom + 4;
    const top = below + height + MARGIN <= window.innerHeight ? below : anchor.top - height - 4;
    panel.style.left = `${Math.max(MARGIN, Math.min(anchor.left, window.innerWidth - width - MARGIN))}px`;
    panel.style.top = `${Math.max(MARGIN, Math.min(top, window.innerHeight - height - MARGIN))}px`;
  }

  handleChoiceKey(event) {
    const { key, target } = event;
    const getItems = () => [...this.choice.panel.querySelectorAll('input, button')].filter((item) => item.getClientRects().length);
    if (key === 'Escape') {
      // Esc schließt nur die Liste, nicht das Formular.
      event.preventDefault();
      event.stopPropagation();
      this.closeChoice(true);
    } else if (key === 'Enter' && event.repeat) {
      // Gedrückt gehaltenes Enter öffnet nur die Liste.
      event.preventDefault();
    } else if (key === 'Enter' && target.type === 'search' && target.value.trim()) {
      event.preventDefault();
      // Nur ein eindeutiger Treffer wird übernommen.
      const found = getItems().filter((item) => item.matches('[type="checkbox"], [aria-pressed]'));
      if (found.length !== 1) return;
      if (!found[0].checked) found[0].click();
      this.closeChoice();
    } else if (key === 'Enter' && target.matches('input')) {
      event.preventDefault();
      this.closeChoice();
    } else if (key === 'Tab') {
      // Am Rand der Liste geht es beim Button weiter, von dort zum nächsten Feld.
      if (target === getItems().at(event.shiftKey ? 0 : -1)) this.closeChoice();
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      const items = getItems();
      const next = items[items.indexOf(target) + (key === 'ArrowDown' ? 1 : -1)];
      event.preventDefault();
      next?.focus();
    }
  }
});
