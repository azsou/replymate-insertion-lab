(function () {
  function isTextControl(el) {
    return el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;
  }
  function readBack(el) {
    if (isTextControl(el)) return el.value;
    return el.innerText || el.textContent || '';
  }
  function norm(s) {
    return String(s).split('\r\n').join('\n').trim();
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

  function run(el, text, strategy) {
    var ladder;
    if (strategy === 'auto') {
      ladder = isTextControl(el) ? ['native-setter', 'exec-command'] : ['exec-command', 'paste', 'before-input'];
    } else {
      ladder = [strategy];
    }
    var tried = [];
    for (var i = 0; i < ladder.length; i++) {
      var s = ladder[i];
      try {
        S[s](el, text);
      } catch (e) {
        tried.push({ s: s, ok: false, err: String(e && e.message || e) });
        continue;
      }
      var rb = readBack(el);
      var ok = norm(rb) === norm(text);
      tried.push({ s: s, ok: ok, rb: String(rb).slice(0, 60) });
      if (ok) return { ok: true, used: s, tried: tried };
    }
    return { ok: false, used: null, tried: tried };
  }

  window.RM_INSERT = { run: run };
})();
