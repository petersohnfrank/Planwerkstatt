/* ===== Stundenplan: zwei Pläne nebeneinander und die Boxen links und rechts. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.weekLayout = byId('week-layout');
    // Der zweite Plan steht in der rechten Box. Woche, Auswahl und Daten gelten für beide.
    // view: angezeigter Plan als { type, id }, siehe WeekPlan.VIEWS; null, solange es keine Stammdaten gibt.
    this.weekPanes = ['', '-2'].map((suffix) => ({
      view: null, box: byId(`week-pane${suffix}`), scroll: byId(`week-scroll${suffix}`), grid: byId(`week-grid${suffix}`), syncedTop: null,
      selects: Object.fromEntries(Object.keys(WeekPlan.VIEWS).map((type) => [type, byId(`week-view-${type}${suffix}`)]))
    }));
    // Zuletzt benutzter Plan. weekView, weekGrid und weekScroll gehören immer zu ihm.
    this.activePane = 0;
    // Plan, in dem die Auswahl getroffen wurde.
    this.pickPane = 0;
    for (const [index, { scroll, selects }] of this.weekPanes.entries()) {
      // Wochenauswahl und Zeilenhöhe gelten für beide Pläne und machen keinen zum aktiven.
      for (const area of [scroll, selects.class.parentElement]) {
        // In der Einfangphase, damit alle weiteren Ereignisse schon den richtigen Plan vorfinden.
        for (const name of ['pointerdown', 'click', 'focusin']) area.addEventListener(name, () => this.setPane(index), true);
      }
      scroll.addEventListener('scroll', () => this.syncScroll(index), { passive: true });
      for (const [type, select] of Object.entries(selects)) {
        select.addEventListener('change', () => {
          this.setPane(index);
          if (select.value) this.showWeekView(type, select.value);
          else this.renderWeek();
        });
      }
    }
    const observer = new ResizeObserver(() => this.alignPanes());
    for (const area of [byId('week-pane'), byId('course-area'), ...document.querySelectorAll('#week-layout :is(.box-head, .box-foot)')]) observer.observe(area);

    // Der zweite Plan folgt der Auswahl im ersten. followKey merkt, wofür er zuletzt gewechselt hat.
    this.followBox = byId('week-follow');
    this.followKey = '';
    this.followBox.checked = ViewSettings.getNumber('followsPick', { min: 0, max: 1, standard: 1 }) === 1;
    this.followBox.addEventListener('change', () => {
      ViewSettings.set('followsPick', this.followBox.checked ? 1 : 0);
      this.followKey = '';
    });

    // Breite der Boxen neben dem Plan in Prozent, gilt nur für den Browser. Für den zweiten Plan ist sie eigens gespeichert.
    this.sideBoxes = {
      paletteWidth: { name: 'palette', split: byId('palette-split'), property: '--palette-width', min: 10, max: 40, standard: 16 },
      courseWidth: { name: 'courses', split: byId('week-split'), property: '--course-width', min: 20, max: 75, standard: 32 }
    };
    // Jede Box zeigt einen von zwei Inhalten.
    this.sideTabs = { palette: 'palette', courses: ViewSettings.getNumber('secondPlan', { min: 0, max: 1, standard: 0 }) ? 'plan' : 'courses' };
    this.sideContents = {
      palette: { palette: byId('palette-box'), conflicts: byId('conflict-box') },
      courses: { courses: byId('course-box'), plan: this.weekPanes[1].box }
    };
    for (const [box, contents] of Object.entries(this.sideContents)) {
      for (const tab of Object.keys(contents)) {
        byId(`tab-${tab}`).addEventListener('click', () => this.showSide(box, tab));
      }
    }
    for (const [id, box] of [['toggle-left', 'palette'], ['toggle-right', 'courses']]) {
      byId(id).addEventListener('click', () => this.showSide(box, this.isBoxShown(box) ? null : this.sideTabs[box]));
    }
    byId('open-conflicts').addEventListener('click', () => this.showSide('palette', 'conflicts'));
    byId('toggle-plan').addEventListener('click', () => this.showSide('courses', this.hasTwoPlans() ? 'courses' : 'plan'));
    for (const key of Object.keys(this.sideBoxes)) this.setBoxWidth(key, this.getBoxWidth(key));
  }
}, class {
  /* ----- Aktiver Plan ----- */

  get weekView() {
    return this.weekPanes[this.activePane].view;
  }

  set weekView(view) {
    this.weekPanes[this.activePane].view = view;
  }

  get weekGrid() {
    return this.weekPanes[this.activePane].grid;
  }

  get weekScroll() {
    return this.weekPanes[this.activePane].scroll;
  }

  hasTwoPlans() {
    return this.isSideShown('courses', 'plan');
  }

  getShownPanes() {
    return this.hasTwoPlans() ? [0, 1] : [0];
  }

  /** Ohne Neuzeichnen, damit ein begonnener Klick oder Zug sein Ziel behält. */
  setPane(index) {
    if (index === this.activePane) return;
    this.activePane = index;
    this.updatePanes();
    this.updateMergeButton();
    if (this.weekView && this.weekPlan?.slots.length) this.showWeekStatus();
  }

  /** Führt action so aus, als wäre dieser Plan der aktive. */
  withPane(index, action) {
    const before = this.activePane;
    this.activePane = index;
    try {
      return action();
    } finally {
      this.activePane = before;
    }
  }

  updatePanes() {
    for (const [index, { box }] of this.weekPanes.entries()) box.classList.toggle('is-active', index === this.activePane);
  }

  /** Jeder Plan gehört zu einer Klasse, einer Lehrkraft, einem Raum oder einem Aufsichtsbereich. Ohne gültige Wahl zeigt der zweite möglichst eine andere Art. */
  checkWeekView() {
    const isValid = (view) => Boolean(view && this.store.find(WeekPlan.VIEWS[view.type].list, view.id));
    const defaults = Object.entries(WeekPlan.VIEWS).flatMap(([type, { list }]) => this.store.sorted(list).slice(0, 1).map(({ id }) => ({ type, id })));
    const [first, second] = this.weekPanes;
    if (!isValid(first.view)) first.view = defaults[0] ?? null;
    if (!isValid(second.view)) second.view = defaults.find(({ type }) => type !== first.view.type) ?? first.view;
  }

  /* ----- Gleiche Höhe ----- */

  /** Welche Zeilen hoch sind: "lessons", im Plan eines Aufsichtsbereichs "breaks"; steht er neben einem anderen Plan, sind es beide. */
  getRowMode() {
    const areas = this.getShownPanes().map((index) => this.weekPanes[index].view?.type === 'area');
    return areas.every(Boolean) ? 'breaks' : areas.some(Boolean) ? 'both' : 'lessons';
  }

  syncScroll(index) {
    const pane = this.weekPanes[index];
    // Diese Bewegung kam vom anderen Plan.
    if (pane.syncedTop === pane.scroll.scrollTop) {
      pane.syncedTop = null;
      return;
    }
    pane.syncedTop = null;
    const other = this.weekPanes[1 - index];
    if (!this.hasTwoPlans() || other.scroll.scrollTop === pane.scroll.scrollTop) return;
    other.scroll.scrollTop = pane.scroll.scrollTop;
    other.syncedTop = other.scroll.scrollTop;
  }

  /** Beide Raster beginnen auf gleicher Höhe und sind gleich hoch, auch wenn über oder unter einem mehr steht. */
  alignPanes() {
    const [first, second] = this.weekPanes.map(({ scroll }) => scroll);
    first.style.marginTop = second.style.marginTop = second.style.flex = '';
    if (!this.hasTwoPlans()) return;
    const [a, b] = [first, second].map((scroll) => scroll.getBoundingClientRect());
    // In schmalen Fenstern stehen die Pläne untereinander.
    if (!a.width || !b.width || b.left < a.right) return;
    if (a.top < b.top) first.style.marginTop = `${b.top - a.top}px`;
    else second.style.marginTop = `${a.top - b.top}px`;
    second.style.flex = `0 0 ${first.offsetHeight}px`;
    second.scrollTop = first.scrollTop;
  }

  /* ----- Zweiter Plan folgt der Auswahl im ersten ----- */

  /** Gewählte Stunde oder Aufsicht als { view-Art: Kennungen }, damit sich passende Pläne finden lassen. */
  getEntryViews({ supervisionId, courseId } = {}) {
    const supervision = this.weekPlan.supervisions.find(supervisionId);
    if (supervision) return { area: [supervision.areaId], teacher: supervision.teacherIds };
    const course = this.weekPlan.findCourse(courseId);
    return course ? Object.fromEntries(Object.entries(Courses.RESOURCES).map(([type, { key }]) => [type, course[key]])) : {};
  }

  /** Konflikt der Auswahl und der andere beteiligte Eintrag: { clash, other } oder null. Der zuletzt in der Übersicht geöffnete geht vor. */
  getPickClash() {
    const pick = this.weekPick;
    if (!pick?.lessonId && !pick?.supervisionId) return null;
    // Eine Stunde gehört im Block zu mehreren UVs; der Konflikt betrifft sie als Ganzes.
    const isPicked = (entry) => Boolean(entry) && (entry.supervisionId ? entry.supervisionId === pick.supervisionId : entry.lessonId === pick.lessonId);
    const found = this.weekPlan.getClashes().filter(({ first, second }) => isPicked(first) || isPicked(second));
    const clash = found.find(({ key }) => key === this.clashKey) ?? found.find(({ second }) => second) ?? found[0];
    if (!clash) return null;
    const { first, second } = clash;
    // Innerhalb eines Blocks unterscheiden sich die Einträge nur durch die UV.
    if (second && first.lessonId && first.lessonId === second.lessonId) {
      return { clash, other: [first, second].some(({ courseId }) => courseId === pick.courseId) ? [first, second].find(({ courseId }) => courseId !== pick.courseId) : null };
    }
    return { clash, other: isPicked(first) ? second : first };
  }

  /** Öffnet zur Auswahl im ersten Plan den passenden zweiten. */
  followWeekPick() {
    const pick = this.weekPick;
    if (!this.hasTwoPlans() || this.activePane || this.pickPane || !this.followBox.checked || !(pick?.lessonId || pick?.supervisionId)) return;
    const [{ view }, second] = this.weekPanes;
    const other = this.getPickClash()?.other;
    const key = JSON.stringify([pick, view, other]);
    const own = this.getEntryViews(pick);
    if (key === this.followKey || !own[view.type]?.includes(view.id)) return;
    this.followKey = key;
    const show = (type, ids = []) => {
      const known = ids.filter((id) => this.store.find(WeekPlan.VIEWS[type].list, id));
      if (!known.length) return false;
      // Ein schon gezeigter passender Plan bleibt stehen.
      if (second.view?.type !== type || !known.includes(second.view.id)) second.view = { type, id: known[0] };
      return true;
    };
    if (other) {
      const views = Object.entries(this.getEntryViews(other));
      if (views.some(([type, ids]) => show(type, ids.filter((id) => !own[type]?.includes(id))))) return;
      if (views.some(([type, ids]) => show(type, ids.filter((id) => type !== view.type || id !== view.id)))) return;
    }
    const order = { class: ['teacher', 'room'], teacher: ['class', 'area', 'room'], room: ['class', 'teacher'], area: ['teacher'] }[view.type];
    order.some((type) => show(type, own[type]));
  }

  /* ----- Boxen links und rechts ----- */

  isBoxShown(box) {
    return !this.weekLayout.classList.contains(`no-${box}`);
  }

  isSideShown(box, tab) {
    return this.isBoxShown(box) && this.sideTabs[box] === tab;
  }

  /** tab null blendet die Box aus. */
  showSide(box, tab) {
    ViewSettings.set(`${box}Hidden`, tab ? 0 : 1);
    if (tab) this.sideTabs[box] = tab;
    if (tab && box === 'courses') ViewSettings.set('secondPlan', tab === 'plan' ? 1 : 0);
    this.renderCourses();
  }

  /** In schmalen Fenstern stünde die Auswahl über dem Plan, dort ist sie zunächst ausgeblendet. */
  applySideBoxes() {
    const isNarrow = window.matchMedia('(max-width: 1000px)').matches;
    for (const [box, contents] of Object.entries(this.sideContents)) {
      const standard = box === 'palette' && isNarrow ? 1 : 0;
      this.weekLayout.classList.toggle(`no-${box}`, ViewSettings.getNumber(`${box}Hidden`, { min: 0, max: 1, standard }) === 1);
      for (const [tab, content] of Object.entries(contents)) {
        content.hidden = this.sideTabs[box] !== tab;
        document.getElementById(`tab-${tab}`).setAttribute('aria-pressed', String(!content.hidden));
      }
    }
    document.getElementById('toggle-left').setAttribute('aria-pressed', String(this.isBoxShown('palette')));
    document.getElementById('toggle-right').setAttribute('aria-pressed', String(this.isBoxShown('courses')));
    document.getElementById('toggle-plan').setAttribute('aria-pressed', String(this.hasTwoPlans()));
    document.getElementById('course-filter').hidden = this.sideTabs.courses !== 'courses';
    document.getElementById('week-views-2').hidden = this.sideTabs.courses !== 'plan';
    if (!this.hasTwoPlans()) this.activePane = 0;
    this.weekLayout.classList.toggle('has-two-plans', this.hasTwoPlans());
    this.updatePanes();
    // Zuerst gibt die rechte Box nach, damit die eingeblendeten Boxen den Plan nicht verdrängen.
    for (const key of ['courseWidth', 'paletteWidth']) this.setBoxWidth(key, this.getBoxWidth(key));
  }

  /** Name und Standard der gespeicherten Breite; beide Pläne sind zunächst gleich breit. */
  getWidthSetting(key) {
    return key === 'courseWidth' && this.hasTwoPlans() ? { name: 'planWidth', standard: 42 } : { name: key, standard: this.sideBoxes[key].standard };
  }

  getBoxWidth(key) {
    const { name, standard } = this.getWidthSetting(key);
    return ViewSettings.getNumber(name, { ...this.sideBoxes[key], standard });
  }

  saveBoxWidth(key, width) {
    ViewSettings.set(this.getWidthSetting(key).name, width);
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
});
