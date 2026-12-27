/* ===== CSV-Import der Lerngruppen als Teilimport oder voller Import. ===== */
UI.addPart({
  setup() {
    this.importDialog = document.getElementById('import-dialog');
    this.importForm = document.getElementById('import-form');
  }
}, class {
  async importGroupsFile(file) {
    const plan = GroupImport.plan(this.store, await this.readText(file));
    const options = await this.askGroupImport(file.name, plan);
    if (!options) return;
    const undo = GroupImport.apply(this.store, plan, options);
    this.render();
    const parts = [`${plan.added} neu`, `${plan.updated} aktualisiert`];
    if (options.isFull) parts.push(`${plan.removed.length} gelöscht`);
    if (options.addClasses) parts.push(`${plan.unknownClasses.length} Klassen angelegt`);
    if (plan.skipped) parts.push(`übersprungene Zeilen ohne LUSD-Name: ${plan.skipped}`);
    const isIncomplete = plan.unknownClasses.length > 0 && !options.addClasses;
    const hint = isIncomplete ? ` Nicht zugeordnet, weil unbekannt: ${plan.unknownClasses.join(', ')}.` : '';
    this.notify(`Lerngruppen aus „${file.name}“: ${parts.join(', ')}.${hint}`,
      plan.skipped || isIncomplete ? 'warning' : 'info', {
        label: 'Rückgängig',
        run: () => {
          const isRestored = undo();
          this.render();
          if (isRestored) this.notify('Der Import der Lerngruppen ist rückgängig gemacht.');
          else this.notify('Lerngruppen oder Klassen wurden inzwischen geändert. Der Import lässt sich nicht mehr rückgängig machen.', 'warning');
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
    addClasses.checked = false;
    classBox.hidden = !plan.unknownClasses.length;
    classBox.querySelector('span').textContent =
      `Fehlende Klassen in den Stammdaten anlegen: ${plan.unknownClasses.join(', ')}`;
    const update = () => {
      const isFull = mode.value === 'full';
      const count = plan.removed.length;
      document.getElementById('import-preview').replaceChildren(
        el('p', {}, `Neu: ${plan.added}, aktualisiert: ${plan.updated}, gelöscht: ${isFull ? count : 0}.`),
        ...(isFull && count
          ? [el('p', { class: 'warning-text' }, `Wird gelöscht: ${plan.removed.join(', ')}`)] : []),
        ...(plan.unknownTeachers.length ? [el('p', { class: 'hint' },
          `Noch nicht unter „Lehrkräfte“: ${plan.unknownTeachers.join(', ')}. Die Kürzel werden trotzdem bei den Lerngruppen gespeichert.`)] : []));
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
