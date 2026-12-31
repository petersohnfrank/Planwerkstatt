/* ===== Stammdaten: Auswahl der Kalenderwochen einer Periode. ===== */
UI.addPart({}, class {
  createWeeksField(field, item) {
    const schoolYear = this.store.getSchoolYear();
    const { weeks } = schoolYear;
    const selected = item?.[field.key] ?? [];
    const box = el('fieldset', { class: 'checks' }, el('legend', {}, field.label));
    if (!weeks.length) {
      // Die bisherige Auswahl bleibt beim Speichern erhalten.
      box.append(el('p', { class: 'hint' }, `Bitte zuerst das Schuljahr festlegen, unter „Einstellungen“, Bereich „Planung“.${
        selected.length ? ' Die bisherige Auswahl bleibt erhalten.' : ''}`),
      ...selected.map((id) => el('input', { type: 'hidden', name: field.key, value: id })));
      return box;
    }
    const format = (value, options) => parseDate(value).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', ...options });
    const rows = weeks.map((week) => {
      const input = el('input', { type: 'checkbox', name: field.key, value: week.id, disabled: Boolean(week.holiday) });
      input.checked = !week.holiday && selected.includes(week.id);
      return { week, input, label: el('label', { class: `check week-check${week.holiday ? ' is-holiday' : ''}` }, input,
        el('span', {}, el('strong', {}, `KW ${week.number}`), ` ${format(week.from)} bis ${format(week.to, { year: 'numeric' })}`,
          week.holiday ? el('span', { class: 'week-holiday' }, week.holiday) : '')) };
    });
    const status = el('p', { class: 'hint', role: 'status' });
    const update = () => {
      status.textContent = `${rows.filter(({ input }) => input.checked).length} von ${schoolYear.teachingWeeks.length} Unterrichtswochen ausgewählt.`;
    };
    const buttons = Cycles.PRESETS.map((preset) => el('button', {
      class: 'btn btn-small', type: 'button', 'data-preset': preset.key, disabled: preset.needsHalf && !schoolYear.hasSecondHalf,
      onclick: () => {
        for (const { week, input } of rows) input.checked = !week.holiday && preset.test(week);
        if (preset.factor) this.suggestFactor(preset.factor);
        update();
      }
    }, preset.label));
    const hints = [
      !schoolYear.hasSecondHalf && 'Für die Halbjahre fehlt der Beginn des 2. Halbjahres, unter „Einstellungen“, Bereich „Planung“.',
      schoolYear.teachingWeeks.length === weeks.length && 'Im Kalender stehen noch keine ganzen Ferienwochen.',
      schoolYear.hasParityBreak && 'Zum Jahreswechsel folgen zwei ungerade Wochen aufeinander (KW 53 und KW 1). Bei Bedarf einzelne Wochen ändern.'
    ].filter(Boolean);
    box.append(el('div', { class: 'week-presets', role: 'group', 'aria-label': 'Schnellauswahl' }, ...buttons),
      el('div', { class: 'check-list week-list' }, ...rows.map(({ label }) => label)), status,
      ...hints.map((hint) => el('p', { class: 'hint' }, hint)));
    box.addEventListener('change', update);
    update();
    return box;
  }

  suggestFactor(factor) {
    const input = document.getElementById('edit-factor');
    input.value = Cycles.formatFactor(factor);
    input.setCustomValidity('');
  }
});
