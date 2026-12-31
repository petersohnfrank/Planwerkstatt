/* ===== Bausteine für alle Ansichten: Tabellen, Zeilensymbole, Leerzustand. ===== */
UI.addPart({}, class {
  /** rows: Tabellenzeilen oder bereits gruppierte tbody-Elemente. */
  createTable(label, headings, rows) {
    const bodies = rows[0]?.tagName === 'TBODY' ? rows : [el('tbody', {}, ...rows)];
    return el('div', { class: 'table-wrap' },
      el('table', { class: 'data-table', 'aria-label': label },
        el('thead', {}, el('tr', {}, ...headings.map((heading) =>
          el('th', { scope: 'col' }, ...[heading].flat())))),
        ...bodies));
  }

  /** Zelle mit den Symbolen für Bearbeiten, Löschen und auf Wunsch Kopieren; Screenreader hören den vollen Text. */
  createRowActions(id, label, onEdit, onDelete, onCopy = null) {
    const createButton = (icon, action, attributes) => el('button', {
      type: 'button', title: action, 'aria-label': `${label} ${action.toLowerCase()}`, ...attributes
    }, createIcon(icon));
    return el('td', { class: 'row-actions' },
      createButton('edit', 'Bearbeiten', { class: 'btn btn-icon', 'data-edit': id, onclick: onEdit }),
      ...(onCopy ? [createButton('copy', 'Kopieren', { class: 'btn btn-icon', 'data-copy': id, onclick: onCopy })] : []),
      createButton('delete', 'Löschen', { class: 'btn btn-icon btn-danger', 'data-delete': id, onclick: onDelete }));
  }

  createEmptyState(title, text) {
    const box = el('div', { class: 'empty-state' }, el('p', {}, title));
    if (text) box.append(el('p', {}, text));
    return box;
  }

  formatDate(value) {
    return parseDate(value)?.toLocaleDateString('de-DE',
      { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }) ?? (value || '–');
  }
});
