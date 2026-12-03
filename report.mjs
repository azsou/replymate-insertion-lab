import fs from 'node:fs';

function readJsonl(f) {
  try {
    return fs.readFileSync('results/' + f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  } catch (e) {
    return [];
  }
}

const m = readJsonl('matrix.jsonl');
const l = readJsonl('locator.jsonl');
const b = readJsonl('build.jsonl');
const pe = readJsonl('pageerrors.jsonl');
const ml = readJsonl('multiline.jsonl');
const ed = readJsonl('edge.jsonl');
let out = '<!-- rm-lab-report -->\n## ReplyMate insertion lab: results\n\n';

out += '### Build\n\n| fixture | ok | detail |\n|---|---|---|\n';
for (const r of b) out += '| ' + r.name + ' | ' + r.ok + ' | ' + String(r.versions || r.error || '').split('|').join('/').split('\n').join(' ').slice(0, 300) + ' |\n';

const fixtures = [...new Set(m.map((r) => r.fixture))];
const strategies = [...new Set(m.filter((r) => r.strategy).map((r) => r.strategy))];
out += '\n### Insertion matrix\n\nOK = DOM readback + app signal (Send enabled) + editor model all agree. DOM-only = text visible but app/model not updated. FAIL = readback mismatch. auto cell shows the rung sequence (+ verified, - rejected) or fallback=copy.\n\n';
out += '| fixture | ' + strategies.join(' | ') + ' |\n|---|' + strategies.map(() => '---').join('|') + '|\n';
for (const f of fixtures) {
  const cells = strategies.map((s) => {
    const r = m.find((x) => x.fixture === f && x.strategy === s);
    if (!r) return '-';
    if (r.status === 'NOT_BUILT') return 'NOT_BUILT';
    let c = r.readbackOk && r.appState && r.modelOk !== false ? 'OK' : r.readbackOk ? 'DOM-only' : 'FAIL';
    if (s === 'auto') c += ' [' + (r.seq || '') + (r.fallback ? ' fallback=' + r.fallback : '') + ']';
    if (r.sent) c += ' SENT!';
    return c;
  });
  out += '| ' + f + ' | ' + cells.join(' | ') + ' |\n';
}
if (pe.length) {
  out += '\nPage errors (first 8):\n' + pe.slice(0, 8).map((p) => '- ' + p.fixture + '/' + p.strategy + ': ' + p.error).join('\n') + '\n';
}

if (ml.length) {
  out += '\n### Multi-line text (auto ladder, measured)\n\n| fixture | verified ok | rung sequence | editor model matches | DOM matches |\n|---|---|---|---|---|\n';
  for (const r of ml) out += '| ' + r.fixture + ' | ' + r.ok + ' | ' + r.seq + ' | ' + r.modelOk + ' | ' + r.domOk + ' |\n';
}

if (ed.length) {
  out += '\n### Edge cases (measured, informational, lab ladder)\n\n| case | fixture | result |\n|---|---|---|\n';
  for (const r of ed) out += '| ' + r.case + ' | ' + r.fixture + ' | ' + String(r.result).split('|').join('/').split('\n').join(' ').slice(0, 330) + ' |\n';
}

out += '\n### Locator re-find after DOM changes\n\n| scenario | status | ratio | gap | matched id | expected behavior |\n|---|---|---|---|---|---|\n';
for (const r of l) {
  out += '| ' + r.scenario + ' | ' + r.status + ' | ' + (r.ratio == null ? '-' : r.ratio.toFixed(2)) + ' | ' + (r.gap == null ? '-' : r.gap.toFixed(2)) + ' | ' + r.id + ' | ' + r.expect + ' |\n';
}

try {
  const j = JSON.parse(fs.readFileSync('results/playwright.json', 'utf8'));
  const s = j.stats || {};
  out += '\n### Test run\n\nexpected ' + s.expected + ', unexpected ' + s.unexpected + ', skipped ' + s.skipped + ', flaky ' + s.flaky + '\n';
  const bad = [];
  const walk = (suite, trail) => {
    (suite.specs || []).forEach((sp) => {
      if (!sp.ok) {
        const res = (((sp.tests || [])[0] || {}).results || [{}])[0] || {};
        const raw = res.error && res.error.message ? res.error.message : 'failed';
        const msg = raw.split('\u001b').join('').split('\n').filter((x) => x.trim()).slice(0, 2).join(' / ');
        bad.push(trail.concat(sp.title).join(' > ') + ': ' + msg.slice(0, 220));
      }
    });
    (suite.suites || []).forEach((x) => walk(x, trail.concat(x.title)));
  };
  (j.suites || []).forEach((x) => walk(x, [x.title]));
  if (bad.length) out += '\nFailing:\n' + bad.map((x) => '- ' + x).join('\n') + '\n';
} catch (e) {
  out += '\n(no playwright.json: the run may have crashed before reporting)\n';
}

fs.mkdirSync('results', { recursive: true });
fs.writeFileSync('results/REPORT.md', out);
console.log(out);
