import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import fs from 'node:fs';

fs.mkdirSync('results', { recursive: true });
function note(r) {
  fs.appendFileSync('results/build.jsonl', JSON.stringify(r) + '\n');
  console.log(JSON.stringify(r));
}

const common = {
  bundle: true,
  format: 'iife',
  loader: { '.jsx': 'jsx', '.css': 'empty' },
  define: { global: 'globalThis', 'process.env.NODE_ENV': '"production"' },
};

try {
  await build({ ...common, entryPoints: ['fixtures/src/react-textarea.jsx'], outfile: 'fixtures/dist/react-textarea.js' });
  note({ name: 'react-textarea', ok: true });
} catch (e) {
  note({ name: 'react-textarea', ok: false, error: String(e.message).slice(0, 300) });
}

// Each group is its own npm package so one broken install cannot take the whole lab down.
const GROUPS = [
  {
    dir: 'fixtures/editors',
    list: [
      ['lexical', 'lexical.jsx', ['lexical', '@lexical/rich-text']],
      ['quill', 'quill.jsx', ['quill']],
      ['tiptap', 'tiptap.jsx', ['@tiptap/core', '@tiptap/starter-kit']],
      ['draft', 'draft.jsx', ['draft-js', 'react']],
      ['xlike', 'xlike.jsx', ['draft-js']],
    ],
  },
  {
    dir: 'fixtures/slate',
    list: [['slate', 'slate.jsx', ['slate', 'slate-react', 'react']]],
  },
];

for (const g of GROUPS) {
  let installed = true;
  try {
    execSync('npm install --no-audit --no-fund', { cwd: g.dir, stdio: 'pipe' });
  } catch (e) {
    installed = false;
    note({ name: g.dir + ' install', ok: false, error: String(e.stderr || e.message).slice(-400) });
  }
  for (const [name, entry, pkgs] of g.list) {
    if (!installed) { note({ name, ok: false, error: 'install failed' }); continue; }
    try {
      await build({ ...common, entryPoints: [g.dir + '/src/' + entry], outfile: 'fixtures/dist/' + name + '.js' });
      const versions = pkgs.map((p) => {
        try { return p + '@' + JSON.parse(fs.readFileSync(g.dir + '/node_modules/' + p + '/package.json', 'utf8')).version; }
        catch (e) { return p + '@?'; }
      }).join(', ');
      note({ name, ok: true, versions });
    } catch (e) {
      note({ name, ok: false, error: String(e.message).slice(0, 400) });
    }
  }
}
