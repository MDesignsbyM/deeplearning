// Local static server for development and page tests:
//   node dev/serve.mjs [port=4173]
// Serves app/ at / and test/ at /__test/, and injects the fake db into index.html.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP = join(ROOT, 'app'), TEST = join(ROOT, 'test');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const MAIN = '<script type="module" src="js/main.js"></script>';
const INJECT = '<script type="module" src="/__test/fake-claude.js"></script>';

export function serve({ port = 4173 } = {}) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    if (path === '/favicon.ico') { res.writeHead(204); return res.end(); }
    const [base, rel] = path.startsWith('/__test/') ? [TEST, path.slice(8)] : [APP, path.slice(1) || 'index.html'];
    const file = normalize(join(base, rel));
    if (!file.startsWith(base + sep)) { res.writeHead(403); return res.end(); }
    try {
      let body = await readFile(file);
      if (file === join(APP, 'index.html')) {
        const html = String(body);
        if (!html.includes(MAIN)) throw new Error('index.html has no main.js script tag to inject before');
        body = html.replace(MAIN, INJECT + MAIN);
      }
      res.writeHead(200, { 'content-type': `${TYPES[extname(file)] || 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-store' });
      res.end(body);
    } catch (e) {
      res.writeHead(e.code === 'ENOENT' ? 404 : 500); res.end(e.code === 'ENOENT' ? 'not found' : String(e.message));
    }
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise(done => { server.closeAllConnections?.(); server.close(done); }),
  })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  serve({ port: Number(process.argv[2]) || 4173 }).then(s => console.log(`serving ${s.url}`));
}
