// Minimal Node server (no dependencies). Serves dist/ if built, otherwise the root index.html.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = existsSync(join(here, 'dist', 'index.html')) ? join(here, 'dist') : here;
const port = process.env.PORT || 3000;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = path === '/' || path === '\\' ? 'index.html' : path.replace(/^[/\\]+/, '');
  // only index.html and built assets are public (never src/, node_modules, package.json…)
  const allowed = file === 'index.html' || (root !== here && !file.includes('..'));
  try {
    if (!allowed) throw new Error('nope');
    const body = await readFile(join(root, file));
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
}).listen(port, () => console.log(`MONS → http://localhost:${port}  (serving ${root === here ? 'index.html' : 'dist/'})`));
