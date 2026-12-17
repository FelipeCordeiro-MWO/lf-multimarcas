// Builds ../index.html: embeds fonts + contour texture as base64.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const b64 = p => readFileSync(new URL(p, import.meta.url)).toString('base64');
const A = 'data:image/webp;base64,' + b64('./model.webp');   // hero model photo (transparent background)
const svg = execFileSync('node', [fileURLToPath(new URL('./gen-contours.mjs', import.meta.url))], { maxBuffer: 1 << 26 });
let t = readFileSync(new URL('./template.html', import.meta.url), 'utf8');
const map = {
  LOGO: b64('./logo.webp'), F_SORA: b64('./fonts/sora.woff2'), F_JB: b64('./fonts/jb.woff2'),
  TEX: svg.toString('base64'),
};
for (const [k, v] of Object.entries(map)) t = t.split(`%%${k}%%`).join(v);
t = t.split('%%IMG_A%%').join(A);
writeFileSync(new URL('../index.html', import.meta.url), t);
console.log('index.html', (t.length / 1024).toFixed(0) + ' KB');
