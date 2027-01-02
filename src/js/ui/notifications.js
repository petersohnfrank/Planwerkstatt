/* ===== Benachrichtigung der Vertretungslehrkräfte über Mailentwürfe. ===== */
UI.addPart({
  setup() {
    const byId = (id) => document.getElementById(id);
    this.notifyDialog = byId('notify-dialog');
    this.notifyContent = byId('notify-content');
    this.notifyStatus = byId('notify-status');
    byId('open-notify').addEventListener('click', () => this.openNotify());
    byId('notify-close').addEventListener('click', () => this.notifyDialog.close());
  }
}, class {
  openNotify() {
    this.renderNotify();
    this.notifyDialog.showModal();
    this.notifyDialog.scrollTop = 0;
  }

  renderNotify() {
    const today = toIsoDate(new Date());
    const [from, to] = [this.planFrom.value > today ? this.planFrom.value : today, this.planTo.value];
    const isPast = Boolean(to && to < today);
    const range = isPast ? 'Der Zeitraum liegt in der Vergangenheit.'
      : to && to < from ? 'Der Zeitraum ist ungültig, das Enddatum liegt vor dem Anfangsdatum.' : `Zeitraum: ${this.describeRange(from, to)}.`;
    document.getElementById('notify-range').textContent =
      `${range} Er richtet sich nach der Auswahl über der Tabelle, Spaltenfilter zählen nicht.`;
    this.notifyStatus.textContent = '';

    const people = Mailer.collect(this.store.sortedEntries(), this.store.data.notifications,
      (date) => date >= from && (!to || date <= to));
    if (!people.length) {
      this.notifyContent.replaceChildren(
        this.createEmptyState('Keine Vertretungen in diesem Zeitraum.',
          `${isPast ? 'Benachrichtigt wird nur über Vertretungen ab heute. ' : ''}Der Zeitraum lässt sich über der Tabelle ändern.`));
      return;
    }
    const baseUrl = Mailer.getBaseUrl(this.store.data.school.mailUrl);
    if (!baseUrl) {
      this.notifyStatus.textContent = this.store.data.school.mailUrl
        ? 'Die Webmail-Adresse unter „Stammdaten“, Bereich „Schule“ ist ungültig. Sie muss mit https:// beginnen. „Text kopieren“ funktioniert trotzdem.'
        : 'Für „Mail öffnen“ bitte zuerst die Webmail-Adresse unter „Stammdaten“, Bereich „Schule“ eintragen. „Text kopieren“ funktioniert schon jetzt.';
    }
    const getName = (person) => {
      const teacher = this.store.findTeacher(person.short);
      return teacher ? [teacher.lastName, teacher.firstName].filter(Boolean).join(', ') : '';
    };
    people.sort((a, b) => compareText(getName(a) || a.short, getName(b) || b.short));
    this.notifyContent.replaceChildren(this.createTable('Vertretungslehrkräfte',
      ['Lehrkraft', 'Vertretungen', 'Status', 'Mail'],
      people.map((person) => this.createNotifyRow(person, getName(person), baseUrl))));
  }

  createNotifyRow(person, name, baseUrl) {
    const teacher = this.store.findTeacher(person.short);
    const mail = Mailer.compose(person, teacher, this.store.data.school.name);
    const status = el('td', {}, this.describeNotifyStatus(person));
    const markSent = () => {
      this.store.saveNotification(person.short, person.items);
      this.store.addLog('E-Mail an Lehrkraft', `${person.short}, Vertretungen: ${person.items.length}`,
        'Mail geöffnet, Versand nicht prüfbar');
      // Der Entwurf bleibt bis zum Schließen gleich, falls er noch einmal gebraucht wird.
      status.textContent = 'Mail gerade geöffnet';
    };

    const actions = el('div', { class: 'actions' });
    if (!teacher?.email) actions.append(...this.createEmailInput(person.short));
    else if (baseUrl) {
      const { url, hasBody } = Mailer.createLink(baseUrl, teacher.email, mail);
      actions.append(el('a', {
        class: 'btn btn-primary', href: url, target: '_blank', rel: 'noopener noreferrer',
        'aria-label': `Mail an ${person.short} öffnen`,
        onclick: () => {
          markSent();
          if (hasBody) this.notifyStatus.textContent = '';
          else this.copyMail(mail.body, 'Der Text ist zu lang für den Link und liegt in der Zwischenablage. Bitte in die Mail einfügen.');
        }
      }, 'Mail öffnen'));
    }
    actions.append(el('button', {
      class: 'btn', type: 'button', 'aria-label': `Text für ${person.short} kopieren`,
      onclick: () => this.copyMail(`${mail.subject}\n\n${mail.body}`, `Betreff und Text für ${person.short} sind kopiert.`)
    }, 'Text kopieren'));

    const personCell = el('td', {}, person.short);
    if (name) personCell.append(el('span', { class: 'secondary' }, name));
    if (teacher?.email) personCell.append(el('span', { class: 'secondary' }, teacher.email));
    const labels = { new: 'neu', changed: 'geändert', cancelled: 'entfällt' };
    const list = el('ul', { class: 'issue-list' }, ...person.items.map((item) => {
      const mark = person.sent && item.change ? ` (${labels[item.change]})` : '';
      return el('li', { style: 'color:inherit' }, `${Mailer.formatDay(item.date)}, ${item.text}${mark}`);
    }));
    return el('tr', { 'data-teacher': person.short }, personCell, el('td', {}, list), status, el('td', {}, actions));
  }

  describeNotifyStatus({ sent, items }) {
    if (!sent) return 'Noch keine Mail';
    const time = new Date(sent.timestamp).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
    return items.some((item) => item.change)
      ? `Geändert seit der Mail vom ${time}` : `Mail geöffnet am ${time}`;
  }

  /** Fehlende Adressen lassen sich direkt in der Liste ergänzen. */
  createEmailInput(short) {
    const input = el('input', {
      type: 'email', required: true, placeholder: 'E-Mail fehlt', 'aria-label': `E-Mail für ${short}`
    });
    const save = () => {
      input.value = input.value.trim();
      if (!input.reportValidity()) return;
      const teacher = this.store.findTeacher(short);
      this.store.saveItem('teachers', teacher ? { email: input.value }
        : { short, lastName: '', firstName: '', email: input.value }, teacher?.id);
      this.renderNotify();
      this.notifyContent.querySelector(`[data-teacher="${CSS.escape(short)}"] a`)?.focus();
    };
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') save();
    });
    return [el('div', { class: 'field' }, input),
      el('button', { class: 'btn', type: 'button', onclick: save }, 'Übernehmen')];
  }

  /**
   * Kopiert sofort im Klick: Der neue Mail-Tab nimmt der App den Fokus,
   * danach lehnen Browser den asynchronen Zugriff auf die Zwischenablage ab.
   */
  copyNow(text) {
    const focused = document.activeElement;
    // Im offenen Dialog sind nur Elemente innerhalb des Dialogs auswählbar.
    const area = el('textarea', { readonly: true, style: 'position:fixed;opacity:0', 'aria-hidden': 'true' });
    area.value = text;
    this.notifyDialog.append(area);
    area.select();
    const isCopied = document.execCommand('copy');
    area.remove();
    focused?.focus();
    return isCopied;
  }

  async copyMail(text, message) {
    try {
      if (!this.copyNow(text)) await navigator.clipboard.writeText(text);
      this.notifyStatus.textContent = message;
    } catch {
      this.notifyStatus.textContent = 'Der Browser erlaubt das Kopieren nicht. Bitte den Text von Hand übertragen.';
    }
  }
});
