(function () {
  var RANDOMISH = /^(css|r|_|jsx|sc)-?[a-z0-9]{4,}$/i;

  function isTextControl(el) {
    return el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;
  }
  function editable(el) {
    return isTextControl(el) || el.isContentEditable;
  }
  function roleOf(el) {
    var r = el.getAttribute('role');
    if (r) return r;
    if (el instanceof HTMLTextAreaElement) return 'textbox';
    if (el instanceof HTMLInputElement) {
      var t = (el.getAttribute('type') || 'text').toLowerCase();
      if (t === 'text' || t === 'search' || t === 'email' || t === 'url' || t === 'tel') return 'textbox';
      return null;
    }
    if (el.isContentEditable) return 'textbox';
    return null;
  }
  function stableId(id) {
    if (!id) return null;
    if (RANDOMISH.test(id)) return null;
    if (/[0-9]{4,}/.test(id)) return null;
    return id;
  }
  function brief(el) {
    return {
      tag: el.tagName.toLowerCase(),
      role: roleOf(el),
      aria: el.getAttribute('aria-label') || null,
      tid: el.getAttribute('data-testid') || null
    };
  }
  function describe(el) {
    var b = brief(el);
    b.ce = !!el.isContentEditable && !isTextControl(el);
    b.ph = el.getAttribute('placeholder') || null;
    b.name = el.getAttribute('name') || null;
    b.id = stableId(el.id);
    return b;
  }
  function informative(b) {
    return !!(b.aria || b.tid || b.role);
  }
  function ancestors(el) {
    var out = [];
    var p = el.parentElement;
    while (p && p !== document.body && out.length < 8) {
      var b = brief(p);
      if (informative(b)) out.push(b);
      p = p.parentElement;
    }
    return out;
  }
  function cssOf(el) {
    var t = el.tagName.toLowerCase();
    var tid = el.getAttribute('data-testid');
    if (tid) return t + '[data-testid="' + tid + '"]';
    var a = el.getAttribute('aria-label');
    if (a) return t + '[aria-label="' + a + '"]';
    var r = el.getAttribute('role');
    if (r) return t + '[role="' + r + '"]';
    return t;
  }
  function generate(el) {
    var d = describe(el);
    d.v = 1;
    d.anc = ancestors(el).slice(0, 5);
    d.text = isTextControl(el) ? null : ((el.textContent || '').trim().slice(0, 40) || null);
    d.css = cssOf(el);
    d.origin = location.origin;
    d.path = location.pathname;
    return d;
  }
  function visible(el) {
    return el.getClientRects().length > 0;
  }
  function score(loc, el) {
    var d = describe(el);
    var got = 0;
    var max = 0;
    function f(w, present, match) {
      if (present) { max += w; if (match) got += w; }
    }
    f(30, loc.tid, d.tid === loc.tid);
    f(25, loc.aria, d.aria === loc.aria);
    f(20, loc.ph, d.ph === loc.ph);
    f(10, loc.name, d.name === loc.name);
    f(10, loc.id, d.id === loc.id);
    f(10, loc.role, d.role === loc.role);
    f(10, loc.tag, d.tag === loc.tag);
    f(5, true, d.ce === loc.ce);
    if (loc.text) {
      max += 10;
      if ((el.textContent || '').trim().slice(0, 40) === loc.text) got += 10;
    }
    var anc = ancestors(el);
    (loc.anc || []).forEach(function (a) {
      max += 4;
      var hit = anc.some(function (b) {
        return b.tag === a.tag && b.aria === a.aria && b.tid === a.tid && b.role === a.role;
      });
      if (hit) got += 4;
    });
    return max ? got / max : 0;
  }
  // query through OPEN shadow roots (closed roots are unreachable for content scripts by design)
  function deepAll(root, sel, out) {
    out = out || [];
    [].slice.call(root.querySelectorAll(sel)).forEach(function (e) { out.push(e); });
    [].slice.call(root.querySelectorAll('*')).forEach(function (e) {
      if (e.shadowRoot) deepAll(e.shadowRoot, sel, out);
    });
    return out;
  }
  function relocate(loc, root) {
    root = root || document;
    var all = deepAll(root, 'textarea,input,[contenteditable],[role=textbox]');
    var cands = all.filter(function (el) { return editable(el) || el.getAttribute('role') === 'textbox'; }).filter(visible);
    var scored = cands.map(function (el) { return { el: el, s: score(loc, el) }; });
    scored.sort(function (a, b) { return b.s - a.s; });
    if (!scored.length) return { status: 'notfound', ratio: 0, gap: 0, n: 0, el: null };
    var best = scored[0];
    var second = scored[1] ? scored[1].s : 0;
    var gap = best.s - second;
    var status;
    if (best.s < 0.6) status = 'notfound';
    else if (gap < 0.15) status = 'ambiguous';
    else status = 'ok';
    return { status: status, ratio: best.s, gap: gap, n: scored.length, el: best.el };
  }

  window.RM_LOCATOR = { generate: generate, relocate: relocate };
})();
