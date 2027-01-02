/* ===== Stundenplan: Ziehen mit Maus, Stift oder Finger im Wochenplan und aus der UV-Tabelle. ===== */
UI.addPart({
  setup() {
    // Laufender Vorgang: { kind: move|size|place|split, pointerId, x, y, isActive, … }
    this.weekDrag = null;
    this.weekGhost = el('div', { class: 'week-ghost', hidden: true, 'aria-hidden': 'true' });
    this.weekDrop = el('div', { class: 'week-drop', 'aria-hidden': 'true' });
    document.body.append(this.weekGhost);
    this.weekGrid.addEventListener('pointerdown', (event) => this.startWeekDrag(event));
    this.courseContent.addEventListener('pointerdown', (event) => this.startWeekDrag(event));
    const split = document.getElementById('week-split');
    split.addEventListener('pointerdown', (event) => this.startWeekDrag(event));
    split.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: 2, ArrowRight: -2 }[event.key];
      if (!step) return;
      event.preventDefault();
      ViewSettings.set('courseWidth', this.setCourseWidth(Number(split.getAttribute('aria-valuenow')) + step));
    });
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
    const base = { pointerId, x: clientX, y: clientY, isActive: false };
    const card = target.closest('.week-card');
    const handle = target.closest('[data-place]');
    if (target.closest('#week-split')) {
      this.weekDrag = { ...base, kind: 'split' };
    } else if (handle) {
      if (!handle.disabled) this.weekDrag = { ...base, kind: 'place', courseId: handle.dataset.place };
    } else if (card) {
      // Mit dem Finger scrollt der Plan, bis eine Stunde ausgewählt ist. Erst dann lässt sie sich ziehen.
      if (pointerType === 'touch' && !card.classList.contains('is-picked')) return;
      const { lesson: lessonId, course: courseId } = card.dataset;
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
      drag.width = this.setCourseWidth(100 * (area.right - x) / area.width);
      return;
    }
    this.scrollWhileDragging(x, y);
    drag.card?.classList.toggle('is-moving', drag.kind === 'move');
    this.showGhost(x, y, this.updateDropTarget(drag, x, y));
  }

  /** Ermittelt, wohin das Loslassen führt, zeigt es im Raster und liefert den Text am Mauszeiger. */
  updateDropTarget(drag, x, y) {
    const plan = this.weekPlan;
    const isOut = drag.kind === 'move' && Boolean(document.elementFromPoint(x, y)?.closest('#course-area'));
    this.courseArea.classList.toggle('is-drop', isOut);
    const cell = this.findWeekCell(x, y);
    drag.isOut = isOut;
    drag.to = null;
    if (isOut || !cell) {
      this.weekDrop.remove();
      return isOut ? 'Aus dem Plan nehmen' : drag.kind === 'size' ? '' : 'In den Plan ziehen';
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
    this.weekDrop.classList.toggle('has-conflict', conflicts.length > 0);
    this.weekDrop.style.gridColumn = plan.days.indexOf(day) + 2;
    this.weekDrop.style.gridRow = `${this.getGridRow(plan.slots[slot])} / ${this.getGridRow(plan.slots[slot + periodIds.length - 1]) + 1}`;
    this.weekGrid.append(this.weekDrop);
    return [isSize && (length === 1 ? '1 Stunde' : `${length} Stunden`), conflicts.length ? `Konflikt: ${conflicts.join('; ')}` : 'Frei',
      courses.length > 1 && `Block mit ${courses.length} UVs`].filter(Boolean).join(' · ');
  }

  /** Feld unter dem Zeiger, auch unter einer Karte. Auf einer Pause zählt die Stunde danach. */
  findWeekCell(x, y) {
    const cell = document.elementsFromPoint(x, y).find((node) => node.matches('#week-grid .week-cell'));
    // Die feststehenden Köpfe verdecken Felder, die darunter durchscrollen.
    if (!cell || document.elementsFromPoint(x, y).some((node) => node.matches('.week-head, .week-time'))) return null;
    const { rows, slotIndexes, slots } = this.weekPlan;
    const next = rows.slice(Number(cell.dataset.row)).find(({ isBreak }) => !isBreak);
    return { day: Number(cell.dataset.day), slot: next ? slotIndexes.get(next.period.id) : slots.length - 1 };
  }

  scrollWhileDragging(x, y) {
    const area = this.weekScroll.getBoundingClientRect();
    if (x < area.left || x > area.right || y < area.top || y > area.bottom) return;
    const head = this.weekGrid.firstElementChild.offsetHeight;
    if (y > area.bottom - 24) this.weekScroll.scrollTop += 10;
    else if (y < area.top + head + 24) this.weekScroll.scrollTop -= 10;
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
    const { kind, courseId, lessonId, to } = drag;
    if (kind === 'split') ViewSettings.set('courseWidth', drag.width);
    else if (drag.isOut) this.removeLesson(lessonId);
    else if (to && kind === 'place') this.placeCourse(courseId, to.day, to.slot);
    else if (to) this.setLessonTime(courseId, lessonId, to.day, to.slot, to.length);
  }

  /** Beendet das Ziehen, ohne etwas zu ändern. */
  cancelWeekDrag() {
    if (!this.weekDrag) return;
    const { card } = this.weekDrag;
    this.weekDrag = null;
    card?.classList.remove('is-moving');
    document.body.classList.remove('is-dragging');
    this.courseArea.classList.remove('is-drop');
    this.weekGhost.hidden = true;
    this.weekDrop.remove();
  }
});
