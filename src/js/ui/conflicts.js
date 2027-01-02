/* ===== Stundenplan: Übersicht der Konflikte und der unbesetzten Aufsichten in der linken Box. ===== */
UI.addPart({
  setup() {
    this.clashList = document.getElementById('clash-list');
    this.gapList = document.getElementById('gap-list');
    // Zuletzt in der Übersicht geöffneter Konflikt und geöffnete Pause.
    this.clashKey = '';
    this.gapKey = '';
    this.clashList.addEventListener('click', ({ target }) => {
      const key = target.closest('button')?.dataset.key;
      const clash = key && this.weekPlan.getClashes().find((item) => item.key === key);
      if (clash) this.openClash(clash);
    });
    this.gapList.addEventListener('click', ({ target }) => {
      const key = target.closest('button')?.dataset.key;
      const gap = key && Conflicts.listGaps(this.weekPlan).find((item) => item.key === key);
      if (gap) this.openGap(gap);
    });
  }
}, class {
  /** Die Zahl im Menüband zählt nur Konflikte, keine unbesetzten Aufsichten. */
  renderConflicts() {
    const clashes = this.getTimetable() ? this.weekPlan.getClashes() : [];
    const label = clashes.length ? `Konflikte (${clashes.length})` : 'Konflikte';
    for (const id of ['toggle-conflicts', 'tab-conflicts']) {
      const button = document.getElementById(id);
      button.querySelector('span').textContent = label;
      button.classList.toggle('has-conflicts', clashes.length > 0);
    }
    if (!this.getTimetable() || !this.isSideShown('palette', 'conflicts')) return;
    document.getElementById('clash-hint').textContent = clashes.length ? 'Anklicken zeigt die Stelle im Plan und markiert die Einträge.' : 'Dieser Plan hat keine Konflikte.';
    this.fillOverview(this.clashList, clashes, this.getPickClash()?.clash.key);
    const gaps = Conflicts.listGaps(this.weekPlan).map((gap) => ({ ...gap, text: this.describeArea(gap.area.id), detail: this.describeStaff(gap.staff) }));
    document.getElementById('gap-title').textContent = gaps.length ? `Unbesetzte Aufsichten (${gaps.length})` : 'Unbesetzte Aufsichten';
    document.getElementById('gap-hint').textContent = gaps.length ? 'Anklicken zeigt die Pause im Plan des Aufsichtsbereichs.'
      : this.store.data.supervisionAreas.length ? 'Alle eingetragenen und benötigten Aufsichten sind besetzt.' : 'In den Stammdaten stehen noch keine Aufsichtsbereiche.';
    // Markiert nur, solange der erste Plan diesen Bereich zeigt.
    const [{ view }] = this.weekPanes;
    const isShown = !this.weekPick && gaps.some(({ key, area }) => key === this.gapKey && view.type === 'area' && view.id === area.id);
    this.fillOverview(this.gapList, gaps, isShown ? this.gapKey : '');
  }

  /** items: [{ key, day, time, text, detail }] in der Reihenfolge der Anzeige, je Tag eine Überschrift. */
  fillOverview(box, items, currentKey) {
    const signature = JSON.stringify(items.map(({ key, day, time, text, detail }) => [key, day, time, text, detail]));
    // Nur bei neuem Inhalt ersetzen, sonst gehen Fokus und Scrollstand verloren.
    if (box.dataset.signature !== signature) {
      box.dataset.signature = signature;
      const focusKey = box.contains(document.activeElement) ? document.activeElement.dataset.key : null;
      box.replaceChildren(...[...Map.groupBy(items, ({ day }) => day)].flatMap(([day, group]) => [
        el('h4', {}, WEEKDAYS[day - 1]),
        el('ul', {}, ...group.map(({ key, time, text, detail }) => el('li', {}, el('button', { type: 'button', 'data-key': key },
          el('span', { class: 'overview-time' }, `${time.includes('/') ? 'Pause' : 'Std.'} ${time}`), ' ', el('strong', {}, text), ' ', el('span', { class: 'overview-detail' }, detail)))))
      ]));
      if (focusKey) ([...box.querySelectorAll('button')].find(({ dataset }) => dataset.key === focusKey) ?? box.querySelector('button'))?.focus({ preventScroll: true });
    }
    for (const button of box.querySelectorAll('button')) {
      if (button.dataset.key === currentKey) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
  }

  /** Zeigt den Konflikt im ersten Plan; stoßen zwei Einträge zusammen, zeigt der zweite Plan den anderen. Der Fokus bleibt in der Liste. */
  openClash(clash) {
    const { first, second, view } = clash;
    const plan = this.weekPlan;
    const isInWeek = ({ supervisionId, courseId }) => plan.isInWeek(plan.supervisions.find(supervisionId) ?? plan.findCourse(courseId), this.weekId);
    if (this.weekId && ![first, second].filter(Boolean).every(isInWeek)) this.weekId = null;
    this.clashKey = clash.key;
    this.setPane(0);
    this.weekView = { ...view };
    this.followKey = '';
    this.weekPick = { ...first };
    this.pickPane = 0;
    if (second && this.followBox.checked) this.showSide('courses', 'plan');
    else this.renderCourses();
    if (first.supervisionId) this.pickSupervision(first.supervisionId);
    else this.pickLesson(first.courseId, first.lessonId);
    // Auch seitlich; zuletzt der erste Plan, damit er in schmalen Fenstern zu sehen ist.
    if (this.hasTwoPlans()) this.weekPanes[1].grid.querySelector('.is-mate')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    this.weekGrid.querySelector('.week-card.is-picked')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /** Springt zur Pause im Plan des Aufsichtsbereichs. */
  openGap({ key, area, day, row, time }) {
    const { id: periodId } = this.weekPlan.rows[row].period;
    if (this.weekId && !this.weekPlan.supervisions.getStaff(area, day, periodId, this.weekId).isShort) this.weekId = null;
    this.gapKey = key;
    this.setPane(0);
    this.weekPick = null;
    this.showWeekView('area', area.id);
    const cell = this.findWeekFocus(`cell-${day}-${row}`);
    cell?.focus({ preventScroll: true });
    cell?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    document.getElementById('week-status').textContent = `${this.describeArea(area.id)}, ${WEEKDAYS[day - 1]} ${time}: links unter „Auswahl“ Lehrkräfte wählen und auf diese Pause setzen.`;
  }
});
