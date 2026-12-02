import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('fixtures');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css' };

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = path.join(root, path.normalize(decodeURIComponent(u.pathname)));
  if (!p.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (e, b) => {
    if (e) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(b);
  });
}).listen(4173, '127.0.0.1', () => console.log('fixture server up'));
