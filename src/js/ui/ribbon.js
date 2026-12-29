/* ===== Menüband: zeigt je Ansicht die passenden Buttons. ===== */
UI.addPart({
  setup() {
    this.ribbon = document.getElementById('ribbon');
    this.header = document.querySelector('.app-header');
    new ResizeObserver(() => this.placeHeader()).observe(this.header);
    window.addEventListener('resize', () => this.placeHeader());
  }
}, class {
  /** data-views: Ansichten mit diesem Button; data-primary: Ansicht, in der er hervorgehoben ist. */
  renderRibbon() {
    // Im gesperrten Zustand gibt es noch keine Daten zum Bearbeiten.
    this.ribbon.hidden = this.store.isLocked;
    for (const button of this.ribbon.querySelectorAll('[data-views]')) {
      button.classList.toggle('other-view', !button.dataset.views.split(' ').includes(this.activeView));
      button.classList.toggle('btn-primary', button.dataset.primary === this.activeView);
    }
    document.getElementById('open-sph').href = SPH_API.getPortalUrl(this.store.data.school.number);
  }

  /** Der Kopf bleibt beim Scrollen stehen, solange er höchstens ein Viertel des Fensters einnimmt. */
  placeHeader() {
    const height = this.header.offsetHeight;
    const isSticky = height <= window.innerHeight / 4;
    this.header.classList.toggle('is-sticky', isSticky);
    document.documentElement.style.setProperty('--header-height', `${isSticky ? height : 0}px`);
  }
});
