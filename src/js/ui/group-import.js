/* ===== Import der Lerngruppen aus Excel oder CSV als Teilimport oder voller Import. ===== */
UI.addPart({
  setup() {
    this.importDialog = document.getElementById('import-dialog');
    this.importForm = document.getElementById('import-form');
  }
}, class {
  async importGroupsFile(file) {
    const plan = GroupImport.plan(this.store,
      await GroupImport.readTables(await file.arrayBuffer(), () => this.readText(file)));
    const options = await this.askGroupImport(file.name, plan);
    if (!options) return;
    const undo = GroupImport.apply(this.store, plan, options);
    this.render();
    const parts = [`${plan.added} neu`, `${plan.updated} aktualisiert`];
    if (options.isFull) parts.push(`${plan.removed.length} gelöscht`);
    if (options.addClasses) parts.push(`${plan.unknownClasses.length} Klassen angelegt`);
    if (plan.newSubjects.length) parts.push(`${plan.newSubjects.length} Fächer angelegt`);
    if (plan.newTeachers.length) parts.push(`${plan.newTeachers.length} Lehrkräfte angelegt`);
    if (plan.skipped) parts.push(`übersprungene Zeilen ohne ${plan.keyColumn}: ${plan.skipped}`);
    const isIncomplete = plan.unknownClasses.length > 0 && !options.addClasses;
    const hint = isIncomplete ? ` Nicht zugeordnet, weil unbekannt: ${plan.unknownClasses.join(', ')}.` : '';
    this.notify(`Lerngruppen aus „${file.name}“: ${parts.join(', ')}.${hint}`,
      plan.skipped || isIncomplete ? 'warning' : 'info', {
        label: 'Rückgängig',
        run: () => {
          const isRestored = undo();
          this.render();
          if (isRestored) this.notify('Der Import der Lerngruppen ist rückgängig gemacht.');
          else this.notify('Lerngruppen, Klassen, Fächer oder Lehrkräfte wurden inzwischen geändert. Der Import lässt sich nicht mehr rückgängig machen.', 'warning');
          this.restoreFocus();
        }
      });
  }

  /** Fragt Art und Umfang des Imports ab. Rückgabe: { isFull, addClasses } oder null. */
  askGroupImport(fileName, plan) {
    const { mode, addClasses } = this.importForm.elements;
    const okButton = document.getElementById('import-ok');
    const classBox = document.getElementById('import-classes');
    document.getElementById('import-file').textContent =
      `„${fileName}“ enthält ${plan.items.length} Lerngruppen.`;
    mode.value = 'partial';
    // Diese Datei beschreibt die Klassen vollständig, sonst fehlte die Zuordnung.
    addClasses.checked = plan.hasSubjects;
    classBox.hidden = !plan.unknownClasses.length;
    classBox.querySelector('span').textContent =
      `Fehlende Klassen in den Stammdaten anlegen: ${plan.unknownClasses.join(', ')}`;
    const update = () => {
      const isFull = mode.value === 'full';
      const count = plan.removed.length;
      const uses = isFull && count ? this.store.describeUses(plan.removedIds) : '';
      document.getElementById('import-preview').replaceChildren(
        el('p', {}, `Neu: ${plan.added}, aktualisiert: ${plan.updated}, gelöscht: ${isFull ? count : 0}.`),
        ...(isFull && count
          ? [el('p', { class: 'warning-text' }, `Wird gelöscht: ${plan.removed.join(', ')}`)] : []),
        ...(uses ? [el('p', { class: 'warning-text' }, uses)] : []),
        ...(plan.unknownTeachers.length ? [el('p', { class: 'hint' },
          `Noch nicht unter „Lehrkräfte“: ${plan.unknownTeachers.join(', ')}. Die Kürzel werden trotzdem bei den Lerngruppen gespeichert.`)] : []));
      const describe = (items, getName) => items.map((item) => (getName(item) ? `${item.short} (${getName(item)})` : item.short)).join(', ');
      const addText = (text, className) => document.getElementById('import-preview').append(el('p', { class: className }, text));
      if (plan.newSubjects.length) addText(`Neue Fächer: ${describe(plan.newSubjects, ({ name }) => name)}`, 'hint');
      if (plan.newTeachers.length) {
        addText(`Neue Lehrkräfte: ${describe(plan.newTeachers, ({ lastName, firstName }) => [lastName, firstName].filter(Boolean).join(', '))}`, 'hint');
      }
      if (plan.years.length > 1) {
        addText(`Die Datei enthält mehrere Schuljahre: ${plan.years.join(', ')}. Gleichnamige Lerngruppen werden zusammengefasst.`, 'warning-text');
      }
      if (plan.mixedSubjects.length) {
        addText(`Mehrere Fächer in der Datei, übernommen wird das erste: ${plan.mixedSubjects.join(', ')}`, 'warning-text');
      }
      okButton.textContent = isFull ? 'Alle ersetzen' : 'Importieren';
    };
    update();
    this.importForm.onchange = update;
    const dialog = this.importDialog;
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise((resolve) => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'
        ? { isFull: mode.value === 'full', addClasses: addClasses.checked } : null), { once: true });
    });
  }
});
