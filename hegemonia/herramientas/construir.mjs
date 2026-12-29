/* Reúne todo el juego en un solo archivo, jugar.html, que se abre con doble clic y sin conexión. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = p => path.join(ROOT, p);
const js = (await build({ entryPoints: [at('src/ui/app.js')], bundle: true, format: 'iife', charset: 'utf8', legalComments: 'none', write: false, target: 'es2022' })).outputFiles[0].text;
const font = fs.readFileSync(at('src/ui/archivo.woff2')).toString('base64');
const css = fs.readFileSync(at('src/ui/estilos.css'), 'utf8').replace('url(archivo.woff2)', `url(data:font/woff2;base64,${font})`);
const html = fs.readFileSync(at('index.html'), 'utf8')
  .replace('<link rel="stylesheet" href="src/ui/estilos.css">', () => `<style>\n${css}</style>`)
  .replace('<script type="module" src="src/ui/app.js"></script>', () => `<script>\n${js.replaceAll('</script', '<\\/script')}</script>`);
if (/(?:src|href)="src\/|url\(archivo/.test(html)) throw new Error('Quedó una referencia externa en jugar.html');
fs.writeFileSync(at('jugar.html'), html);
console.log(`jugar.html · ${(html.length / 1024).toFixed(0)} KB`);
