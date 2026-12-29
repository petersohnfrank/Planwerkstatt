/* ===== Leere Datums- und Zeitfelder ohne den Platzhalter „tt.mm.jjjj“ des Browsers. ===== */
UI.addPart({
  setup() {
    // Die Ereignisse kommen hier erst an, wenn die Ansichten ihre Felder schon geändert haben.
    for (const name of ['input', 'change', 'click', 'focusin', 'focusout', 'keyup']) {
      document.addEventListener(name, () => this.markEmptyDates());
    }
  },

  start() {
    this.markEmptyDates();
  }
}, class {
  /** CSS kann ein leeres Datumsfeld nicht erkennen. Halb eingetippte Angaben gelten nicht als leer. */
  markEmptyDates() {
    for (const input of document.querySelectorAll('input[type="date"], input[type="time"]')) {
      input.classList.toggle('is-empty', !input.value && !input.validity.badInput);
    }
  }
});
