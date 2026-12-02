(function () {
  var TEXT = 'ReplyMate lab test, not sent';
  var COMPOSER = '[data-testid="tweetTextarea_0"]';
  var BUTTONS = '[data-testid="tweetButton"],[data-testid="tweetButtonInline"]';

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function norm(s) { return String(s).split('\r\n').join('\n').replace(/\n+/g, '\n').trim(); }
  // X may move the composer into a dialog when the inline box is focused: always re-resolve.
  function scope() { return document.querySelector('[role="dialog"]') || document; }
  function composer() { return scope().querySelector(COMPOSER); }
  function where() { return document.querySelector('[role="dialog"]') ? 'dialog' : 'page'; }
  function readBack(el) { return el ? (el.innerText || el.textContent || '') : ''; }
  function buttons() {
    return [].slice.call(scope().querySelectorAll(BUTTONS)).map(function (b) {
      return { testid: b.getAttribute('data-testid'), enabled: !b.disabled && b.getAttribute('aria-disabled') !== 'true' };
    });
  }
  function anyEnabled() { return buttons().some(function (b) { return b.enabled; }); }
  function selectAll(el) {
    el.focus();
    var s = window.getSelection();
    var r = document.createRange();
    r.selectNodeContents(el);
    s.removeAllRanges();
    s.addRange(r);
  }

  var RUNGS = {
    'paste': function (el) {
      selectAll(el);
      var dt = new DataTransfer();
      dt.setData('text/plain', TEXT);
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    },
    'exec-command': function (el) {
      selectAll(el);
      document.execCommand('insertText', false, TEXT);
    },
    'before-input': function (el) {
      selectAll(el);
      el.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: TEXT, bubbles: true, cancelable: true }));
    }
  };

  async function probe() {
    var el = composer();
    if (!el) return { ok: false, error: 'no composer found: open a post page and click into the reply box first' };
    if (norm(readBack(el)) !== '') return { ok: false, error: 'composer is not empty: clear it first (Ctrl+A, Backspace). The probe refuses to overwrite your text.' };
    var tried = [];
    var names = ['paste', 'exec-command', 'before-input'];
    for (var i = 0; i < names.length; i++) {
      var s = names[i];
      el = composer();
      if (!el) { tried.push({ s: s, error: 'composer vanished before this rung', where: where() }); break; }
      try { RUNGS[s](el); } catch (e) { tried.push({ s: s, error: String(e && e.message || e), where: where() }); continue; }
      await sleep(250);
      var el2 = composer();
      var rb = !!el2 && norm(readBack(el2)) === norm(TEXT);
      var btns = buttons();
      var sig = btns.some(function (b) { return b.enabled; });
      tried.push({ s: s, rb: rb, sig: sig, where: where(), path: location.pathname, buttons: btns });
      if (rb && sig) {
        await sleep(300);
        var still = !!composer() && norm(readBack(composer())) === norm(TEXT) && anyEnabled();
        return { ok: still, used: s, stable: still, tried: tried, note: 'Stopped at the first rung that passed all checks, so only this rung wrote the text.' };
      }
    }
    return { ok: false, used: null, fallback: 'copy', tried: tried };
  }

  function mount() {
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647;width:300px;background:#fff;color:#000;border:1px solid #888;border-radius:6px;padding:6px;font:12px/1.4 sans-serif';
    var btn = document.createElement('button');
    btn.textContent = 'ReplyMate paste probe v2 (click the reply box first, then press once)';
    btn.style.cssText = 'width:100%;font:12px sans-serif;cursor:pointer';
    var out = document.createElement('pre');
    out.style.cssText = 'max-height:240px;overflow:auto;margin:6px 0 0;white-space:pre-wrap;font:11px/1.3 monospace';
    out.textContent = 'Steps: 1) open a public post, 2) click INTO the reply box (a dialog may open), 3) press the button once.';
    var busy = false;
    btn.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      out.textContent = 'running...';
      probe().then(function (res) {
        out.textContent = JSON.stringify(res, null, 1) + '\n\nNow clear the box yourself (Ctrl+A, Backspace) and close the dialog; choose Discard if asked. This probe never clicks Reply.';
        busy = false;
      }, function (e) {
        out.textContent = 'probe error: ' + String(e && e.message || e);
        busy = false;
      });
    });
    box.appendChild(btn);
    box.appendChild(out);
    document.documentElement.appendChild(box);
  }
  mount();
})();
