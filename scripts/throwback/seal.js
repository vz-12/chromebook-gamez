/* ===========================================================================
   THROWBACK — THE SEAL (a one-day prank: the game is 1.6.4 again)

   Runs first in throwback.html, before anything of 1.6.4's own, and in
   onepointoh/first-throwback.html ahead of ONE POINT OH's seal. 1.6.4 is
   older than today's saves and today's Worker, and as built it would do harm:
   its merge keeps only the fields it knew in October, so a save it wrote or
   synced would lose everything added since. So nothing it does may outlast
   the page:

     1. STORAGE. localStorage and sessionStorage read through to what is there
        (your callsign, your unlocks), but every write, removal and clear lands
        in this page's memory only. Close the tab and it never happened.
     2. COOKIES. The same: read through, written to memory (FIRST FLIGHT's).
     3. DATABASES. No IndexedDB (1.6.4's Fireproof save), no Cache Storage, no
        service worker.
     4. THE WORKER. Nothing is sent to any /api/ path, on any host: no boards,
        no account, no cloud save, no rooms, no tales, no vault. Nor to esm.sh.
        Any other non-GET to this site is refused too. The game plays offline.
        Other hosts (the fonts, the ad) are left alone.
     5. THE DAY. Top window only: past UNTIL the page sends you back to the
        game, and while it runs the address reads '/' as the real game's does.

   THROWBACK_SEAL is for the test (scripts/throwback-test.mjs): what was kept
   from the browser, by kind. UNTIL is written in by scripts/throwback-build.mjs
   and must match the gate at the top of index.html.
   ========================================================================= */
(function () {
  'use strict';
  var UNTIL = '__THROWBACK_UNTIL__';
  var kept = { storage: 0, cookies: 0, refused: [] };
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

  /* 1. STORAGE. An overlay per Storage object: a value, or null for a key
     removed here. clear() hides everything underneath. */
  var S = window.Storage && Storage.prototype;
  if (S) {
    var real = { get: S.getItem, key: S.key, len: Object.getOwnPropertyDescriptor(S, 'length') };
    var overlays = new WeakMap();
    var ov = function (st) {
      var o = overlays.get(st);
      if (!o) { o = { map: new Map(), cleared: false }; overlays.set(st, o); }
      return o;
    };
    var keys = function (st) {
      var o = ov(st), out = [], seen = new Set();
      if (!o.cleared && real.len && real.len.get) {
        var n = real.len.get.call(st);
        for (var i = 0; i < n; i++) {
          var k = real.key.call(st, i);
          if (k !== null && !o.map.has(k)) { out.push(k); seen.add(k); }
        }
      }
      o.map.forEach(function (v, k) { if (v !== null && !seen.has(k)) out.push(k); });
      return out;
    };
    S.getItem = function (k) {
      k = String(k);
      var o = ov(this);
      if (o.map.has(k)) return o.map.get(k);
      return o.cleared ? null : real.get.call(this, k);
    };
    S.setItem = function (k, v) { kept.storage++; ov(this).map.set(String(k), String(v)); };
    S.removeItem = function (k) { kept.storage++; ov(this).map.set(String(k), null); };
    S.clear = function () { kept.storage++; var o = ov(this); o.map.clear(); o.cleared = true; };
    S.key = function (i) { var ks = keys(this); i = Number(i); return i >= 0 && i < ks.length ? ks[i] : null; };
    try { Object.defineProperty(S, 'length', { configurable: true, get: function () { return keys(this).length; } }); } catch (e) {}
  }

  /* 2. COOKIES. Read through, with this page's own writes laid over them. */
  var CD = window.Document && Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
  if (CD && CD.get) {
    var jar = new Map();                        // name -> value, or null if deleted here
    try {
      Object.defineProperty(document, 'cookie', {
        configurable: true,
        get: function () {
          var have = new Map();
          String(CD.get.call(document) || '').split(/;\s*/).forEach(function (kv) {
            if (!kv) return;
            var i = kv.indexOf('=');
            have.set(i < 0 ? kv : kv.slice(0, i), i < 0 ? '' : kv.slice(i + 1));
          });
          jar.forEach(function (v, n) { if (v === null) have.delete(n); else have.set(n, v); });
          var out = [];
          have.forEach(function (v, n) { out.push(n + '=' + v); });
          return out.join('; ');
        },
        set: function (s) {
          kept.cookies++;
          s = String(s);
          var parts = s.split(';'), first = parts[0], i = first.indexOf('=');
          var name = (i < 0 ? first : first.slice(0, i)).trim(), value = i < 0 ? '' : first.slice(i + 1);
          var gone = false;
          for (var p = 1; p < parts.length; p++) {
            var m = /^\s*([a-z-]+)\s*=\s*(.*)$/i.exec(parts[p]);
            if (!m) continue;
            var at = m[1].toLowerCase();
            if (at === 'max-age' && Number(m[2]) <= 0) gone = true;
            if (at === 'expires' && Date.parse(m[2]) <= Date.now()) gone = true;
          }
          jar.set(name, gone ? null : value);
        }
      });
    } catch (e) {}
  }

  /* 3. DATABASES. */
  var none = function (name) {
    try { Object.defineProperty(window, name, { configurable: true, get: function () { return undefined; } }); } catch (e) {}
  };
  none('indexedDB');
  none('caches');
  try {
    if (window.ServiceWorkerContainer)
      ServiceWorkerContainer.prototype.register = function () {
        kept.refused.push('serviceWorker');
        return Promise.reject(new TypeError('throwback: no service worker'));
      };
  } catch (e) {}

  /* 4. THE WORKER. */
  var allowed = function (u, method) {
    var url;
    try { url = new URL(String(u && u.url || u), location.href); } catch (e) { return false; }
    if (/^\/api(\/|$)/.test(url.pathname)) return false;      // the Worker, on any host
    if (/(^|\.)esm\.sh$/.test(url.hostname)) return false;     // 1.6.4's Fireproof
    if (url.origin !== location.origin) return true;           // the fonts, the ad
    var m = String(method || (u && u.method) || 'GET').toUpperCase();
    return m === 'GET' || m === 'HEAD';
  };
  var refuse = function (what) {
    kept.refused.push(what);
    return new TypeError('Failed to fetch');
  };
  if (window.fetch) {
    var F = window.fetch;
    window.fetch = function (u, opt) {
      if (!allowed(u, opt && opt.method)) return Promise.reject(refuse('fetch ' + String(u && u.url || u)));
      return F.apply(this, arguments);
    };
  }
  try {
    if (navigator.sendBeacon) {
      var B = navigator.sendBeacon;
      navigator.sendBeacon = function (u) {
        if (!allowed(u, 'POST')) { refuse('beacon ' + u); return false; }
        return B.apply(navigator, arguments);
      };
    }
  } catch (e) {}
  if (window.XMLHttpRequest) {
    var XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (m, u) {
      this.__throwbackOk = allowed(u, m);
      if (!this.__throwbackOk) refuse('xhr ' + u);
      return XO.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      if (this.__throwbackOk === false) {
        var x = this;
        setTimeout(function () { try { x.dispatchEvent(new ProgressEvent('error')); } catch (e) {} }, 0);
        return;
      }
      return XS.apply(this, arguments);
    };
  }
  if (window.WebSocket) {
    var W = window.WebSocket;
    var Sealed = function (u) {
      var url;
      try { url = new URL(String(u), location.href); } catch (e) { url = null; }
      if (!url || url.hostname === location.hostname || /^\/api(\/|$)/.test(url.pathname))
        throw refuse('websocket ' + u);
      return new (Function.prototype.bind.apply(W, [null].concat([].slice.call(arguments))))();
    };
    Sealed.prototype = W.prototype;
    ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k) { if (own(W, k)) Sealed[k] = W[k]; });
    window.WebSocket = Sealed;
  }

  /* 5. THE DAY. */
  if (window.top === window) {
    if (!(Date.now() < Date.parse(UNTIL))) {
      location.replace('/' + location.search + location.hash);
    } else if (location.pathname !== '/') {
      try { history.replaceState(history.state, '', '/' + location.search + location.hash); } catch (e) {}
    }
  }

  window.THROWBACK_SEAL = { until: UNTIL, kept: kept };
})();
