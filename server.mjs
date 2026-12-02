import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = fs.realpathSync(path.resolve('fixtures'));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css' };

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = path.join(root, path.normalize(decodeURIComponent(u.pathname)));
  fs.realpath(p, (err, real) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    const rel = path.relative(root, real);
    if (rel.startsWith('..') || path.isAbsolute(rel)) { res.writeHead(403); return res.end('forbidden'); }
    fs.readFile(real, (e, b) => {
      if (e) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': types[path.extname(real)] || 'application/octet-stream' });
      res.end(b);
    });
  });
}).listen(4173, '127.0.0.1', () => console.log('fixture server up'));
