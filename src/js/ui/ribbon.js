/* ===== Menüband: zeigt je Ansicht die passenden Buttons. ===== */
UI.addPart({
  setup() {
    this.ribbon = document.getElementById('ribbon');
    this.header = document.querySelector('.app-header');
    this.placeTabs();
    new ResizeObserver(() => this.placeHeader()).observe(this.header);
    window.addEventListener('resize', () => this.placeHeader());
  }
}, class {
  /** data-views: Ansichten mit diesem Button; data-primary: Ansichten, in denen er hervorgehoben ist. */
  renderRibbon() {
    // Im gesperrten Zustand gibt es noch keine Daten zum Bearbeiten.
    this.ribbon.hidden = this.store.isLocked;
    for (const button of this.ribbon.querySelectorAll('[data-views]')) {
      button.classList.toggle('other-view', !button.dataset.views.split(' ').includes(this.activeView));
      button.classList.toggle('btn-primary', Boolean(button.dataset.primary?.split(' ').includes(this.activeView)));
    }
    document.getElementById('open-sph').href = SPH_API.getPortalUrl(this.store.data.school.number);
  }

  /** Verschiebt die Reiter im Dokument, damit auch die Tab-Taste der sichtbaren Reihenfolge folgt. */
  placeTabs() {
    const bar = this.header.querySelector('.app-bar');
    if (this.store.tabsBelow) this.ribbon.after(bar);
    else this.ribbon.before(bar);
  }

  /** Der Kopf bleibt beim Scrollen stehen, solange er höchstens ein Viertel des Fensters einnimmt. */
  placeHeader() {
    const height = this.header.offsetHeight;
    const isSticky = height <= window.innerHeight / 4;
    this.header.classList.toggle('is-sticky', isSticky);
    document.documentElement.style.setProperty('--header-height', `${isSticky ? height : 0}px`);
  }
});
