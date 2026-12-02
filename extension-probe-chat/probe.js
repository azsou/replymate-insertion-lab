(function () {
  'use strict';
  if (window.__rmProbeV3) return;
  window.__rmProbeV3 = true;

  var TEXT = 'ReplyMate lab test, not sent';
  var host = document.createElement('div');
  host.id = 'rm-probe-host';
  host.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647;font:12px/1.3 sans-serif;';
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>.b{background:#fff;color:#111;border:1px solid #888;border-radius:6px;padding:6px;width:300px;box-shadow:0 2px 8px rgba(0,0,0,.25)}button,select{font:12px sans-serif;margin-right:4px}pre{max-height:180px;overflow:auto;background:#f4f4f4;padding:4px;margin:6px 0 0;white-space:pre-wrap;font:11px monospace}#hint{margin-top:4px;color:#444}</style><div class='b'><div><select id='mode'><option value='auto'>auto</option><option value='paste'>paste only</option><option value='exec-command'>exec-command only</option><option value='before-input'>before-input only</option><option value='native-setter'>native-setter only</option></select><button id='run'>Run probe</button><button id='copy'>Copy result</button></div><div id='hint'>1) click INTO the reply/comment box. 2) press Run once. 3) clear the box yourself (Ctrl+A, Backspace). This probe never sends.</div><pre id='out'></pre></div>`;
  document.documentElement.appendChild(host);
  var out = root.getElementById('out');

  var last = null;
  function inPanel(e) { var p = e.composedPath ? e.composedPath() : []; return p.indexOf(host) >= 0; }
  function deep(e) { return (e.composedPath && e.composedPath()[0]) || e.target; }
  function isTC(el) { return !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && ['text', 'search', ''].indexOf((el.getAttribute('type') || '').toLowerCase()) >= 0)); }
  function isEd(el) { return !!el && el.nodeType === 1 && (isTC(el) || el.isContentEditable); }
  function hostOf(el) { if (isTC(el)) return el; var h = el; while (h.parentElement && h.parentElement.isContentEditable) h = h.parentElement; return h; }
  function track(e) { if (inPanel(e)) return; var t = deep(e); if (isEd(t)) last = hostOf(t); }
  document.addEventListener('focusin', track, true);
  document.addEventListener('mousedown', track, true);

  function visible(el) { return el.getClientRects().length > 0; }
  function strip(s) { return s.split(String.fromCharCode(0x200b)).join('').split(String.fromCharCode(0xfeff)).join('').split(String.fromCharCode(0xa0)).join(' '); }
  function readBack(el) {
    if (isTC(el)) return el.value;
    var c = el.cloneNode(true);
    [].slice.call(c.querySelectorAll('[contenteditable=false],[data-slate-placeholder],[data-placeholder]')).forEach(function (n) { n.remove(); });
    return strip(c.textContent || '');
  }
  function norm(s) { s = String(s).split('\r\n').join('\n').trim(); while (s.indexOf('\n\n') >= 0) s = s.split('\n\n').join('\n'); return s; }
  function settle(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function fw(el) {
    if (el.closest('[data-lexical-editor]')) return 'lexical';
    if (el.closest('[data-slate-editor]')) return 'slate';
    if (el.classList.contains('public-DraftEditor-content') || el.closest('.DraftEditor-root')) return 'draft';
    if (el.classList.contains('ProseMirror')) return 'prosemirror';
    if (el.classList.contains('ql-editor')) return 'quill';
    return isTC(el) ? 'native-' + el.tagName.toLowerCase() : 'unknown';
  }
  function describe(el) {
    return { tag: el.tagName.toLowerCase(), role: el.getAttribute('role'), ce: !!el.isContentEditable && !isTC(el), aria: el.getAttribute('aria-label'), ph: el.getAttribute('placeholder'), tid: el.getAttribute('data-testid'), framework: fw(el) };
  }
  function activeDeep() { var a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement; return a; }
  function resolve(el, d) {
    if (el && el.isConnected) return el;
    var a = activeDeep();
    if (isEd(a)) return hostOf(a);
    var list = [].slice.call(document.querySelectorAll('textarea,input,[contenteditable],[role=textbox]')).filter(function (x) { return isEd(x) && visible(x); });
    var dlg = document.querySelector('[role=dialog]');
    var best = null, bs = -1;
    list.forEach(function (x) {
      var s = 0;
      if (d.tid && x.getAttribute('data-testid') === d.tid) s += 3;
      if (d.aria && x.getAttribute('aria-label') === d.aria) s += 2;
      if (d.ph && x.getAttribute('placeholder') === d.ph) s += 2;
      if (d.role && x.getAttribute('role') === d.role) s += 1;
      if (dlg && dlg.contains(x)) s += 1;
      if (s > bs) { bs = s; best = x; }
    });
    return bs >= 2 ? best : null;
  }

  function scopeFor(el) {
    var d = el.closest('[role=dialog],form');
    if (d) return d;
    var p = el;
    for (var i = 0; i < 8 && p.parentElement; i++) p = p.parentElement;
    return p;
  }
  function key(b) { return (b.getAttribute('data-testid') || '') + '|' + (b.getAttribute('aria-label') || '') + '|' + (b.textContent || '').trim().slice(0, 12); }
  function enabled(b) { return !b.disabled && b.getAttribute('aria-disabled') !== 'true'; }
  function snap(scope) {
    var m = {};
    [].slice.call(scope.querySelectorAll('button,[role=button]')).forEach(function (b) { if (visible(b)) m[key(b)] = enabled(b); });
    return m;
  }
  function phCount(scope) {
    return [].slice.call(scope.querySelectorAll('[data-slate-placeholder],[data-placeholder],[class*=laceholder]')).filter(visible).length;
  }
  // flipped: a button that was disabled before is enabled now (strong).
  // appeared: no such flip, but a new enabled button showed up after the text went in (weaker, the page reacted).
  function sigState(before, after) {
    var dis = Object.keys(before).filter(function (k) { return before[k] === false; });
    var fl = dis.filter(function (k) { return after[k] === true; });
    if (fl.length) return { state: 'flipped', flipped: fl.slice(0, 5) };
    var ap = Object.keys(after).filter(function (k) { return !(k in before) && after[k] === true; });
    if (ap.length) return { state: 'appeared', flipped: ap.slice(0, 5) };
    return { state: dis.length ? 'not-flipped' : 'unknown', flipped: [] };
  }

  function selAll(el) {
    el.focus();
    if (isTC(el)) { el.select(); return; }
    var s = window.getSelection(), r = document.createRange();
    r.selectNodeContents(el); s.removeAllRanges(); s.addRange(r);
  }
  var RUNGS = {
    'native-setter': function (el) {
      if (!isTC(el)) throw new Error('not a text control');
      var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      el.focus();
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, TEXT);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    },
    'paste': function (el) {
      selAll(el);
      var dt = new DataTransfer();
      dt.setData('text/plain', TEXT);
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    },
    'exec-command': function (el) {
      selAll(el);
      if (!document.execCommand('insertText', false, TEXT)) throw new Error('execCommand returned false');
    },
    'before-input': function (el) {
      selAll(el);
      el.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: TEXT, bubbles: true, cancelable: true }));
      el.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: TEXT, bubbles: true }));
    }
  };

  function show(o) { out.textContent = JSON.stringify(o, null, 2); }
  var busy = false;
  async function run() {
    if (busy) return;
    busy = true;
    try {
      var mode = root.getElementById('mode').value;
      var el = last && last.isConnected ? last : null;
      if (!el) { var a = activeDeep(); if (isEd(a)) el = hostOf(a); }
      if (!el) { show({ ok: false, verdict: 'no-editable', note: 'Click INTO the reply/comment box first, then press Run.' }); return; }
      if (norm(readBack(el)) !== '') { show({ ok: false, verdict: 'refused', note: 'The box is not empty. Clear it first; the probe never overwrites your text.' }); return; }
      var d = describe(el);
      var before = snap(scopeFor(el));
      var phBefore = phCount(scopeFor(el));
      var ladder = mode === 'auto' ? (isTC(el) ? ['native-setter', 'exec-command', 'paste'] : ['paste', 'exec-command', 'before-input']) : [mode];
      var tried = [], used = null, verdict = 'failed';
      for (var i = 0; i < ladder.length; i++) {
        var r = ladder[i], rec = { s: r };
        try { el = resolve(el, d) || el; RUNGS[r](el); } catch (err) { rec.err = String((err && err.message) || err); tried.push(rec); continue; }
        await settle(150);
        var e2 = resolve(el, d);
        var rb = !!e2 && norm(readBack(e2)) === norm(TEXT);
        await settle(300);
        var e3 = resolve(e2 || el, d);
        var stable = !!e3 && norm(readBack(e3)) === norm(TEXT);
        var sg = e3 ? sigState(before, snap(scopeFor(e3))) : { state: 'unknown', flipped: [] };
        if ((sg.state === 'unknown' || sg.state === 'not-flipped') && e3 && phBefore > 0 && phCount(scopeFor(e3)) === 0) sg = { state: 'placeholder-gone', flipped: [] };
        rec.rb = rb; rec.stable = stable; rec.signal = sg.state; rec.flipped = sg.flipped;
        rec.where = (e3 && e3.closest('[role=dialog]')) ? 'dialog' : 'page';
        tried.push(rec);
        if (rb && stable && sg.state === 'flipped') { used = r; verdict = 'verified'; break; }
        if (rb && stable && sg.state === 'appeared') { used = r; verdict = 'verified-appeared'; break; }
        if (rb && stable && sg.state === 'placeholder-gone') { used = r; verdict = 'verified-placeholder'; break; }
        if (rb && stable && sg.state === 'unknown') { used = r; verdict = 'dom-only-unverified'; break; }
        el = e3 || e2 || el;
      }
      var note = verdict === 'verified' ? 'Stopped at the first rung that passed all checks, so only this rung wrote the text. Clear the box yourself (Ctrl+A, Backspace). This probe never sends.'
        : verdict === 'verified-appeared' ? 'The text is in the box and a new enabled button appeared (see flipped). That is weaker than a disabled-to-enabled flip but shows the page reacted. Clear the box yourself.'
        : verdict === 'verified-placeholder' ? 'The text is in the box and the placeholder text disappeared, so the editor reacted. Weaker than a button flip. Clear the box yourself.'
        : verdict === 'dom-only-unverified' ? 'Text is in the box but no button flipped or appeared, so app state is NOT verified. Look at the page: did a Send/Post button become active? Tell the chat. Clear the box yourself.'
        : 'No rung passed. Fallback would be copy-to-clipboard. Clear the box yourself.';
      show({ ok: verdict === 'verified' || verdict === 'verified-appeared' || verdict === 'verified-placeholder', verdict: verdict, used: used, host: location.hostname, path: location.pathname, element: d, tried: tried, note: note });
    } finally { busy = false; }
  }
  var runBtn = root.getElementById('run');
  var copyBtn = root.getElementById('copy');
  runBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
  copyBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
  runBtn.addEventListener('click', run);
  copyBtn.addEventListener('click', function () { try { navigator.clipboard.writeText(out.textContent); } catch (e) { /* ignore */ } });
})();
