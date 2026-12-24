// Pasa los modelos de personajes del remaster (src/charmesh_*.js) a un binario compacto. No cambia ni un vértice de lugar
// (posiciones a 0,03 mm). Uso: node personajes.cjs <carpeta src del remaster> <carpeta arte>
const fs = require('fs'), path = require('path');
const [, , SRC, OUT] = process.argv; global.window = {};
const LIST = { diarco: ['charmesh.js', 1.073], vera: ['charmesh_vera.js', 1.094], eira: ['charmesh_eira.js', 1.085] };
// los que no salen del remaster (infectados) se conservan
const J0 = path.join(OUT, 'personajes.json'), meta = fs.existsSync(J0) ? JSON.parse(fs.readFileSync(J0, 'utf8')) : {};
for (const k in LIST) {
  (0, eval)(fs.readFileSync(path.join(SRC, LIST[k][0]), 'utf8'));
  const M = window.Game.CharMesh[k], d = M.data, nv = d.pos.length / 3, ni = d.idx.length;
  const b = Buffer.alloc(nv * (6 + 4 + 8) + ni * 2); let o = 0;
  for (const v of d.pos) { b.writeInt16LE(Math.round(v * 16000), o); o += 2; }
  for (const v of d.uv) { b.writeUInt16LE(Math.max(0, Math.min(65535, Math.round(v * 65535))), o); o += 2; }
  for (let i = 0; i < nv; i++) for (let j = 0; j < 4; j++) b[o++] = d.sw[i * 8 + j * 2];
  for (let i = 0; i < nv; i++) for (let j = 0; j < 4; j++) b[o++] = Math.round(d.sw[i * 8 + j * 2 + 1] * 255);
  for (const v of d.idx) { b.writeUInt16LE(v, o); o += 2; }
  fs.writeFileSync(path.join(OUT, k + '.bin'), b);
  fs.writeFileSync(path.join(OUT, k + '.jpg'), Buffer.from(M.tex.split(',')[1], 'base64'));
  meta[k] = { nv, ni, scale: LIST[k][1], bones: M.bind.bones, q: M.bind.q };
  console.log(k, nv, ni / 3, (b.length / 1024 | 0) + ' KB');
}
fs.writeFileSync(path.join(OUT, 'personajes.json'), JSON.stringify(meta));
