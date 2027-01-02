/* ===== Meldungen und Rückfragen. ===== */
UI.addPart({
  setup() {
    this.notices = document.getElementById('notices');
    this.confirmDialog = document.getElementById('confirm-dialog');
  }
}, class {
  /** action: optionaler Button { label, run } in der Meldung. */
  notify(text, type = 'info', action = null) {
    const close = el('button', { class: 'btn', type: 'button', onclick: () => box.remove() }, 'Schließen');
    const box = el('div', { class: `notice notice-${type}` }, el('span', {}, text));
    if (action) box.append(el('button', { class: 'btn', type: 'button', onclick: action.run }, action.label));
    box.append(close);
    // Ein offenes Formular verdeckt die Seite, dann erscheint die Meldung darin.
    const dialog = this.forms.find((form) => form.dialog.open)?.dialog;
    (dialog?.querySelector('[data-notices]') ?? this.notices).replaceChildren(box);
    return box;
  }

  /** Solange der Mauszeiger oder der Fokus auf der Meldung liegt, bleibt sie stehen. */
  hideNoticeLater(box) {
    setTimeout(() => {
      if (box.matches(':hover, :focus-within')) this.hideNoticeLater(box);
      else box.remove();
    }, 10000);
  }

  confirm(title, text, okLabel, cancelLabel = 'Abbrechen') {
    const dialog = this.confirmDialog;
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-text').textContent = text;
    document.getElementById('confirm-ok').textContent = okLabel;
    document.getElementById('confirm-cancel').textContent = cancelLabel;
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise((resolve) => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
    });
  }
});
