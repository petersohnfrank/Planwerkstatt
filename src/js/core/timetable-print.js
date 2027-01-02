/* ===== Ausdruck des Stundenplans: Seiten je Klasse, Lehrkraft, Raum oder Aufsichtsbereich ===== */
class TimetablePrint {
  static KINDS = { class: 'Klasse', teacher: 'Lehrkraft', room: 'Raum', area: 'Aufsichtsbereich' };

  /** Alle Seiten einer Art. Ohne Unterricht und Aufsichten entsteht keine Seite. */
  static listPages(plan, type, weekId = null) {
    return plan.store.sorted(WeekPlan.VIEWS[type].list)
      .map(({ id }) => TimetablePrint.createPage(plan, { type, id }, weekId)).filter(({ isEmpty }) => !isEmpty);
  }

  /**
   * Inhalt einer Seite: { view, isEmpty, rows: [{ period, isBreak, days: [{ day, courses, supervisions }] }] }.
   * Aufsichten stehen nur in den Plänen der Lehrkräfte und Aufsichtsbereiche, Pausen nur, wenn es dort etwas zu zeigen gibt.
   */
  static createPage(plan, view, weekId = null) {
    const cards = plan.getCards(view, weekId);
    const supervisions = plan.supervisions.getCards(view, weekId);
    const isArea = view.type === 'area';
    // Zu diesen Zeiten muss der Bereich besetzt sein, auch wenn noch niemand eingeteilt ist.
    const needed = (isArea && plan.store.find('supervisionAreas', view.id)?.periodIds) || [];
    // Auch eine Zeit, die nach einer Änderung der Stundentafel keine Pause mehr ist, kann noch Aufsichten haben.
    const rows = plan.rows.filter(({ period, isBreak }) => (!isBreak && !isArea)
      || needed.includes(period.id) || supervisions.some(({ periodId }) => periodId === period.id))
      .map(({ period, isBreak }) => {
        const slot = plan.slotIndexes.get(period.id);
        return {
          period, isBreak, days: plan.days.map((day) => ({
            day,
            courses: isBreak ? [] : cards.filter((card) => card.day === day && card.start <= slot && card.end >= slot).map(({ course }) => course),
            supervisions: supervisions.filter((card) => card.day === day && card.periodId === period.id).map(({ supervision }) => supervision)
          }))
        };
      });
    return { view, rows, isEmpty: !cards.length && !supervisions.length };
  }
}
