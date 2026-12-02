import { build } from 'esbuild';

await build({
  entryPoints: ['fixtures/src/react-textarea.jsx'],
  bundle: true,
  outfile: 'fixtures/dist/react-textarea.js',
  format: 'iife',
  loader: { '.jsx': 'jsx' },
  define: { 'process.env.NODE_ENV': '"production"' },
});
console.log('built fixtures');
