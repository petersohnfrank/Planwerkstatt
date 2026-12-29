/* ===== ListPage: lange Listen durchsuchen und in Seiten aufteilen ===== */
class ListPage {
  /** Zeilen je Seite; 0 zeigt alle. */
  static SIZES = [25, 50, 100, 0];
  static DEFAULT_SIZE = 50;

  /** Kürzere Listen brauchen weder Suche noch Seiten. */
  static isLong(count) {
    return count > ListPage.SIZES[0];
  }

  /** Alle Wörter der Suche müssen vorkommen, egal in welcher Spalte und Reihenfolge. */
  static search(items, query, getText) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return items;
    return items.filter((item) => {
      const text = getText(item).toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }

  /** Schneidet eine Seite aus. page wird auf vorhandene Seiten begrenzt, z. B. nach dem Löschen. */
  static slice(items, page, size) {
    const length = size || Math.max(items.length, 1);
    const pageCount = Math.max(1, Math.ceil(items.length / length));
    const current = Math.min(Math.max(1, page), pageCount);
    const start = (current - 1) * length;
    return { items: items.slice(start, start + length), page: current, pageCount, start };
  }

  /** Seite, auf der der Eintrag an dieser Stelle steht. */
  static getPageOf(index, size) {
    return size ? Math.floor(index / size) + 1 : 1;
  }
}
