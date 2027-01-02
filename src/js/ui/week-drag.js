/* ===== Stundenplan: Ziehen mit Maus, Stift oder Finger im Wochenplan und aus der UV-Tabelle. ===== */
UI.addPart({
  setup() {
    // Laufender Vorgang: { kind: move|size|place|palette|supervision|split, pointerId, x, y, isActive, … }
    this.weekDrag = null;
    this.weekGhost = el('div', { class: 'week-ghost', hidden: true, 'aria-hidden': 'true' });
    this.weekDrop = el('div', { class: 'week-drop', 'aria-hidden': 'true' });
    document.body.append(this.weekGhost);
    for (const { grid } of this.weekPanes) grid.addEventListener('pointerdown', (event) => this.startWeekDrag(event));
    this.courseContent.addEventListener('pointerdown', (event) => this.startWeekDrag(event));
    this.paletteSource.addEventListener('pointerdown', (event) => this.startWeekDrag(event));
    for (const [key, { split }] of Object.entries(this.sideBoxes)) {
      split.addEventListener('pointerdown', (event) => this.startWeekDrag(event));
      split.addEventListener('keydown', (event) => {
        const step = { ArrowLeft: -2, ArrowRight: 2 }[event.key];
        if (!step) return;
        event.preventDefault();
        // Die rechte Box wird nach links breiter.
        const width = Number(split.getAttribute('aria-valuenow')) + (key === 'courseWidth' ? -step : step);
        this.saveBoxWidth(key, this.setBoxWidth(key, width));
      });
    }
    document.addEventListener('pointermove', (event) => this.moveWeekDrag(event));
    document.addEventListener('pointerup', (event) => this.endWeekDrag(event));
    document.addEventListener('pointercancel', () => this.cancelWeekDrag());
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.weekDrag) this.cancelWeekDrag();
    });
  }
}, class {
  startWeekDrag({ target, button, pointerType, pointerId, clientX, clientY }) {
    if (button || this.weekDrag) return;
    const base = { pointerId, pane: this.activePane, x: clientX, y: clientY, isActive: false };
    const card = target.closest('.week-card');
    const handle = target.closest('[data-place], [data-handle]');
    const [boxKey] = Object.entries(this.sideBoxes).find(([, { split }]) => split === target) ?? [];
    if (boxKey) {
      this.weekDrag = { ...base, kind: 'split', boxKey };
    } else if (target.closest('#palette-source')) {
      if (!this.paletteSource.disabled) this.weekDrag = { ...base, kind: 'palette' };
    } else if (handle) {
      const courseId = handle.dataset.place ?? handle.dataset.handle;
      const course = this.weekPlan.findCourse(courseId);
      if (course && this.weekPlan.getState(course).next) this.weekDrag = { ...base, kind: 'place', courseId };
    } else if (card) {
      // Mit dem Finger scrollt der Plan, bis eine Stunde ausgewählt ist. Erst dann lässt sie sich ziehen.
      if (pointerType === 'touch' && !card.classList.contains('is-picked')) return;
      const { lesson: lessonId, course: courseId, supervision: supervisionId } = card.dataset;
      if (supervisionId) {
        this.weekDrag = { ...base, kind: 'supervision', supervisionId, card };
        return;
      }
      const lesson = this.weekPlan.findLesson(lessonId);
      const [{ start }] = this.weekPlan.getSegments(lesson);
      // Die Stunde bleibt dort am Mauszeiger, wo sie angefasst wurde.
      const offset = Math.max(0, (this.findWeekCell(clientX, clientY)?.slot ?? start) - start);
      this.weekDrag = { ...base, kind: target.closest('[data-grip]') ? 'size' : 'move', lessonId, courseId, card, start, offset };
    }
  }

  moveWeekDrag(event) {
    const drag = this.weekDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    // Das Loslassen kann verloren gehen, etwa bei einem Fensterwechsel.
    if (event.pointerType === 'mouse' && !event.buttons) {
      this.cancelWeekDrag();
      return;
    }
    const { clientX: x, clientY: y } = event;
    if (!drag.isActive && Math.hypot(x - drag.x, y - drag.y) < 5) return;
    drag.isActive = true;
    event.preventDefault();
    document.body.classList.add('is-dragging');
    if (drag.kind === 'split') {
      const area = this.weekLayout.getBoundingClientRect();
      const width = drag.boxKey === 'courseWidth' ? area.right - x : x - area.left;
      drag.width = this.setBoxWidth(drag.boxKey, 100 * width / area.width);
      return;
    }
    this.scrollWhileDragging(x, y);
    this.markMoving(drag, drag.kind !== 'size');
    this.showGhost(x, y, this.updateDropTarget(drag, x, y));
  }

  /** Eine Stunde über eine Pause hinweg besteht aus mehreren Karten, sie bewegen sich gemeinsam. */
  markMoving({ card, lessonId }, isMoving) {
    if (!card) return;
    const cards = lessonId ? this.weekLayout.querySelectorAll(`.week-card[data-lesson="${CSS.escape(lessonId)}"]`) : [card];
    for (const item of cards) item.classList.toggle('is-moving', isMoving);
  }

  /** Ermittelt, wohin das Loslassen führt, zeigt es im Raster und liefert den Text am Mauszeiger. */
  updateDropTarget(drag, x, y) {
    const isSupervision = drag.kind === 'supervision';
    // Steht rechts der zweite Plan, nimmt Ziehen nichts heraus.
    const isOut = !this.hasTwoPlans() && (drag.kind === 'move' || isSupervision) && Boolean(document.elementFromPoint(x, y)?.closest('#course-area'));
    this.courseArea.classList.toggle('is-drop', isOut);
    const cell = this.findWeekCell(x, y);
    drag.isOut = isOut;
    drag.to = null;
    if (isOut || !cell) {
      this.weekDrop.remove();
      return isOut ? (isSupervision ? 'Aufsicht löschen' : 'Aus dem Plan nehmen') : drag.kind === 'size' ? '' : 'In den Plan ziehen';
    }
    // Die Länge ändert sich in dem Plan, in dem das Ziehen begonnen hat.
    const pane = drag.kind === 'size' ? drag.pane : cell.pane;
    const text = this.withPane(pane, () => (isSupervision || drag.kind === 'palette' ? this.updatePaletteTarget(drag, cell) : this.updateLessonTarget(drag, cell)));
    if (drag.to) drag.to.pane = pane;
    return text;
  }

  /** Ziel einer Stunde oder einer UV aus der Tabelle. */
  updateLessonTarget(drag, cell) {
    const plan = this.weekPlan;
    if (this.weekView.type === 'area') {
      this.weekDrop.remove();
      return 'Hier nur Aufsichten';
    }
    const lesson = plan.findLesson(drag.lessonId);
    const course = plan.findCourse(drag.courseId);
    const courses = lesson ? plan.getCoursesOf(lesson) : plan.getCourseGroup(course);
    const isSize = drag.kind === 'size';
    const length = isSize ? Math.max(1, cell.slot - drag.start + 1) : lesson?.periodIds.length ?? plan.getState(course).next;
    const day = isSize ? lesson.day : cell.day;
    const periodIds = plan.getPeriodIds(isSize ? drag.start : cell.slot - (drag.offset ?? 0), length);
    const slot = plan.slotIndexes.get(periodIds[0]);
    const conflicts = plan.getConflicts(courses, day, periodIds, drag.lessonId);
    drag.to = { day, slot, length };
    this.showDropMark(day, plan.slots[slot], plan.slots[slot + periodIds.length - 1], conflicts.length > 0);
    return [isSize && (length === 1 ? '1 Stunde' : `${length} Stunden`), conflicts.length ? `Konflikt: ${conflicts.join('; ')}` : 'Frei',
      courses.length > 1 && `Block mit ${courses.length} UVs`].filter(Boolean).join(' · ');
  }

  /** Aufsichten und die Auswahl von links zielen auf ein einzelnes Feld, Aufsichten nur auf Pausen. */
  updatePaletteTarget(drag, cell) {
    const plan = this.weekPlan;
    const { day, row, slot, isBreak, card } = cell;
    const { period } = plan.rows[row];
    const isSupervision = drag.kind === 'supervision';
    const { area, teacher } = this.palette;
    const isAreaPlan = this.weekView.type === 'area';
    const hasResources = Object.entries(this.palette).some(([kind, ids]) => kind !== 'area' && ids.length);
    const isPossible = isSupervision ? isBreak : isBreak ? area.length || (isAreaPlan && teacher.length) : !isAreaPlan && hasResources;
    // Beim Loslassen auf einem unpassenden Feld nennt dropPalette() den Grund.
    if (!isSupervision) drag.to = { day, row, slot, isBreak, card };
    if (!isPossible) {
      this.weekDrop.remove();
      return isBreak ? `Pause: links ${isAreaPlan ? 'Lehrkräfte' : 'einen Aufsichtsbereich'} auswählen` : 'Aufsichten nur auf Pausen ablegen';
    }
    const teacherIds = teacher.length || this.weekView.type !== 'teacher' ? teacher : [this.weekView.id];
    const conflicts = isBreak
      ? plan.supervisions.getConflicts({ ...(isSupervision ? plan.supervisions.find(drag.supervisionId) : { teacherIds, cycleId: '' }), day, periodId: period.id })
      : card ? [] : plan.getConflicts([{ id: '', cycleId: '', ...CourseDrop.getResources(this.palette, this.weekView) }], day, [period.id]);
    drag.to = { day, row, slot, isBreak, card };
    this.showDropMark(day, period, period, conflicts.length > 0);
    if (card && !isBreak) return 'Ergänzen, ersetzen oder daneben eintragen';
    return [isBreak && `Aufsicht ${period.short}`, conflicts.length ? `Konflikt: ${conflicts.join('; ')}` : 'Frei'].filter(Boolean).join(' · ');
  }

  showDropMark(day, first, last, hasConflict) {
    this.weekDrop.classList.toggle('has-conflict', hasConflict);
    this.weekDrop.style.gridColumn = this.weekPlan.days.indexOf(day) + 2;
    this.weekDrop.style.gridRow = `${this.getGridRow(first)} / ${this.getGridRow(last) + 1}`;
    this.weekGrid.append(this.weekDrop);
  }

  /**
   * Feld unter dem Zeiger, auch unter einer Karte: { pane, day, row, slot, isBreak, card }.
   * slot ist auf einer Pause die Stunde danach, card die Unterrichtsstunde an dieser Stelle.
   */
  findWeekCell(x, y) {
    const nodes = document.elementsFromPoint(x, y);
    const cell = nodes.find((node) => node.matches('.week-grid .week-cell'));
    // Die feststehenden Köpfe verdecken Felder, die darunter durchscrollen.
    if (!cell || nodes.some((node) => node.matches('.week-head, .week-time'))) return null;
    const { rows, slotIndexes, slots } = this.weekPlan;
    const row = Number(cell.dataset.row);
    const next = rows.slice(row).find(({ isBreak }) => !isBreak);
    const card = nodes.find((node) => node.matches('.week-card[data-lesson]'));
    const pane = this.weekPanes.findIndex(({ grid }) => grid.contains(cell));
    return { pane, day: Number(cell.dataset.day), row, isBreak: rows[row].isBreak, card: card && { ...card.dataset }, slot: next ? slotIndexes.get(next.period.id) : slots.length - 1 };
  }

  scrollWhileDragging(x, y) {
    for (const index of this.getShownPanes()) {
      const { scroll, grid } = this.weekPanes[index];
      const area = scroll.getBoundingClientRect();
      if (x < area.left || x > area.right || y < area.top || y > area.bottom) continue;
      if (y > area.bottom - 24) scroll.scrollTop += 10;
      else if (y < area.top + grid.firstElementChild.offsetHeight + 24) scroll.scrollTop -= 10;
    }
  }

  showGhost(x, y, text) {
    this.weekGhost.hidden = !text;
    this.weekGhost.textContent = text;
    this.weekGhost.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - this.weekGhost.offsetWidth - 8))}px`;
    this.weekGhost.style.top = `${Math.min(y + 18, innerHeight - this.weekGhost.offsetHeight - 8)}px`;
  }

  endWeekDrag({ pointerId }) {
    const drag = this.weekDrag;
    if (!drag || pointerId !== drag.pointerId) return;
    this.cancelWeekDrag();
    if (!drag.isActive) return;
    const { kind, courseId, lessonId, supervisionId, to } = drag;
    // Beim Verschieben ändert sich nur die Zeit. Gehört der Eintrag nicht zum Plan unter dem Zeiger, bleibt der bisherige aktiv.
    if (to && (!(lessonId || supervisionId) || this.getEntryViews({ courseId, supervisionId })[this.weekPanes[to.pane].view.type]?.includes(this.weekPanes[to.pane].view.id))) this.setPane(to.pane);
    if (kind === 'split') this.saveBoxWidth(drag.boxKey, drag.width);
    else if (kind === 'supervision') {
      if (drag.isOut) this.deleteSupervision(drag.supervisionId);
      else if (to) this.moveSupervision(drag.supervisionId, to.day, this.weekPlan.rows[to.row].period.id);
    } else if (kind === 'palette') {
      if (to) this.dropPalette(to, { lessonId: to.card?.lesson, courseId: to.card?.course });
    }
    else if (drag.isOut) this.removeLesson(lessonId);
    else if (to && kind === 'place') this.placeCourse(courseId, to.day, to.slot);
    else if (to) this.setLessonTime(courseId, lessonId, to.day, to.slot, to.length);
  }

  /** Beendet das Ziehen, ohne etwas zu ändern. */
  cancelWeekDrag() {
    if (!this.weekDrag) return;
    this.markMoving(this.weekDrag, false);
    this.weekDrag = null;
    document.body.classList.remove('is-dragging');
    this.courseArea.classList.remove('is-drop');
    this.weekGhost.hidden = true;
    this.weekDrop.remove();
  }
});
