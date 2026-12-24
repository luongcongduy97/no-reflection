// Bundles everything into one index.html (three.js and fonts included), then zips it for itch.io.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const f = p => readFileSync(new URL(p, import.meta.url));
const font = (dir, file) => f(`node_modules/@fontsource/${dir}/files/${file}`).toString('base64');
const face = (fam, style, b64) => `@font-face{font-family:'${fam}';font-style:${style};font-weight:400;font-display:block;src:url(data:font/woff2;base64,${b64}) format('woff2')}`;
const fonts = [
  face('Forum', 'normal', font('forum', 'forum-latin-400-normal.woff2')),
  face('Libre Caslon Text', 'normal', font('libre-caslon-text', 'libre-caslon-text-latin-400-normal.woff2')),
  face('Libre Caslon Text', 'italic', font('libre-caslon-text', 'libre-caslon-text-latin-400-italic.woff2')),
  face('Cutive Mono', 'normal', font('cutive-mono', 'cutive-mono-latin-400-normal.woff2')),
].join('\n');
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['es2020'], write: false, legalComments: 'inline' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), late = `setTimeout(()=>{${js}},30)`;   // the first screen is on show while the models are being built
const html = f('src/index.html').toString().replace('/*FONTS*/', () => fonts).replace('/*CSS*/', () => f('src/style.css').toString()).replace('/*JS*/', () => late);
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
writeFileSync('dist/index.html', html);
for (const x of ['CREDITS.md', 'THIRD_PARTY_LICENSES.txt']) try { copyFileSync(x, 'dist/' + x); } catch {}
rmSync('no-reflection-web.zip', { force: true });
execFileSync('zip', ['-qr', '../no-reflection-web.zip', '.', '-x', '.DS_Store'], { cwd: 'dist' });
console.log('dist/index.html', (html.length / 1024 | 0) + ' kB');
