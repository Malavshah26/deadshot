// Bundles index.html + style.css + js/*.js into one self-contained file: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('.', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
let html = read('index.html');
html = html.replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${read('style.css')}</style>`);
html = html.replace(/<script src="config\.js"><\/script>\n?/, ''); // the single file has no server, so no accounts
html = html.replace(/<script src="(js\/[\w.]+)"><\/script>\n?/g, (_, p) => `<script>\n${read(p).replace(/<\/script/gi, '<\/script')}\n</script>\n`);
mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/deadshot.html', root), html);
console.log('dist/deadshot.html', (html.length / 1024).toFixed(0) + ' KB');
