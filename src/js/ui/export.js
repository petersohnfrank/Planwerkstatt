/* ===== Ansicht „Export & Log“: CSV-Export und Protokoll. ===== */
UI.addPart({
  view: 'export',

  setup() {
    const byId = (id) => document.getElementById(id);
    this.exportFrom = byId('export-from');
    this.exportTo = byId('export-to');
    this.exportSummary = byId('export-summary');
    this.logContent = byId('log-content');
    this.clearLogButton = byId('clear-log');
    this.exportFrom.value = toIsoDate(new Date());

    byId('export-csv').addEventListener('click', () => this.exportCsv());
    byId('export-form').addEventListener('submit', (event) => event.preventDefault());
    byId('export-form').addEventListener('input', () => this.renderExportSummary());
    this.clearLogButton.addEventListener('click', () => this.clearLog());
  },

  render() {
    this.renderUploadSummary();
    this.renderExportSummary();
    this.renderLog();
  }
}, class {
  renderExportSummary() {
    const [from, to] = [this.exportFrom.value, this.exportTo.value];
    if (from && to && to < from) {
      this.exportSummary.replaceChildren(
        el('p', { class: 'warning-text', style: 'margin:0' }, '„Bis“ liegt vor „Von“.'));
      return;
    }
    const entries = this.store.sortedEntries();
    const { included, omitted } = SPH_Export.select(entries, from, to);
    const issues = Validator.check(entries, this.store.data.absences);
    const flagged = included.filter((entry) => issues.get(entry.id).length).length;
    const lines = [el('p', {}, `Einträge in der CSV-Datei: ${included.length}`)];
    if (flagged) {
      lines.push(el('p', { class: 'hint' }, `Davon mit Warnungen: ${flagged}. Sie werden trotzdem exportiert.`));
    }
    if (omitted) {
      lines.push(el('p', { class: 'warning-text', style: 'margin:0' },
        `Nicht in der CSV-Datei, weil Datum oder Stunde fehlt oder das Datum ungültig ist: ${omitted}`));
    }
    this.exportSummary.replaceChildren(...lines);
  }

  describeRange(from, to) {
    const format = (value) => parseDate(value).toLocaleDateString('de-DE',
      { day: '2-digit', month: '2-digit', year: 'numeric' });
    if (from && from === to) return format(from);
    if (from && to) return `${format(from)} bis ${format(to)}`;
    if (from) return `ab ${format(from)}`;
    return to ? `bis ${format(to)}` : 'alle Tage';
  }

  /** Vertretungen: angezeigter Zeitraum ohne Spaltenfilter. Export-Ansicht: Zeitraum des Formulars. */
  exportCsv() {
    const isPlan = this.isViewActive('plan');
    const [from, to] = isPlan ? [this.planFrom.value, this.planTo.value] : [this.exportFrom.value, this.exportTo.value];
    const isFiltered = isPlan && (Object.values(this.columnFilters).some(Boolean) || this.filters.elements.issues.checked);
    const { included, omitted } = SPH_Export.select(this.store.sortedEntries(), from, to);
    if (!included.length) {
      this.notify('Im gewählten Zeitraum gibt es keine Einträge für den Export.', 'warning');
      return;
    }
    const range = [from && `ab_${from}`, to && `bis_${to}`].filter(Boolean).join('_') || 'alle';
    const fileName = `vertretungsplan_sph_${range}.csv`;
    this.downloadFile(fileName, SPH_Export.toCsv(included), 'text/csv;charset=utf-8');
    this.store.addLog('CSV-Export (SPH)',
      `${fileName}, ${this.describeRange(from, to)}, Einträge: ${included.length}`, 'Download gestartet');
    this.renderLog();
    this.notify(`„${fileName}“ wird heruntergeladen. Zeitraum: ${this.describeRange(from, to)}. Einträge: ${included.length}${omitted ? `, ausgelassen: ${omitted}` : ''}.`
      + (isFiltered ? ' Die Filter der Tabelle gelten für die CSV-Datei nicht.' : ''),
      omitted || isFiltered ? 'warning' : 'info');
  }

  renderLog() {
    this.clearLogButton.hidden = this.store.data.exportLog.length === 0;
    const log = [...this.store.data.exportLog].reverse();
    const formatTime = (timestamp) => {
      const date = new Date(timestamp);
      return Number.isNaN(date.getTime()) ? timestamp
        : date.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
    };
    this.logContent.replaceChildren(log.length
      ? this.createTable('Export-Log', ['Zeitpunkt', 'Aktion', 'Datei / Zeitraum', 'Status'],
        log.map((entry) => el('tr', {},
          ...[formatTime(entry.timestamp), entry.action, entry.target, entry.status]
            .map((text) => el('td', {}, text)))))
      : this.createEmptyState('Noch keine Exporte protokolliert.',
        'Hier werden Exporte und Uploads mit Zeitpunkt und Status aufgeführt.'));
  }

  async clearLog() {
    const count = this.store.data.exportLog.length;
    if (!await this.confirm('Export-Log löschen?',
      `Alle Protokolleinträge werden entfernt. Anzahl: ${count}. Planeinträge und Stammdaten bleiben erhalten.`,
      'Löschen')) return;
    this.store.clearLog();
    this.renderLog();
    this.notify('Das Export-Log ist gelöscht. Bereits gespeicherte JSON-Dateien enthalten es weiterhin.');
    this.main.focus();
  }
});
