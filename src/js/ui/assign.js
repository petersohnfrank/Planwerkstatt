/* ===== Stundenplan: Lehrkraft, Klasse, Raum oder Fach per Doppelklick dem ausgewählten Eintrag im Plan zuordnen. ===== */
UI.addPart({
  setup() {
    // Nach „Abbrechen“ zeigen die Listen wieder die Angaben des Eintrags statt des angeklickten Werts.
    this.dropDialog.addEventListener('close', () => { if (this.dropTarget?.assigning) this.fillFromPick(); });
  }
}, class {
  /** Ausgewählter Eintrag und der Plan, in dem er zu sehen ist: { lesson, course, pane } oder { supervision, pane }, sonst null. */
  getPickedEntry() {
    const { lessonId, courseId, supervisionId } = this.weekPick ?? {};
    const plan = this.weekPlan;
    const supervision = supervisionId && plan?.supervisions.find(supervisionId);
    const lesson = lessonId && plan?.findLesson(lessonId);
    const course = lesson && plan.findCourse(courseId);
    const item = supervision || course;
    if (!item || (this.weekId && !plan.isInWeek(item, this.weekId))) return null;
    // Nach Änderungen an Unterrichtstagen oder Stundentafel kann der Eintrag außerhalb des Rasters liegen.
    const hasTime = supervision ? plan.rows.some(({ period }) => period.id === supervision.periodId) : plan.getSegments(lesson).length > 0;
    if (!hasTime || !plan.days.includes((supervision || lesson).day)) return null;
    const views = this.getEntryViews({ courseId, supervisionId });
    const panes = this.getShownPanes().filter((index) => {
      const { view } = this.weekPanes[index];
      return view && views[view.type]?.includes(view.id);
    });
    if (!panes.length) return null;
    return { ...(supervision ? { supervision } : { lesson, course }), pane: panes.includes(this.pickPane) ? this.pickPane : panes[0] };
  }

  /** Kennungen dieser Art am Eintrag, null, wenn die Art nicht zu ihm passt. */
  getAssigned({ supervision, course }, kind) {
    if (supervision) return { teacher: supervision.teacherIds, area: [supervision.areaId] }[kind] ?? null;
    return kind === 'subject' ? [course.subjectId] : course[Courses.RESOURCES[kind]?.key] ?? null;
  }

  /** Gelöschte Stammdaten zählen nicht als Angabe. */
  getKnownAssigned(entry, kind) {
    return this.getAssigned(entry, kind)?.filter((id) => this.store.find(this.paletteKinds[kind].list, id)) ?? null;
  }

  /** Gründe, warum ein Wert zur Zeit des Eintrags nicht frei ist; null, wenn es dafür kein „frei“ gibt. */
  getBusyReasons({ supervision, lesson, course }, kind, id) {
    if (supervision) return kind === 'teacher' ? this.weekPlan.supervisions.getConflicts({ ...supervision, teacherIds: [id] }) : null;
    return Courses.RESOURCES[kind] ? this.weekPlan.getObstacles(lesson, course, kind, id) : null;
  }

  /** Ordnet den Wert zu. Ist schon einer eingetragen, fragt die App, ob er hinzukommt oder ersetzt, danach bei Bedarf nach dem Umfang. */
  assignToPick(entry, kind, option) {
    const { lesson, course, supervision, pane } = entry;
    const assigned = this.getAssigned(entry, kind);
    if (!assigned) {
      this.notify(supervision ? 'Einer Aufsicht lassen sich nur Lehrkräfte und ein Aufsichtsbereich zuordnen.'
        : 'Aufsichtsbereiche lassen sich keinem Unterricht zuordnen, nur einer Aufsicht in einer Pause.', 'warning');
      this.fillFromPick();
      return;
    }
    const { id } = option.dataset;
    const selection = this.createSelectionOf({ [kind]: [id] });
    const name = this.describeSelection(selection);
    const known = this.getKnownAssigned(entry, kind);
    if (known.length === 1 && known[0] === id) {
      this.addStatusNote(`${name} ist schon eingetragen.`);
      return;
    }
    const plan = this.weekPlan;
    const { period } = plan.rows.find((row) => row.period.id === (supervision?.periodId ?? plan.slots[plan.getSegments(lesson)[0].start].id));
    this.dropTarget = {
      timetableId: this.getTimetable().id, courseId: course?.id, lessonId: lesson?.id, selection, pane, view: { ...this.weekPanes[pane].view },
      day: (lesson ?? supervision).day, row: plan.rows.findIndex((row) => row.period === period), periodId: period.id,
      assigning: { kind, option, name, supervisionId: supervision?.id, before: assigned.join() }
    };
    this.setPane(pane);
    if (!known.length) {
      // Ersetzt werden hier höchstens Verweise auf gelöschte Stammdaten.
      this.chooseDropScope(true);
      return;
    }
    const names = this.describeSelection(this.createSelectionOf({ [kind]: known })).replaceAll(' · ', ', ');
    // Eine UV hat nur ein Fach, eine Aufsicht nur einen Bereich.
    const canAdd = this.paletteKinds[kind].isMulti && !known.includes(id);
    this.askDropHow(`${name} eintragen: Bisher ${names}`, {
      ...(canAdd ? { add: ['Zusätzlich eintragen', `Danach: ${names}, ${name}`] } : {}),
      replace: ['Ersetzen', `Danach nur noch ${name}`]
    });
  }

  /** Während der Rückfrage kann ein anderer Tab die Angabe geändert haben. */
  isStillAssignable() {
    const { courseId, assigning: { kind, supervisionId, before } } = this.dropTarget;
    const supervision = this.weekPlan.supervisions.find(supervisionId);
    const course = this.weekPlan.findCourse(courseId);
    // Fehlt der Eintrag ganz, meldet das der weitere Ablauf.
    if ((!supervision && !course) || this.getAssigned({ supervision, course }, kind).join() === before) return true;
    this.notify('Die Angabe wurde inzwischen geändert. Es wurde nichts eingetragen.', 'warning');
    return false;
  }

  assignToSupervision() {
    const { timetableId, selection, isReplacing, assigning: { kind, supervisionId } } = this.dropTarget;
    this.closeDrop();
    const supervision = this.getTimetable()?.id === timetableId && this.weekPlan.supervisions.find(supervisionId);
    if (supervision && !this.isStillAssignable()) return;
    const values = kind === 'area' ? { areaId: selection.area[0] }
      : { teacherIds: [...new Set([...(isReplacing ? [] : supervision?.teacherIds ?? []), ...selection.teacher])] };
    const done = supervision && this.changeLessons((timetable) => Supervisions.update(timetable, supervisionId, values));
    if (!done?.result) {
      this.notify('Die Aufsicht ist nicht mehr vorhanden. Es wurde nichts geändert.', 'warning');
      return;
    }
    if (!Supervisions.isInView(done.result, this.weekView)) this.showWeekView(kind, selection[kind][0]);
    this.pickSupervision(supervisionId);
    this.confirmAssigned();
  }

  /** Der Fokus bleibt in der Liste, damit sich gleich die nächste Angabe zuordnen lässt. */
  confirmAssigned() {
    const { option, name } = this.dropTarget.assigning;
    option.focus({ preventScroll: true });
    this.addStatusNote(`${name} ist eingetragen.`);
  }

  /** Ergänzt die Statuszeile bis zur nächsten Änderung. */
  addStatusNote(text) {
    this.showWeekStatus();
    document.getElementById('week-status').append(el('span', {}, ` ${text}`));
    this.alignPanes();
  }
});
