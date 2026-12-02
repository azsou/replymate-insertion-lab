(function () {
  var root = document.documentElement;

  function cmd() {
    return JSON.parse(root.getAttribute('data-rm-cmd') || '{}');
  }
  function out(o) {
    root.setAttribute('data-rm-result', JSON.stringify(o));
  }
  function realTarget(e) {
    // composedPath()[0] is the true target even inside an open shadow root
    return (e.composedPath && e.composedPath()[0]) || e.target;
  }

  document.addEventListener('rm-insert', function () {
    var c;
    try { c = cmd(); } catch (e) { return out({ ok: false, error: 'bad cmd' }); }
    var el = document.querySelector(c.selector);
    if (!el) return out({ ok: false, error: 'no element' });
    Promise.resolve(window.RM_INSERT.run(el, c.text, c.strategy, { signal: c.signal })).then(out, function (e) {
      out({ ok: false, error: String(e && e.message || e) });
    });
  });

  document.addEventListener('rm-relocate', function () {
    try {
      var c = cmd();
      var r = window.RM_LOCATOR.relocate(c.loc);
      out({ status: r.status, ratio: r.ratio, gap: r.gap, n: r.n, id: r.el ? r.el.id : null });
    } catch (e) {
      out({ status: 'error', error: String(e && e.message || e) });
    }
  });

  // User element picker: hover highlight, click to pick, ArrowUp climbs a level, Esc cancels.
  var box = null;
  var current = null;
  function place() {
    if (!box || !current) return;
    var r = current.getBoundingClientRect();
    box.style.left = r.left + 'px';
    box.style.top = r.top + 'px';
    box.style.width = r.width + 'px';
    box.style.height = r.height + 'px';
  }
  function stop() {
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKey, true);
    if (box && box.parentNode) box.parentNode.removeChild(box);
    box = null;
  }
  function onMove(e) {
    var t = realTarget(e);
    if (t === box) return;
    current = t;
    place();
  }
  function onClick(e) {
    e.preventDefault();
    e.stopPropagation();
    var el = current || realTarget(e);
    root.setAttribute('data-rm-picked', JSON.stringify(window.RM_LOCATOR.generate(el)));
    stop();
  }
  function onKey(e) {
    if (e.key === 'ArrowUp' && current && current.parentElement) {
      e.preventDefault();
      current = current.parentElement;
      place();
    } else if (e.key === 'Escape') {
      root.setAttribute('data-rm-picked', 'cancel');
      stop();
    }
  }
  document.addEventListener('rm-pick-start', function () {
    root.removeAttribute('data-rm-picked');
    stop();
    box = document.createElement('div');
    box.setAttribute('data-rm-overlay', '1');
    box.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483647;outline:2px solid #2f6fed;background:rgba(47,111,237,.12);';
    root.appendChild(box);
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);
    out({ status: 'armed' });
  });
})();
