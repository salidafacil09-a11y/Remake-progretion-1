// Arma el index.html único: junta los módulos de src/ con three.js r188 y mete adentro el arte, el estilo y la tipografía.
// Uso: npm i && node herramientas/armar.mjs [--dev]
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dev = process.argv.includes('--dev'), en = process.argv.find((a) => a.endsWith('.js')) || 'src/principal.js', out = process.argv.find((a) => a.endsWith('.html')) || path.join(R, 'index.html');
const r = await build({ entryPoints: [path.join(R, en)], bundle: true, minify: !dev, format: 'iife', target: 'es2020', write: false, legalComments: 'none', loader: { '.webp': 'dataurl', '.jpg': 'dataurl', '.woff2': 'dataurl', '.bin': 'binary' } });
let css = fs.readFileSync(path.join(R, 'estilo.css'), 'utf8').replace(/url\((arte\/[^)]+)\)/g, (_, f) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(R, f)).toString('base64') + ')');
let html = fs.readFileSync(path.join(R, 'plantilla.html'), 'utf8').replace('/*ESTILO*/', () => css).replace('/*JUEGO*/', () => r.outputFiles[0].text.replace(/<\/script/g, '<\\/script').replace(/<!--/g, '<\\!--'));
fs.writeFileSync(out, html); console.log(out, (html.length / 1e6).toFixed(2) + ' MB');
