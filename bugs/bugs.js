/* ===========================================================================
   VOIDRUNNER — the bug reports page (/bugs/)

   Asks GET /api/bug?list=1 (src/bug.js) for what players sent from REPORT A
   BUG, newest first, a page at a time, and shows each one: what they wrote,
   what kind of bug they said it was, where the game was (the run's pilot,
   sector, wave and seed, the screen, the version, the device and browser)
   and the script errors the page had caught. Each is marked off with one
   press (FIXED, WON'T FIX, DUPLICATE, or open again), can carry a note,
   and can be deleted (spam, or something personal written in it).

   The tab, the search and the period stay in the address, so a view can be
   passed to another admin; /bugs/#12 opens report #12 (the link an alert
   carries, BUG_WEBHOOK). Only an admin's account gets anything; everyone
   else is told why. Every word from the server goes in as text, never as
   markup.
   ========================================================================= */
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  // the statuses (STATUSES in src/bug.js), and the tabs, as people read them
  const TABS = [['open', 'OPEN'], ['fixed', 'FIXED'], ['wontfix', 'WON\'T FIX'], ['dupe', 'DUPLICATE'], ['all', 'ALL']];
  const STATUS_NAME = { open: 'OPEN', fixed: 'FIXED', wontfix: 'WON\'T FIX', dupe: 'DUPLICATE' };
  // the kinds (KINDS in src/bug.js), as the game's form offers them
  const KIND_NAME = { crash: 'CRASHED / FROZE', stuck: 'STUCK', gameplay: 'GAMEPLAY / BALANCE', visual: 'LOOKS WRONG',
                      sound: 'SOUND / MUSIC', controls: 'CONTROLS', save: 'SAVE / ACCOUNT', other: 'SOMETHING ELSE' };
  const PILOTS = { runner: 'VOIDRUNNER', ember: 'EMBER', hacker: 'THE HACKER', melee: 'THE VAGRANT', stitches: 'STITCHES' };
  const MODES = { run: 'ordinary run', daily: 'daily run', rush: 'boss rush', chal: 'challenge', event: 'event area', freeplay: 'freeplay' };
  const DEVICES = { mouse: 'mouse & keys', touch: 'touch', pad: 'gamepad' };

  /* ------------------------------ the state ------------------------------ */
  const view = { status: 'open', q: '', days: '0' };
  let counts = null, last = 0;
  function fromUrl() {
    const u = new URLSearchParams(location.search);
    if (TABS.some(t => t[0] === u.get('status'))) view.status = u.get('status');
    if (u.has('q')) view.q = u.get('q');
    if (u.has('days')) view.days = u.get('days');
    // a link to one report (/bugs/#12): it, whatever it is marked
    const h = /^#(\d{1,9})$/.exec(location.hash);
    if (h) { view.q = '#' + h[1]; view.status = 'all'; }
  }
  function query() {
    const u = new URLSearchParams();
    if (view.status !== 'open') u.set('status', view.status);
    if (view.q) u.set('q', view.q);
    if (view.days !== '0') u.set('days', view.days);
    return u;
  }

  /* ------------------------------ the words ------------------------------ */
  function ago(t) {
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' d ago';
    return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const when = t => new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  // the browser's own long name, cut to what tells one apart: Chrome 131 on a Chromebook
  function browserOf(ua) {
    if (!ua) return '';
    const os = /CrOS/.test(ua) ? 'ChromeOS' : /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS'
      : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
    const m = /(Edg|OPR|Firefox|CriOS|Chrome|Version)\/(\d+)/.exec(ua);
    const name = m ? ({ Edg: 'Edge', OPR: 'Opera', CriOS: 'Chrome', Version: 'Safari' }[m[1]] || m[1]) + ' ' + m[2] : '';
    return [name, os].filter(Boolean).join(' on ') || ua.slice(0, 60);
  }

  /* ------------------------------ the asking ------------------------------ */
  async function api(method, params, body) {
    const o = { method, cache: 'no-store', credentials: 'same-origin' };
    if (body) { o.headers = { 'content-type': 'application/json' }; o.body = JSON.stringify(body); }
    let r, d = null;
    try { r = await fetch('/api/bug' + (params ? '?' + params : ''), o); d = await r.json().catch(() => null); }
    catch (e) { r = null; }
    return { status: r ? r.status : 0, d };
  }
  async function act(rep, body, card) {
    for (const b of card.querySelectorAll('button')) b.disabled = true;
    const r = await api('POST', '', Object.assign({ id: rep.id }, body));
    for (const b of card.querySelectorAll('button')) b.disabled = false;
    if (r.status === 200 && r.d) return r.d;
    flash(card, r.status === 404 ? 'That report is gone, or you are signed out.' : 'Couldn\'t save that just now. Try again.');
    return null;
  }
  function flash(card, text) {
    const m = card.querySelector('.say');
    if (!m) return;
    m.textContent = text;
    clearTimeout(m.t);
    m.t = setTimeout(() => { m.textContent = ''; }, 4000);
  }

  /* ------------------------------ a report ------------------------------ */
  function chip(text, title, cls) {
    const c = el('span', 'chip' + (cls ? ' ' + cls : ''), text);
    if (title) c.title = title;
    return c;
  }
  function card(rep) {
    const c = rep.ctx || {};
    const box = el('article', 'rep s-' + rep.status);
    box.id = 'r' + rep.id;

    const head = el('div', 'head');
    const num = el('a', 'num', '#' + rep.id);
    num.href = '#' + rep.id;
    num.title = 'A link to this report';
    head.append(num, chip(KIND_NAME[rep.kind] || rep.kind.toUpperCase(), 'What the player said it was', 'kind'));
    const t = el('time', 'when', ago(rep.at));
    t.dateTime = new Date(rep.at).toISOString();
    t.title = when(rep.at);
    head.append(t, el('span', 'st', STATUS_NAME[rep.status] || rep.status));
    box.appendChild(head);

    box.appendChild(el('p', 'text', rep.text));

    // where the game was
    const where = el('div', 'where');
    const run = c.run === 'now' ? 'IN A RUN' : c.run === 'last' ? 'AFTER A RUN' : '';
    if (run) where.appendChild(chip(run, c.run === 'now' ? 'Sent from inside the run described here' : 'Sent off a run: this was their last one'));
    if (rep.pilot) where.appendChild(chip(PILOTS[rep.pilot] || rep.pilot.toUpperCase(), 'Pilot'));
    if (rep.mode) where.appendChild(chip(MODES[rep.mode] || rep.mode, 'Mode'));
    if (rep.sector) where.appendChild(chip(rep.sector + (c.loop ? ' ×' + (c.loop + 1) : ''), 'Sector'));
    if (c.wave) where.appendChild(chip('wave ' + c.wave, 'Wave'));
    if (c.boss) where.appendChild(chip(c.boss, 'The boss that was up'));
    if (c.time) where.appendChild(chip(Math.floor(c.time / 60) + ':' + String(c.time % 60).padStart(2, '0'), 'How long the run had gone'));
    if (c.coop) where.appendChild(chip('co-op'));
    if (c.hard) where.appendChild(chip('escalated', 'HARDENED: the escalated game'));
    if (c.seed) where.appendChild(chip('seed ' + c.seed, 'The run\'s seed: the same seed rolls the same run'));
    if (rep.screen) where.appendChild(chip('on ' + rep.screen, 'The screen it was sent from'));
    if (where.childNodes.length) box.appendChild(where);

    const on = el('div', 'where dim');
    if (rep.ver) on.appendChild(chip('v' + rep.ver + (rep.beta ? ' beta' : ''), 'The game\'s version'));
    if (rep.device) on.appendChild(chip(DEVICES[rep.device] || rep.device, 'Played with'));
    if (c.browser) on.appendChild(chip(browserOf(c.browser), c.browser));
    if (c.size) on.appendChild(chip(c.size, 'Window size, and pixel ratio'));
    if (c.fps) on.appendChild(chip(c.fps + ' fps', 'Frames a second, on average'));
    if (c.fx) on.appendChild(chip(c.fx, 'Visual effects on'));
    on.appendChild(chip(c.signedIn ? 'signed in' : 'guest'));
    on.appendChild(chip('player ' + rep.who.slice(0, 6), 'The same player sends the same code: their reports can be told apart, but not who they are'));
    box.appendChild(on);

    if (c.errors && c.errors.length) {
      const d = el('details', 'errs');
      d.appendChild(el('summary', '', c.errors.length + ' script error' + (c.errors.length === 1 ? '' : 's') + ' caught before it was sent'));
      const pre = el('pre');
      pre.textContent = c.errors.join('\n');
      d.appendChild(pre);
      box.appendChild(d);
    }

    // the note, and who marked it
    const foot = el('div', 'foot');
    if (rep.status !== 'open' && rep.doneAt)
      foot.appendChild(el('p', 'done', (STATUS_NAME[rep.status] || rep.status) + ' · ' + (rep.doneBy || 'an admin') + ' · ' + ago(rep.doneAt)));
    const note = el('textarea', 'note-in');
    note.rows = 1; note.maxLength = 500; note.placeholder = 'A note (what was done, where it went, a duplicate of #…)';
    note.value = rep.note || '';
    note.setAttribute('aria-label', 'Note on report #' + rep.id);
    const save = el('button', 'small', 'SAVE NOTE');
    save.type = 'button'; save.hidden = true;
    note.addEventListener('input', () => { save.hidden = note.value === (rep.note || ''); });
    save.addEventListener('click', async () => {
      const d = await act(rep, { act: 'set', note: note.value }, box);
      if (d) { rep.note = d.report.note; note.value = rep.note; save.hidden = true; flash(box, 'Note saved.'); }
    });
    const nrow = el('div', 'nrow');
    nrow.append(note, save);
    foot.appendChild(nrow);

    const acts = el('div', 'acts');
    const mark = (status, label, cls) => {
      const b = el('button', cls || '', label);
      b.type = 'button';
      b.addEventListener('click', async () => {
        const was = rep.status;
        const d = await act(rep, { act: 'set', status }, box);
        if (!d) return;
        if (counts) { counts[was] = Math.max(0, (counts[was] || 0) - 1); counts[status] = (counts[status] || 0) + 1; tabs(); }
        Object.assign(rep, d.report);
        box.replaceWith(card(rep));
      });
      return b;
    };
    if (rep.status === 'open') acts.append(mark('fixed', 'MARK FIXED', 'go'), mark('wontfix', 'WON\'T FIX'), mark('dupe', 'DUPLICATE'));
    else acts.append(mark('open', 'OPEN AGAIN'));
    const del = el('button', 'danger', 'DELETE');
    del.type = 'button';
    del.title = 'Gone for good: spam, or something personal written in it';
    del.addEventListener('click', async () => {
      if (!confirm('Delete report #' + rep.id + ' for good? This cannot be undone.')) return;
      const d = await act(rep, { act: 'delete' }, box);
      if (!d) return;
      if (counts) { counts[rep.status] = Math.max(0, (counts[rep.status] || 0) - 1); tabs(); }
      box.remove();
    });
    acts.append(el('span', 'say'), del);
    foot.appendChild(acts);
    box.appendChild(foot);
    return box;
  }

  /* ------------------------------ the page ------------------------------ */
  function tabs() {
    const T = $('tabs');
    T.replaceChildren();
    const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
    for (const [k, name] of TABS) {
      const b = el('button', 'tab' + (view.status === k ? ' on' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', view.status === k ? 'true' : 'false');
      b.append(document.createTextNode(name), el('span', 'n', String(counts ? (k === 'all' ? total : counts[k] || 0) : '')));
      b.addEventListener('click', () => { if (view.status !== k) { typed(); view.status = k; load(); } });
      T.appendChild(b);
    }
    T.hidden = false;
    $('sub').textContent = counts ? counts.open + ' OPEN  ·  ' + total + ' IN ALL' + (view.days !== '0' ? '  ·  LAST ' + view.days + ' DAYS' : '') : '';
  }
  function say(text, cls, again) {
    const n = $('note');
    n.className = 'note' + (cls ? ' ' + cls : '');
    n.replaceChildren(document.createTextNode(text));
    if (again) {
      const b = el('button', '', 'TRY AGAIN');
      b.type = 'button';
      b.addEventListener('click', () => load());
      n.appendChild(el('br'));
      n.appendChild(b);
    }
    n.hidden = false;
  }

  let asking = 0;
  async function load(more) {
    const mine = ++asking;
    if (!more) {
      last = 0;
      const u = query().toString();
      history.replaceState(null, '', location.pathname + (u ? '?' + u : '') + (/^#\d+$/.test(location.hash) && view.q === location.hash ? location.hash : ''));
      $('sub').textContent = 'LOADING…';
    }
    const q = query(); q.set('list', '1'); q.set('status', view.status);
    if (more && last) q.set('before', String(last));
    const r = await api('GET', q.toString());
    if (mine !== asking) return;
    $('note').hidden = true;
    if (r.status === 404) {
      $('sub').textContent = 'ADMINS ONLY';
      $('tabs').hidden = true; $('controls').hidden = true; $('reports').replaceChildren(); $('more').hidden = true;
      say('These reports are for VOIDRUNNER\'s admins. Sign in to an account with the dev perk in the game (ACCOUNT), on this same address, then reload this page.', 'big');
      return;
    }
    if (!r.d || !Array.isArray(r.d.reports)) {
      $('sub').textContent = 'OFFLINE';
      say('The reports could not be fetched just now.', 'big bad', true);
      return;
    }
    counts = r.d.counts;
    tabs();
    $('controls').hidden = false;
    $('csv').href = '/api/bug?export=1' + (view.days !== '0' ? '&days=' + view.days : '');
    const R = $('reports');
    if (!more) R.replaceChildren();
    for (const rep of r.d.reports) R.appendChild(card(rep));
    if (r.d.reports.length) last = r.d.reports[r.d.reports.length - 1].id;
    $('more').hidden = !r.d.more;
    if (!R.childNodes.length) {
      const empty = view.q ? 'Nothing matches "' + view.q + '" here.'
        : view.status === 'open' ? 'No open reports. Everything sent has been dealt with.'
        : 'None here.';
      R.appendChild(el('p', 'note big', empty));
    }
    // a link to one report: there, and lit
    const h = /^#(\d+)$/.exec(location.hash);
    const hit = h && document.getElementById('r' + h[1]);
    if (hit && !more) { hit.classList.add('lit'); hit.scrollIntoView({ block: 'center' }); }
  }

  /* The search box is read as it is typed into, a moment after the last key;
     anything else that loads (a tab, the period) takes what is in it first,
     so words just typed, or just cleared, are never lost to it. */
  let typing = 0;
  function typed() {
    clearTimeout(typing);
    view.q = $('q').value.trim();
    // a link to one report (#12) stays only while its number is what is searched for
    if (location.hash && view.q !== location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  $('q').addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => { typed(); load(); }, 300); });
  $('days').addEventListener('change', e => { typed(); view.days = e.target.value; load(); });
  $('controls').addEventListener('submit', e => { e.preventDefault(); typed(); load(); });
  $('more').addEventListener('click', () => load(true));
  // the view from the address: on arrival, and when a link to one report is followed
  function arrive() { fromUrl(); $('q').value = view.q; $('days').value = view.days; load(); }
  addEventListener('hashchange', arrive);
  arrive();
})();
