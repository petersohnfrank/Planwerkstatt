/* ===== Stundenplan: Wochenplan je Klasse, Lehrkraft, Raum oder Aufsichtsbereich. Setzen und Ändern steht in week-edit.js. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.weekLayout = byId('week-layout');
    this.weekScroll = byId('week-scroll');
    this.weekGrid = byId('week-grid');
    this.weekSelect = byId('week-select');
    // Angezeigter Plan als { type, id }, siehe WeekPlan.VIEWS; null, solange es keine Stammdaten gibt.
    this.weekView = null;
    // Kennung der Kalenderwoche, null für alle Wochen.
    this.weekId = null;
    this.weekPlan = null;
    this.viewSelects = Object.fromEntries(Object.keys(WeekPlan.VIEWS).map((type) => [type, byId(`week-view-${type}`)]));
    for (const [type, select] of Object.entries(this.viewSelects)) {
      select.addEventListener('change', () => {
        if (select.value) this.showWeekView(type, select.value);
        else this.renderWeek();
      });
    }
    this.weekSelect.addEventListener('change', () => this.showWeek(this.weekSelect.value || null));
    byId('week-prev').addEventListener('click', () => this.stepWeek(-1));
    byId('week-next').addEventListener('click', () => this.stepWeek(1));
    byId('week-all').addEventListener('click', () => this.showWeek(null));

    // Diese Werte gelten nur für den Browser.
    this.rowHeight = { min: 1.5, max: 12, standard: 4 };
    // Breite der Boxen neben dem Plan in Prozent.
    this.sideBoxes = {
      paletteWidth: { name: 'palette', split: byId('palette-split'), property: '--palette-width', min: 10, max: 40, standard: 16 },
      courseWidth: { name: 'courses', split: byId('week-split'), property: '--course-width', min: 20, max: 75, standard: 38 }
    };
    const slider = byId('week-row-height');
    const applyHeight = (value) => {
      const height = Math.max(this.rowHeight.min, Math.min(this.rowHeight.max, value));
      slider.value = height;
      this.weekGrid.style.setProperty('--row-height', `${height}rem`);
      return height;
    };
    const setHeight = (value) => ViewSettings.set('rowHeight', applyHeight(value));
    Object.assign(slider, { min: this.rowHeight.min, max: this.rowHeight.max, step: 0.1 });
    slider.addEventListener('input', () => setHeight(Number(slider.value)));
    byId('week-fit').addEventListener('click', () => setHeight(this.getFittingHeight()));
    applyHeight(ViewSettings.getNumber('rowHeight', this.rowHeight));
    for (const [key, box] of Object.entries(this.sideBoxes)) this.setBoxWidth(key, ViewSettings.getNumber(key, box));
    for (const name of ['palette', 'courses']) {
      byId(`toggle-${name}`).addEventListener('click', () => {
        ViewSettings.set(`${name}Hidden`, this.weekLayout.classList.contains(`no-${name}`) ? 0 : 1);
        this.applySideBoxes();
      });
    }
  }
}, class {
  /** Ein Plan gehört immer zu einer Klasse, einer Lehrkraft, einem Raum oder einem Aufsichtsbereich; ohne gültige Wahl zur ersten Klasse. */
  checkWeekView() {
    const { type, id } = this.weekView ?? {};
    if (type && this.store.find(WeekPlan.VIEWS[type].list, id)) return;
    this.weekView = null;
    for (const [key, { list }] of Object.entries(WeekPlan.VIEWS)) {
      const [first] = this.store.sorted(list);
      if (first) {
        this.weekView = { type: key, id: first.id };
        return;
      }
    }
  }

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
    for (const [type, select] of Object.entries(this.viewSelects)) {
      const { title, list } = WeekPlan.VIEWS[type];
      const isShown = this.weekView?.type === type;
      select.replaceChildren(el('option', { value: '' }, title),
        ...this.store.sorted(list).map((item) => el('option', { value: item.id }, this.describeOption(list, item))));
      select.value = isShown ? this.weekView.id : '';
      select.disabled = select.options.length < 2;
      select.classList.toggle('is-shown', isShown);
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

  /** Zeichnet das Raster neu. Fokus und Scrollstand bleiben erhalten. */
  renderWeek() {
    this.cancelWeekDrag();
    const timetable = this.getTimetable();
    if (!timetable) return;
    const weeks = this.getTeachingWeeks();
    const week = weeks.find(({ id }) => id === this.weekId) ?? null;
    if (!week) this.weekId = null;
    this.checkWeekPick();
    this.renderWeekBar(weeks);

    const plan = this.weekPlan;
    const isReady = Boolean(this.weekView && plan.slots.length);
    document.getElementById('week-body').hidden = !isReady;
    document.getElementById('week-empty').replaceChildren(...(isReady ? [] : [this.createEmptyState('Der Wochenplan ist noch leer.',
      `Es fehlen in den Stammdaten noch ${plan.slots.length ? 'Klassen, Lehrkräfte, Räume oder Aufsichtsbereiche' : 'Unterrichtszeiten in der Stundentafel'}.`)]));
    const note = document.getElementById('week-note');
    note.hidden = !week;
    note.textContent = week ? `Änderungen gelten für alle Wochen, nicht nur für diese. ${plan.describeValidity(week, this.store.data.timetables)}` : '';
    this.renderHiddenLessons();
    this.updateWeekButtons();
    this.weekLayout.classList.toggle('is-placing', this.isPlacing());
    this.updatePalettePick();
    if (!isReady) return;

    const focusKey = this.weekGrid.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
    const { scrollTop, scrollLeft } = this.weekScroll;
    const textScroll = new Map([...this.weekGrid.querySelectorAll('.week-card')]
      .map((card) => [card.dataset.focus, card.firstElementChild.scrollTop]));
    this.weekGrid.style.setProperty('--days', plan.days.length);
    // Im Plan eines Aufsichtsbereichs zählen die Pausen, dort sind sie hoch und die Stunden flach.
    const isAreaPlan = this.weekView.type === 'area';
    this.weekLayout.classList.toggle('is-area', isAreaPlan);
    this.weekGrid.style.gridTemplateRows = `auto ${plan.rows.map(({ isBreak }) => `var(--${isBreak === isAreaPlan ? 'row' : 'break'}-height)`).join(' ')}`;
    this.weekGrid.setAttribute('aria-label', `Wochenplan ${this.describeWeekView()}`);
    const cards = plan.getCards(this.weekView, week?.id);
    const supervisions = plan.supervisions.getCards(this.weekView, week?.id);
    this.weekGrid.replaceChildren(...this.createWeekFrame(week),
      ...plan.days.flatMap((day, index) => [
        ...this.createWeekCells(day, index), ...cards.filter((card) => card.day === day).map((card) => this.createWeekCard(card, index)),
        ...supervisions.filter((card) => card.day === day).map((card) => this.createSupervisionCard(card, index))
      ]), ...this.createJumpBar(cards), ...this.createSupervisionJumpBar(supervisions));
    Object.assign(this.weekScroll, { scrollTop, scrollLeft });
    for (const [key, top] of textScroll) if (top) this.findWeekFocus(key)?.firstElementChild?.scrollTo(0, top);
    if (focusKey) this.findWeekFocus(focusKey)?.focus({ preventScroll: true });
    this.showWeekStatus();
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
      }, period.short, ...(period.start && !isBreak ? [el('small', {}, period.start)] : [])))];
  }

  createWeekCells(day, dayIndex) {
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
        class: `week-cell${isBreak ? ' is-break' : ''}${isLocked ? ' is-locked' : ''}${short ? ' is-short' : ''}`, 'data-day': day, 'data-row': index,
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
    const subject = this.describeLinks('subjectId', [course.subjectId].filter(Boolean)) || 'Ohne Fach';
    const details = Object.entries(Courses.RESOURCES).filter(([type, { key }]) => type !== this.weekView.type || course[key].length > 1)
      .map(([, { key }]) => this.describeLinks(key, course[key])).filter(Boolean);
    const cycle = course.cycleId && this.describeCycle(course.cycleId);
    const block = course.blockId && `Block ${this.getBlockName(plan.timetable.id, course)}`;
    const isPicked = this.weekPick?.lessonId === lesson.id && this.weekPick.courseId === course.id;
    const subjectIndex = this.store.sorted('subjects').findIndex(({ id }) => id === course.subjectId);
    const reason = conflicts.length ? `Konflikt: ${conflicts.join('; ')}` : '';
    return el('div', {
      class: `week-card${isPicked ? ' is-picked' : ''}${reason ? ' has-conflict' : ''}`, role: 'button', tabindex: 0,
      'aria-pressed': String(isPicked), 'data-lesson': lesson.id, 'data-course': course.id, 'data-focus': `card-${lesson.id}-${course.id}-${start}`,
      'aria-label': [subject, ...details, cycle, block, WEEKDAYS[day - 1], plan.describePeriods(lesson.periodIds), reason].filter(Boolean).join(', '),
      title: [reason, block, 'Doppelklick: UV bearbeiten'].filter(Boolean).join('\n'),
      // Der goldene Winkel gibt benachbarten Fächern deutlich verschiedene Farbtöne.
      style: `--hue: ${Math.round((subjectIndex + 1) * 137.5) % 360}; grid-column: ${dayIndex + 2};`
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

  /** Dezente Buttons an der gewählten Stunde: Wechsel zum Plan ihrer Klasse, Lehrkraft oder ihres Raums. */
  createJumpBar(cards) {
    const { courseId, lessonId } = this.weekPick ?? {};
    const card = cards.find(({ lesson, course }) => lesson.id === lessonId && course.id === courseId);
    if (!card) return [];
    return this.createJumpGroup(card.day, this.weekPlan.slots[card.start], Object.entries(Courses.RESOURCES).map(([type, { key, title, list }]) => {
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
    const style = getComputedStyle(this.weekGrid);
    const { rows } = this.weekPlan;
    const high = rows.filter(({ isBreak }) => isBreak === (this.weekView.type === 'area')).length || 1;
    const flat = (rows.length - high) * parseFloat(style.getPropertyValue('--break-height'));
    const head = this.weekGrid.firstElementChild.offsetHeight;
    // Bis zum unteren Fensterrand, wenn die Seite ganz oben steht; darunter bleibt Platz für Status und Zeilenhöhe.
    const top = this.weekScroll.getBoundingClientRect().top + window.scrollY;
    const limit = Math.min(parseFloat(getComputedStyle(this.weekScroll).maxHeight), Math.max(18 * rem, window.innerHeight - top - 7 * rem));
    const free = limit - head - 4;
    return Math.floor((free / rem - flat) / high * 10) / 10;
  }

  /** Setzt die Breite einer Box neben dem Plan; für den Plan bleibt immer mindestens ein Viertel. */
  setBoxWidth(key, value) {
    const MIN_PLAN = 25;
    const { split, property, min, max } = this.sideBoxes[key];
    const others = Object.entries(this.sideBoxes).filter(([other, { name }]) => other !== key && !this.weekLayout.classList.contains(`no-${name}`))
      .reduce((sum, [, box]) => sum + Number(box.split.getAttribute('aria-valuenow')), 0);
    const width = Math.round(Math.max(min, Math.min(max, 100 - MIN_PLAN - others, value)) * 10) / 10;
    this.weekLayout.style.setProperty(property, `${width}%`);
    split.setAttribute('aria-valuenow', Math.round(width));
    return width;
  }

  /** In schmalen Fenstern stünde die Auswahl über dem Plan, dort ist sie zunächst ausgeblendet. */
  applySideBoxes() {
    const isNarrow = window.matchMedia('(max-width: 1000px)').matches;
    for (const [name, standard] of [['palette', isNarrow ? 1 : 0], ['courses', 0]]) {
      const isHidden = ViewSettings.getNumber(`${name}Hidden`, { min: 0, max: 1, standard }) === 1;
      this.weekLayout.classList.toggle(`no-${name}`, isHidden);
      document.getElementById(`toggle-${name}`).setAttribute('aria-pressed', String(!isHidden));
    }
    // Zuerst gibt die UV-Box nach, damit die eingeblendeten Boxen den Plan nicht verdrängen.
    for (const key of ['courseWidth', 'paletteWidth']) this.setBoxWidth(key, ViewSettings.getNumber(key, this.sideBoxes[key]));
  }
});
