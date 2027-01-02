/* ===== Stundenplan: Wochenplan je Klasse, Lehrkraft, Raum oder Aufsichtsbereich. Setzen und Ändern steht in week-edit.js, der zweite Plan in week-panes.js. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.weekSelect = byId('week-select');
    // Kennung der Kalenderwoche, null für alle Wochen.
    this.weekId = null;
    this.weekPlan = null;
    this.weekSelect.addEventListener('change', () => this.showWeek(this.weekSelect.value || null));
    byId('week-prev').addEventListener('click', () => this.stepWeek(-1));
    byId('week-next').addEventListener('click', () => this.stepWeek(1));
    byId('week-all').addEventListener('click', () => this.showWeek(null));

    // Diese Werte gelten nur für den Browser.
    this.rowHeight = { min: 1.5, max: 14, standard: 5.3 };
    const slider = byId('week-row-height');
    const applyHeight = (value) => {
      const height = Math.max(this.rowHeight.min, Math.min(this.rowHeight.max, value));
      slider.value = height;
      this.weekLayout.style.setProperty('--row-height', `${height}rem`);
      return height;
    };
    const setHeight = (value) => ViewSettings.set('rowHeight', applyHeight(value));
    Object.assign(slider, { min: this.rowHeight.min, max: this.rowHeight.max, step: 0.1 });
    slider.addEventListener('input', () => setHeight(Number(slider.value)));
    byId('week-fit').addEventListener('click', () => setHeight(this.getFittingHeight()));
    applyHeight(ViewSettings.getNumber('rowHeight', this.rowHeight));
  }
}, class {
  showWeekView(type, id) {
    this.weekView = { type, id };
    this.renderCourses();
  }

  /** Kurzname der angezeigten Klasse, Lehrkraft, des Raums oder Aufsichtsbereichs. */
  describeWeekView() {
    const { type, id } = this.weekView;
    return type === 'area' ? this.describeArea(id) : this.describeLinks(Courses.RESOURCES[type].key, [id]);
  }

  /* ----- Wochen ----- */

  showWeek(id) {
    this.weekId = id;
    this.renderWeek();
  }

  getTeachingWeeks() {
    return this.store.getSchoolYear().teachingWeeks;
  }

  /** Aus „Alle Wochen“ führt der erste Schritt zur laufenden Woche, außerhalb des Schuljahres zur ersten. */
  stepWeek(step) {
    const weeks = this.getTeachingWeeks();
    const index = weeks.findIndex(({ id }) => id === this.weekId);
    const today = toIsoDate(new Date());
    const next = index < 0 ? weeks.find(({ to }) => to >= today) ?? weeks[0] : weeks[index + step];
    if (next) this.showWeek(next.id);
  }

  renderWeekBar(weeks) {
    const week = weeks.find(({ id }) => id === this.weekId);
    for (const { view, selects } of this.weekPanes) {
      for (const [type, select] of Object.entries(selects)) {
        const { list } = WeekPlan.VIEWS[type];
        const title = { teacher: 'Lehrkraft', class: 'Klasse', room: 'Raum', area: 'Aufsicht' }[type];
        const isShown = view?.type === type;
        select.replaceChildren(el('option', { value: '' }, title),
          ...this.store.sorted(list).map((item) => el('option', { value: item.id }, this.describeOption(list, item))));
        select.value = isShown ? view.id : '';
        select.disabled = select.options.length < 2;
        select.classList.toggle('is-shown', isShown);
      }
    }
    const format = (date) => parseDate(date).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
    this.weekSelect.replaceChildren(el('option', { value: '' }, 'Alle Wochen'), ...weeks.map(({ id, number, from, to }) =>
      el('option', { value: id }, `KW ${number}: ${format(from)}–${format(to)}`)));
    this.weekSelect.value = week?.id ?? '';
    this.weekSelect.disabled = !weeks.length;
    this.weekSelect.title = weeks.length ? '' : 'Einzelne Wochen gibt es, sobald in den Einstellungen das Schuljahr festgelegt ist.';
    document.getElementById('week-prev').disabled = !weeks.length || week === weeks[0];
    document.getElementById('week-next').disabled = !weeks.length || week === weeks.at(-1);
    document.getElementById('week-all').setAttribute('aria-pressed', String(!week));
  }

  /* ----- Raster ----- */

  /** Zeichnet die gezeigten Pläne neu. Fokus und Scrollstand bleiben erhalten. */
  renderWeek() {
    this.cancelWeekDrag();
    const timetable = this.getTimetable();
    if (!timetable) return;
    const weeks = this.getTeachingWeeks();
    const week = weeks.find(({ id }) => id === this.weekId) ?? null;
    if (!week) this.weekId = null;
    this.checkWeekPick();
    this.followWeekPick();
    this.renderWeekBar(weeks);

    const plan = this.weekPlan;
    const isReady = Boolean(this.weekView && plan.slots.length);
    for (const id of ['week-body', 'week-body-2']) document.getElementById(id).hidden = !isReady;
    document.getElementById('week-empty').replaceChildren(...(isReady ? [] : [this.createEmptyState('Der Wochenplan ist noch leer.',
      `Es fehlen in den Stammdaten noch ${plan.slots.length ? 'Klassen, Lehrkräfte, Räume oder Aufsichtsbereiche' : 'Unterrichtszeiten in der Stundentafel'}.`)]));
    const note = document.getElementById('week-note');
    note.hidden = !week;
    note.textContent = week ? `Änderungen gelten für alle Wochen, nicht nur für diese. ${plan.describeValidity(week, this.store.data.timetables)}` : '';
    this.renderHiddenLessons();
    this.updateWeekButtons();
    this.weekLayout.classList.toggle('is-placing', this.isPlacing());
    this.updatePalettePick();
    this.renderConflicts();
    if (!isReady) return;

    const mode = this.getRowMode();
    this.weekLayout.classList.toggle('has-high-breaks', mode !== 'lessons');
    this.weekLayout.classList.toggle('has-high-rows', mode === 'both');
    const { activePane } = this;
    for (const index of this.getShownPanes()) this.withPane(index, () => this.renderWeekGrid(week, mode === 'breaks', index === activePane));
    this.showWeekStatus();
  }

  /** Zeichnet den aktiven Plan, siehe withPane(). Die Buttons zum Wechseln stehen nur im zuletzt benutzten. */
  renderWeekGrid(week, hasFlatLessons, hasJumps) {
    const plan = this.weekPlan;
    const focusKey = this.weekGrid.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
    const { scrollTop, scrollLeft } = this.weekScroll;
    const textScroll = new Map([...this.weekGrid.querySelectorAll('.week-card')]
      .map((card) => [card.dataset.focus, card.firstElementChild.scrollTop]));
    this.weekGrid.classList.toggle('has-flat-lessons', hasFlatLessons);
    this.weekGrid.style.setProperty('--days', plan.days.length);
    // Im Plan eines Aufsichtsbereichs zählen die Pausen, dort sind sie hoch und die Stunden flach.
    this.weekGrid.style.gridTemplateRows = `auto ${plan.rows.map(({ isBreak }) => `var(--${isBreak === hasFlatLessons ? 'row' : 'break'}-height)`).join(' ')}`;
    this.weekGrid.setAttribute('aria-label', `Wochenplan ${this.describeWeekView()}`);
    const cards = plan.getCards(this.weekView, week?.id);
    const supervisions = plan.supervisions.getCards(this.weekView, week?.id);
    const spanned = new Set(cards.flatMap((card) => plan.getSpannedBreaks(card).map((row) => `${card.day}-${row}`)));
    this.weekGrid.replaceChildren(...this.createWeekFrame(week),
      ...plan.days.flatMap((day, index) => [
        ...this.createWeekCells(day, index, spanned), ...cards.filter((card) => card.day === day).map((card) => this.createWeekCard(card, index)),
        ...supervisions.filter((card) => card.day === day).map((card) => this.createSupervisionCard(card, index))
      ]), ...(hasJumps ? [...this.createJumpBar(cards), ...this.createSupervisionJumpBar(supervisions)] : []));
    Object.assign(this.weekScroll, { scrollTop, scrollLeft });
    for (const [key, top] of textScroll) if (top) this.findWeekFocus(key)?.firstElementChild?.scrollTo(0, top);
    if (focusKey) this.findWeekFocus(focusKey)?.focus({ preventScroll: true });
  }

  findWeekFocus(key) {
    return this.weekGrid.querySelector(`[data-focus="${CSS.escape(key)}"]`);
  }

  /** Zeile im CSS-Raster zu einer Zeile der Stundentafel; die erste enthält die Tage. */
  getGridRow(period) {
    return this.weekPlan.rows.findIndex((row) => row.period === period) + 2;
  }

  /** Kopfzeile mit Tagen und Spalte mit Zeiten. */
  createWeekFrame(week) {
    const { days, rows } = this.weekPlan;
    const getDate = (day) => {
      const date = parseDate(week.from);
      return new Date(date.getFullYear(), date.getMonth(), date.getDate() + day - 1);
    };
    return [el('div', { class: 'week-head week-corner' }),
      ...days.map((day, index) => el('div', { class: 'week-head', style: `grid-column: ${index + 2}` }, WEEKDAYS[day - 1],
        ...(week ? [el('small', {}, getDate(day).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }))] : []))),
      ...rows.map(({ period, isBreak }, index) => el('div', {
        class: `week-time${isBreak ? ' is-break' : ''}`, style: `grid-row: ${index + 2}`, title: [period.name, period.start && `${period.start}–${period.end}`].filter(Boolean).join(', ')
      }, !isBreak && /^\d+$/.test(period.short) ? `${period.short}.` : period.short, ...(period.start && !isBreak ? [el('small', {}, period.start.replace(/^0/, ''))] : [])))];
  }

  /** spanned: Pausen mitten in einer Stunde als "Tag-Zeile"; sie liegen über der Karte. */
  createWeekCells(day, dayIndex, spanned) {
    const plan = this.weekPlan;
    const { type, id } = this.weekView;
    const area = type === 'area' && this.store.find('supervisionAreas', id);
    return plan.rows.map(({ period, isBreak }, index) => {
      const isLocked = plan.isLocked(type, id, day, period.id);
      const slot = plan.slotIndexes.get(period.id);
      const isFirst = dayIndex === 0 && index === plan.rows.findIndex((row) => row.isBreak === Boolean(area));
      const short = area ? this.describeShortStaff(area, day, period.id) : '';
      const text = isLocked ? 'gesperrt' : short;
      return el('button', {
        class: `week-cell${isBreak ? ' is-break' : ''}${isLocked ? ' is-locked' : ''}${short ? ' is-short' : ''}${spanned.has(`${day}-${index}`) ? ' is-spanned' : ''}`, 'data-day': day, 'data-row': index,
        style: `grid-column: ${dayIndex + 2}; grid-row: ${index + 2}`,
        type: 'button', 'data-slot': slot, 'data-focus': `cell-${day}-${index}`, tabindex: isFirst ? 0 : -1,
        'aria-label': [WEEKDAYS[day - 1], isBreak ? `Pause ${period.short}` : period.short, text.replace('⚠ ', '')].filter(Boolean).join(', ')
      }, text);
    });
  }

  /** Eine Stunde im Plan. Stunden zur selben Zeit stehen nebeneinander. */
  createWeekCard({ lesson, course, day, start, end, lane, lanes }, dayIndex) {
    const plan = this.weekPlan;
    const conflicts = plan.getLessonConflicts(lesson);
    const isMate = this.isWeekMate({ lessonId: lesson.id, courseId: course.id });
    const subject = this.describeLinks('subjectId', [course.subjectId].filter(Boolean)) || 'Ohne Fach';
    const details = Object.entries(Courses.RESOURCES).filter(([type, { key }]) => type !== this.weekView.type || course[key].length > 1)
      .map(([, { key }]) => this.describeLinks(key, course[key])).filter(Boolean);
    const cycle = course.cycleId && this.describeCycle(course.cycleId);
    const block = course.blockId && `Block ${this.getBlockName(plan.timetable.id, course)}`;
    const isPicked = this.weekPick?.lessonId === lesson.id && this.weekPick.courseId === course.id;
    const reason = conflicts.length ? `Konflikt: ${conflicts.join('; ')}` : '';
    // Der Text steht vor der ersten Pause, sonst läge ein Teil darunter.
    const [firstBreak] = plan.getSpannedBreaks({ start, end });
    const textRows = firstBreak && firstBreak - plan.rows.findIndex(({ period }) => period === plan.slots[start]);
    return el('div', {
      class: `week-card${textRows ? ' has-breaks' : ''}${isPicked ? ' is-picked' : ''}${isMate ? ' is-mate' : ''}${reason ? ' has-conflict' : ''}`, role: 'button', tabindex: 0,
      'aria-pressed': String(isPicked), 'data-lesson': lesson.id, 'data-course': course.id, 'data-focus': `card-${lesson.id}-${course.id}-${start}`,
      'aria-label': [subject, ...details, cycle, block, WEEKDAYS[day - 1], plan.describePeriods(lesson.periodIds), reason, isMate && 'stößt mit der Auswahl zusammen'].filter(Boolean).join(', '),
      title: [reason, block, 'Doppelklick: UV bearbeiten'].filter(Boolean).join('\n'),
      style: `--hue: ${SubjectColors.getHue(this.store.sorted('subjects'), course.subjectId)};${textRows ? ` --text-rows: ${textRows};` : ''} grid-column: ${dayIndex + 2};`
        + ` grid-row: ${this.getGridRow(plan.slots[start])} / ${this.getGridRow(plan.slots[end]) + 1};`
        + ` width: calc(${100 / lanes}% - 2px); margin-left: calc(${100 * lane / lanes}% + 1px)`
    }, el('div', { class: 'week-card-text' },
      ...(reason ? [el('span', { class: 'week-warning' }, '⚠ ')] : []), el('strong', {}, subject),
      ...(cycle ? [' ', el('span', { class: 'week-cycle' }, cycle)] : []), el('div', {}, details.join(' · '))),
    el('div', { class: 'week-grip', 'data-grip': true }));
  }

  describeCycle(cycleId) {
    const cycle = this.store.find('cycles', cycleId);
    return cycle ? cycle.short || cycle.name : 'fehlende Periode';
  }

  /** Steht dieser Eintrag im Konflikt mit dem ausgewählten? */
  isWeekMate({ lessonId, courseId, supervisionId }) {
    const other = this.getPickClash()?.other;
    return Boolean(other) && (supervisionId ? other.supervisionId === supervisionId
      : other.lessonId === lessonId && (lessonId !== this.weekPick.lessonId || other.courseId === courseId));
  }

  /** Dezente Buttons an der gewählten Stunde: Wechsel zum Plan ihrer Klasse, Lehrkraft oder ihres Raums. */
  createJumpBar(cards) {
    const { courseId, lessonId } = this.weekPick ?? {};
    const card = cards.find(({ lesson, course }) => lesson.id === lessonId && course.id === courseId);
    if (!card) return [];
    return this.createJumpGroup(card.day, this.weekPlan.slots[card.start], ['teacher', 'class', 'room'].map((type) => {
      const { key, title, list } = Courses.RESOURCES[type];
      const ids = card.course[key].filter((id) => this.store.find(list, id));
      return { type, title, ids, describe: (id) => this.describeLinks(key, [id]) };
    }));
  }

  /** An einer gewählten Aufsicht: Wechsel zwischen den Plänen ihrer Lehrkräfte und ihres Bereichs. */
  createSupervisionJumpBar(cards) {
    const card = cards.find(({ supervision }) => supervision.id === this.weekPick?.supervisionId);
    if (!card) return [];
    const { areaId, teacherIds } = card.supervision;
    return this.createJumpGroup(card.day, this.weekPlan.rows.find(({ period }) => period.id === card.periodId).period, [
      { type: 'teacher', title: 'Lehrkräfte', ids: teacherIds.filter((id) => this.store.find('teachers', id)), describe: (id) => this.describeLinks('teacherIds', [id]) },
      { type: 'area', title: 'Aufsichtsbereiche', ids: [areaId].filter((id) => this.store.find('supervisionAreas', id)), describe: (id) => this.describeArea(id) }
    ]);
  }

  /** items: [{ type, title, ids, describe }], ids nur mit vorhandenen Stammdaten, denn Gelöschtes hat keinen Plan. */
  createJumpGroup(day, period, items) {
    const { days } = this.weekPlan;
    const dayIndex = days.indexOf(day);
    return [el('div', {
      class: 'week-jump', role: 'group', 'aria-label': 'Plan wechseln',
      style: `grid-column: ${dayIndex + 2}; grid-row: ${this.getGridRow(period)}; justify-self: ${dayIndex < days.length / 2 ? 'start' : 'end'}`
    }, ...items.map(({ type, title, ids, describe }) => {
      const isShown = this.weekView.type === type;
      // Im gezeigten Plan führt jeder Klick zum nächsten Wert.
      const next = ids[(isShown ? ids.indexOf(this.weekView.id) + 1 : 0) % ids.length];
      const shown = isShown ? this.weekView.id : ids[0];
      return el('button', {
        type: 'button', 'data-focus': `jump-${type}`, 'aria-pressed': String(isShown), disabled: !ids.length,
        title: ids.length ? `Plan von ${describe(next)} zeigen` : `${title}: keine Angabe`,
        'aria-label': ids.length ? `Plan von ${describe(next)} zeigen` : `${title}: keine Angabe`,
        onclick: () => this.showWeekView(type, next)
      }, ids.length ? describe(shown) + (ids.length > 1 ? ` +${ids.length - 1}` : '') : '–');
    }))];
  }

  /* ----- Größen ----- */

  /** Zeilenhöhe in rem, bei der alle Zeiten ohne Scrollen zu sehen sind. */
  getFittingHeight() {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const [{ grid, scroll }] = this.weekPanes;
    const style = getComputedStyle(grid);
    const { rows } = this.weekPlan;
    const hasFlatLessons = this.getRowMode() === 'breaks';
    const high = rows.filter(({ isBreak }) => isBreak === hasFlatLessons).length || 1;
    const flat = (rows.length - high) * parseFloat(style.getPropertyValue('--break-height'));
    const head = grid.firstElementChild.offsetHeight;
    // Auf breiten Fenstern füllt der Plan die Box. Auf schmalen gilt eine größte Höhe und der untere Fensterrand, wenn die Seite ganz oben steht.
    const top = scroll.getBoundingClientRect().top + window.scrollY;
    const maxHeight = parseFloat(getComputedStyle(scroll).maxHeight);
    const limit = Number.isNaN(maxHeight) ? scroll.offsetHeight : Math.min(maxHeight, Math.max(18 * rem, window.innerHeight - top - 7 * rem));
    // Rahmen und untere Leiste zählen nicht zur Höhe der Zeilen.
    const free = limit - head - (scroll.offsetHeight - scroll.clientHeight) - 2;
    return Math.floor((free / rem - flat) / high * 10) / 10;
  }
});
