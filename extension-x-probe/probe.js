(function () {
  var TEXT = 'ReplyMate lab test, not sent';
  var COMPOSER = '[data-testid="tweetTextarea_0"]';
  var SIGNAL = '[data-testid="tweetButtonInline"]';

  var panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483647;background:#fff;color:#111;border:1px solid #999;border-radius:8px;padding:8px;font:12px/1.4 sans-serif;max-width:340px;box-shadow:0 2px 8px rgba(0,0,0,.25)';
  var btn = document.createElement('button');
  btn.textContent = 'ReplyMate paste probe (types a test sentence, never sends)';
  btn.style.cssText = 'cursor:pointer;padding:4px 8px';
  var out = document.createElement('pre');
  out.style.cssText = 'margin:6px 0 0;white-space:pre-wrap;max-height:220px;overflow:auto';
  out.textContent = 'Open a public post page, click into nothing, then press the button once.';
  panel.appendChild(btn);
  panel.appendChild(out);
  document.documentElement.appendChild(panel);

  function show(t) { out.textContent = t; }

  btn.addEventListener('click', function () {
    var el = document.querySelector(COMPOSER);
    if (!el) { show('Reply box not found on this page. Open a public post page first.'); return; }
    if ((el.innerText || '').trim()) { show('Reply box is not empty. Clear it first: the probe refuses to overwrite your text.'); return; }
    show('running...');
    window.RM_PROBE_INSERT.run(el, TEXT, { signal: SIGNAL }).then(function (res) {
      var sb = document.querySelector(SIGNAL);
      var enabled = sb ? (!sb.disabled && sb.getAttribute('aria-disabled') !== 'true') : null;
      show(JSON.stringify({ ok: res.ok, used: res.used, fallback: res.fallback || null, tried: res.tried, replyButtonEnabledNow: enabled }, null, 1) +
        '\n\nNow clear the box yourself (Ctrl+A, then Backspace). This probe never clicks Reply.');
    }, function (e) { show('error: ' + String(e && e.message || e)); });
  });
})();
