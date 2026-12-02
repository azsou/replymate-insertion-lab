(function () {
  function isTextControl(el) {
    return el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;
  }
  function strip(s) {
    return s.split(String.fromCharCode(0x200b)).join('').split(String.fromCharCode(0xfeff)).join('').split(String.fromCharCode(0xa0)).join(' ');
  }
  function readBack(el) {
    if (isTextControl(el)) return el.value;
    var t = el.innerText || el.textContent || '';
    // editors such as Slate render the placeholder INSIDE the editable; do not count it as content
    var ph = el.querySelector('[data-slate-placeholder],[data-placeholder]');
    if (ph && ph.textContent) t = t.split(ph.textContent).join('');
    return strip(t);
  }
  // tolerant compare: CRLF and blank-line differences (paragraph editors) do not count as a mismatch
  function norm(s) {
    return String(s).split('\r\n').join('\n').replace(/\n+/g, '\n').trim();
  }
  function selectAll(el) {
    el.focus();
    if (isTextControl(el)) { el.select(); return; }
    var sel = window.getSelection();
    var r = document.createRange();
    r.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(r);
  }
  function settle(ms) {
    return new Promise(function (r) { setTimeout(r, ms || 80); });
  }
  // App-state signal: a hint element (e.g. the Send button) that must flip to enabled.
  function signalOn(sel) {
    if (!sel) return null;
    var b = document.querySelector(sel);
    if (!b) return null;
    return !b.disabled && b.getAttribute('aria-disabled') !== 'true';
  }

  var S = {
    'native-setter': function (el, text) {
      if (!isTextControl(el)) throw new Error('not a text control');
      var proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      var d = Object.getOwnPropertyDescriptor(proto, 'value');
      el.focus();
      d.set.call(el, text);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    },
    'exec-command': function (el, text) {
      selectAll(el);
      var ok = document.execCommand('insertText', false, text);
      if (!ok) throw new Error('execCommand returned false');
    },
    'paste': function (el, text) {
      selectAll(el);
      var dt = new DataTransfer();
      dt.setData('text/plain', text);
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    },
    'before-input': function (el, text) {
      selectAll(el);
      el.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: text, bubbles: true, cancelable: true }));
      el.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: text, bubbles: true }));
    },
    'direct-dom': function (el, text) {
      if (isTextControl(el)) el.value = text;
      else el.textContent = text;
    }
  };

  // Rung order for rich editors is paste FIRST: in PR #2 run 1, execCommand ran first and corrupted
  // Draft.js (removeChild error), so the later paste rung failed too. paste is harmless on editors that
  // ignore it (plain contenteditable), so it is the safest first try; execCommand is the riskier second.
  //
  // A strategy only counts as success when ALL hold:
  //  1) DOM readback equals the text, 2) the app-state signal flipped (when a signal selector is given),
  //  3) after a further settle the text is still there (editor did not revert it).
  // Otherwise try the next rung; if all fail, report fallback=copy (never claim success).
  async function run(el, text, strategy, opts) {
    opts = opts || {};
    var before = signalOn(opts.signal);
    var ladder;
    if (strategy === 'auto') {
      ladder = isTextControl(el) ? ['native-setter', 'exec-command'] : ['paste', 'exec-command', 'before-input'];
    } else {
      ladder = [strategy];
    }
    var tried = [];
    for (var i = 0; i < ladder.length; i++) {
      var s = ladder[i];
      try {
        S[s](el, text);
      } catch (e) {
        tried.push({ s: s, ok: false, rb: false, sig: null, err: String(e && e.message || e) });
        continue;
      }
      await settle(150);
      var rbOk = norm(readBack(el)) === norm(text);
      var sig = signalOn(opts.signal);
      var sigOk = (sig === null || before === true) ? true : sig === true;
      var ok = rbOk && sigOk;
      if (ok) {
        await settle(300);
        var stillThere = norm(readBack(el)) === norm(text);
        var sig2 = signalOn(opts.signal);
        var sigStill = (sig2 === null || before === true) ? true : sig2 === true;
        ok = stillThere && sigStill;
      }
      tried.push({ s: s, ok: ok, rb: rbOk, sig: sig });
      if (ok) return { ok: true, used: s, tried: tried };
    }
    return { ok: false, used: null, tried: tried, fallback: 'copy' };
  }

  window.RM_INSERT = { run: run };
})();
