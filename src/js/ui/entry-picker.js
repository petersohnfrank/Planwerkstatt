/* ===== Mehrfachauswahl für Felder mit mehreren Werten, etwa Klassen oder Räume. ===== */
UI.addPart({}, class {
  /** Der Button liegt nicht in der Tab-Reihenfolge: Über die Tastatur geht es mit Komma im Feld schneller. */
  addPicker(row, input, label) {
    const title = `${label}: mehrere auswählen oder durch Komma getrennt eintippen`;
    const toggle = el('button', {
      class: 'picker-toggle', type: 'button', tabindex: -1, title, 'aria-label': title, 'aria-expanded': 'false'
    }, createIcon('select'));
    let panel = null;
    const close = () => {
      panel?.remove();
      panel = null;
      toggle.setAttribute('aria-expanded', 'false');
    };
    toggle.addEventListener('click', () => {
      if (panel) {
        close();
        input.focus();
        return;
      }
      panel = this.createPickerPanel(input, label);
      row.append(panel);
      toggle.setAttribute('aria-expanded', 'true');
      const { right } = this.entryFields.getBoundingClientRect();
      panel.classList.toggle('align-right', panel.getBoundingClientRect().right > right);
      panel.scrollIntoView({ block: 'nearest' });
      (panel.querySelector('input') ?? panel).focus();
    });
    // Wer wieder tippt, braucht die Liste nicht mehr.
    input.addEventListener('focus', close);
    row.addEventListener('focusout', ({ target, relatedTarget }) => {
      if (target === input || row.contains(relatedTarget)) return;
      close();
      this.offerAdoption(input);
    });
    row.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !panel) return;
      // Esc schließt nur die Liste, nicht das Formular.
      event.preventDefault();
      event.stopPropagation();
      input.focus();
    });
    input.after(toggle);
  }

  /** form="" hält Suche und Kästchen aus dem Formular heraus: Sie zählen nicht als Eingabe. */
  createPickerPanel(input, label) {
    const SEARCH_FROM = 9;
    const selected = splitList(input.value);
    const options = [...input.list.options].map(({ value, label: text }) => [value, text || value]);
    const known = new Set(options.map(([value]) => value.toLowerCase()));
    // Frei eingetippte Werte lassen sich hier ebenfalls abwählen.
    options.unshift(...selected.filter((value) => !known.has(value.toLowerCase())).map((value) => [value, value]));
    const isSelected = new Set(selected.map((value) => value.toLowerCase()));

    const rows = options.map(([value, text]) => {
      const box = el('input', {
        type: 'checkbox', form: '', value, checked: isSelected.has(value.toLowerCase()),
        onchange: () => {
          const others = splitList(input.value).filter((item) => item.toLowerCase() !== value.toLowerCase());
          input.value = [...others, ...(box.checked ? [value] : [])].join(', ');
          // Warnungen und Vorschläge reagieren wie auf eine getippte Eingabe.
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
      return el('label', { class: 'check' }, box, el('span', {}, text));
    });
    const search = el('input', {
      type: 'search', form: '', placeholder: 'Suchen', 'aria-label': `${label} suchen`,
      oninput: () => {
        const text = search.value.trim().toLowerCase();
        for (const row of rows) row.hidden = !row.textContent.toLowerCase().includes(text);
      }
    });
    return el('div', { class: 'picker', role: 'group', 'aria-label': `${label} auswählen`, tabindex: -1 },
      ...(rows.length >= SEARCH_FROM ? [search] : []), el('div', { class: 'picker-list' }, ...rows));
  }
});
