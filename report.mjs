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
let out = '<!-- rm-lab-report -->\n## ReplyMate insertion lab: results\n\n';

const fixtures = [...new Set(m.map((r) => r.fixture))];
const strategies = [...new Set(m.map((r) => r.strategy))];
out += '### Insertion matrix\n\nOK = DOM readback matched AND app state updated (Send enabled). DOM-only = text visible but app state not updated. FAIL = readback mismatch. Send clicks must be 0.\n\n';
out += '| fixture | ' + strategies.join(' | ') + ' |\n|---|' + strategies.map(() => '---').join('|') + '|\n';
for (const f of fixtures) {
  const cells = strategies.map((s) => {
    const r = m.find((x) => x.fixture === f && x.strategy === s);
    if (!r) return '-';
    let c = r.readbackOk && r.appState ? 'OK' : r.readbackOk ? 'DOM-only' : 'FAIL';
    if (s === 'auto' && r.used) c += ' (' + r.used + ')';
    if (r.sent) c += ' SENT!';
    return c;
  });
  out += '| ' + f + ' | ' + cells.join(' | ') + ' |\n';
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
        const msg = res.error && res.error.message ? res.error.message.split('\n')[0] : 'failed';
        bad.push(trail.concat(sp.title).join(' > ') + ': ' + msg);
      }
    });
    (suite.suites || []).forEach((x) => walk(x, trail.concat(x.title)));
  };
  (j.suites || []).forEach((x) => walk(x, [x.title]));
  if (bad.length) out += '\nFailing:\n' + bad.map((b) => '- ' + b).join('\n') + '\n';
} catch (e) {
  out += '\n(no playwright.json: the run may have crashed before reporting)\n';
}

fs.mkdirSync('results', { recursive: true });
fs.writeFileSync('results/REPORT.md', out);
console.log(out);
