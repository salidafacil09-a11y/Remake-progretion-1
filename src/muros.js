// Muros: ladrillo con la coronación rota por hiladas, pilares y piedra de remate. Cada tramo registra su caja de choque con las
// MISMAS medidas con las que se dibuja (dibujar y chocar salen de la misma función)
import * as T from 'three';
import { TEX } from './arte.js';
import { alt } from './terreno.js';
import { rng, fbm2, smooth, lerp } from './util.js';
import { matLamina, matSombra, laminas, cortable, CASCO } from './viento.js';
import { lisa, tangentes } from './sombreado.js';
const ALTO = 3.2, HIL = ALTO / 26, G = .18;
export class Malla {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(P, n, U, C) { const b = this.p.length / 3; for (let k = 0; k < 4; k++) { this.p.push(...P[k]); this.n.push(...n); this.u.push(...U[k]); const c = C[k]; this.c.push(c, c, c); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
// caja girada con textura por metros; sombra pintada hacia la base si se pide
function caja(m, x, y0, y1, z, hx, hz, a, esc, uo, vo, base, tapa = true) {
  const c = Math.cos(a), s = Math.sin(a), W = (lx, y, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c], N = (nx, nz) => [nx * c + nz * s, 0, -nx * s + nz * c];
  const ys = base ? [y0, Math.min(y1, base + .3), Math.min(y1, base + 1.1), y1].filter((v, i, l) => !i || v > l[i - 1] + 1e-4) : [y0, y1], oc = (y) => base ? lerp(.50, 1, smooth(-.1, 1.0, y - base)) : 1;
  for (const [ax, sg] of [['z', 1], ['x', 1], ['z', -1], ['x', -1]]) for (let k = 0; k < ys.length - 1; k++) {
    const h = ax === 'z' ? hx : hz, o = (ax === 'z' ? hz : hx) * sg, A = ax === 'z' ? W(-h * sg, 0, o) : W(o, 0, h * sg), B = ax === 'z' ? W(h * sg, 0, o) : W(o, 0, -h * sg), u0 = uo * sg - h / esc[0], u1 = u0 + 2 * h / esc[0], v0 = (ys[k] - vo) / esc[1], v1 = (ys[k + 1] - vo) / esc[1];
    // tramos de hasta 2 m: la bruma se calcula en los vértices y en una cara de 10 m saldría mal
    const nn = Math.max(1, Math.ceil(2 * h / 2)); for (let q = 0; q < nn; q++) { const f0 = q / nn, f1 = (q + 1) / nn, a0 = lerp(A[0], B[0], f0), a1 = lerp(A[0], B[0], f1), c0 = lerp(A[2], B[2], f0), c1 = lerp(A[2], B[2], f1), p0 = lerp(u0, u1, f0), p1 = lerp(u0, u1, f1);
      m.quad([[a0, ys[k], c0], [a1, ys[k], c1], [a1, ys[k + 1], c1], [a0, ys[k + 1], c0]], ax === 'z' ? N(0, sg) : N(sg, 0), [[p0, v0], [p1, v0], [p1, v1], [p0, v1]], [oc(ys[k]), oc(ys[k]), oc(ys[k + 1]), oc(ys[k + 1])]); }
  }
  if (tapa) { const P = [W(-hx, y1, hz), W(hx, y1, hz), W(hx, y1, -hz), W(-hx, y1, -hz)], e = Math.max(esc[0], .01), k = esc[1]; m.quad(P, [0, 1, 0], tapa === 'musgo' ? [[uo, .955], [uo + 2 * hx / e, .955], [uo + 2 * hx / e, .995], [uo, .995]] : [[uo, 0], [uo + 2 * hx / e, 0], [uo + 2 * hx / e, 2 * hz / k], [uo, 2 * hz / k]], [1, 1, 1, 1]); }
}
export const PLANO = (() => {
  const L = 20; return [
    { a: [-L, -L], b: [L, -L], pil: 5, s: 1 }, { a: [L, -L], b: [L, L], pil: 5, s: 2 }, { a: [L, L], b: [2.1, L], pil: 5, s: 3 }, { a: [-2.1, L], b: [-L, L], pil: 5, s: 4 }, { a: [-L, L], b: [-L, -L], pil: 5, s: 5 },
    { a: [-12.4, -6.2], b: [-5.2, -4.6], ruina: 1.25, s: 11 }, { a: [7.4, 1.2], b: [13.2, 1.2], ruina: 1.4, s: 12 }, { a: [13.2, 1.2], b: [13.2, -4.6], ruina: 1.15, s: 13 },
    { a: [-10.3, 5.4], b: [-10.3, -.8], recto: 2.46, s: 21 }, { a: [-10.12, -.8], b: [-7.5, -.8], recto: 2.46, s: 22 }];
})();
export const segmentos = () => [...PLANO.map((m) => [m.a[0], m.a[1], m.b[0], m.b[1], G]), [-2.1, 20, 2.1, 20, .1]];
export function crearMuros(scene, fis) {
  const lad = lisa(cortable(new T.MeshLambertMaterial({ map: TEX.muro, normalMap: TEX.muroN, normalScale: new T.Vector2(.9, .9), vertexColors: true }))), pie = lisa(cortable(new T.MeshLambertMaterial({ map: TEX.piedra, vertexColors: true })));
  const hiedra = [], grp = new T.Group(); scene.add(grp); const q = new T.Quaternion(), e = new T.Euler();
  for (const mu of PLANO) {
    const [ax, az] = mu.a, [bx, bz] = mu.b, len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, a = Math.atan2(-dz, dx), n = Math.round(len / .25), w = len / n, r = rng(mu.s * 97), ml = new Malla(), mp = new Malla(), uo = r() * 8;
    const nt = !mu.ruina && !mu.recto, base = Math.min(...Array.from({ length: 9 }, (_, i) => alt(ax + (bx - ax) * i / 8, az + (bz - az) * i / 8)));
    // altura de cada columna, en hiladas enteras
    const H = []; for (let i = 0; i < n; i++) { const s = (i + .5) * w; let h;
      if (mu.recto) h = mu.recto; else if (mu.ruina) h = mu.ruina + (ALTO - mu.ruina) * smooth(.30, -.42, fbm2(s * .42 + mu.s * 9, mu.s, 3) + .22 * Math.abs(s / len * 2 - 1) - .10) + .16 * fbm2(s * 2.1, mu.s + 4, 2);
      else { const k = fbm2(s * .16 + mu.s * 7.3, mu.s * 3.1, 3); h = ALTO - 1.25 * smooth(.10, .34, k) - (k > .10 ? .22 * Math.abs(fbm2(s * 1.7, mu.s, 2)) : 0); }
      H.push(Math.max(8, Math.min(26, Math.round(h / HIL)))); }
    for (let i = 0; i < n;) { let j = i; while (j < n && H[j] === H[i]) j++; const h = H[i] * HIL, s0 = i * w, s1 = j * w, sc = (s0 + s1) / 2, x = ax + dx * sc, z = az + dz * sc, hx = (s1 - s0) / 2, lleno = H[i] === 26 && !mu.ruina && !mu.recto;
      caja(ml, x, base - .5, base + h, z, hx, G, a, [8, ALTO], uo + sc / 8, base, base, lleno ? false : 'musgo'); fis.box(x, z, hx, G, base - .5, base + h, a, 'muro', { nt });
      if (lleno) { const m = Math.max(1, Math.round((s1 - s0) / 1.0)); for (let k = 0; k < m; k++) { const c = s0 + (s1 - s0) * (k + .5) / m, L = (s1 - s0) / m / 2 - .006, t = .085 + r() * .02, xx = ax + dx * c, zz = az + dz * c, g = G + .055 + r() * .012; caja(mp, xx, base + h, base + h + t, zz, L, g, a, [1.6, 1.6], r() * 3, base + h - r(), 0); fis.box(xx, zz, L, g, base + h, base + h + t, a, 'piedra', { nt }); } }
      i = j; }
    if (mu.pil) { const m = Math.max(1, Math.round(len / mu.pil)); for (let k = 0; k <= m; k++) { if (k === m && !(Math.abs(bx) < 3 || Math.abs(ax) < 3)) continue; const s = len * k / m, x = ax + dx * s, z = az + dz * s, y1 = base + ALTO + .22; caja(ml, x, base - .5, y1, z, .30, .30, a, [8, y1 - base], uo + s / 8 + .37, base, base, false); fis.box(x, z, .30, .30, base - .5, y1, a, 'muro', { nt }); caja(mp, x, y1, y1 + .12, z, .38, .38, a, [1.6, 1.6], r() * 3, y1, 0); fis.box(x, z, .38, .38, y1, y1 + .12, a, 'piedra', { nt }); caja(mp, x, y1 + .12, y1 + .20, z, .27, .27, a, [1.6, 1.6], r() * 3, y1, 0); fis.box(x, z, .27, .27, y1 + .12, y1 + .20, a, 'piedra', { nt }); } }
    // hiedra: manchones que cuelgan de arriba o trepan desde abajo, a los dos lados
    for (const lado of [1, -1]) { const nx = Math.sin(a) * lado, nz = Math.cos(a) * lado, man = mu.recto ? (lado < 0 ? 1 : 0) : Math.round(len / (mu.ruina ? 3.0 : 4.6)); for (let k = 0; k < man; k++) { const s0 = (k + r()) / man * len, cae = r() < .55, an = .7 + r() * 1.7, al = 1.1 + r() * 1.9, cuantas = Math.round(12 + an * al * 15); for (let c = 0; c < cuantas; c++) { const u = (r() + r() + r()) / 1.5 - 1, s = s0 + u * an; if (s < .1 || s > len - .1) continue; const top = H[Math.min(n - 1, Math.floor(s / w))] * HIL, v = r(), y = cae ? top + .06 - v * al * (1 - Math.abs(u) * .7) : v * v * al * (1 - Math.abs(u) * .6) + .1; if (y > top + .1 || y < 0) continue; const sz = .30 + r() * .30, off = G + .045 + r() * .075; e.set((r() - .5) * .35 - .12, Math.atan2(nx, nz) + (r() - .5) * .5, (r() - .5) * 2.4, 'YXZ'); q.setFromEuler(e); const b = 1.0 + r() * .5; hiedra.push({ p: [ax + dx * s + nx * off, base + y, az + dz * s + nz * off], q: q.clone(), s: [sz, sz], c: [0, 0, .5, .5], t: [b * (.9 + r() * .25), b, b * .85] }); } } }
    for (const [m, mt] of [[ml, lad], [mp, pie]]) if (m.i.length) { const me = new T.Mesh(mt === lad ? tangentes(m.geo()) : m.geo(), mt); me.castShadow = me.receiveShadow = true; me.matrixAutoUpdate = false; grp.add(me); }
  }
  // portón de tablas (cerrado) con herrajes
  { const m = new Malla(), f = new Malla(), y = alt(0, 20), r = rng(5); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const w = 1.78 / 9, x = s * (.004 + (i + .5) * w), t = 2.62 + .24 * Math.sin((1 - (i + .5) / 9) * 1.57) + (r() - .5) * .03, k = m.c.length; { const zz = 20 + (r() - .5) * .012; caja(m, x, y - .1, y + t, zz, w / 2 - .003, .035, 0, [1.4, 1.4], r() * 3, r(), y); fis.box(x, zz, w / 2, .035, y - .1, y + t, 0, 'madera', { nt: true }); } const tn = .72 + r() * .4; for (let c = k; c < m.c.length; c++) m.c[c] *= tn; }
    for (const s of [-1, 1]) for (const h of [.45, 1.4, 2.3]) caja(f, s * .92, y + h, y + h + .14, 20 - .055, .86, .025, 0, [1.4, 1.4], r() * 3, 0, 0); for (const s of [-1, 1]) for (const h of [.45, 1.4, 2.3]) caja(f, s * .92, y + h, y + h + .14, 20 + .055, .86, .025, 0, [1.4, 1.4], r() * 3, 0, 0);
    const wm = lisa(cortable(new T.MeshLambertMaterial({ map: TEX.corteza, vertexColors: true, color: 0xd8c4a6 }))), hm = lisa(cortable(new T.MeshLambertMaterial({ map: TEX.corteza, vertexColors: true, color: 0x9a8468 }))); for (const [mm, mt] of [[m, wm], [f, hm]]) { const me = new T.Mesh(mm.geo(), mt); me.castShadow = me.receiveShadow = true; grp.add(me); } for (const s of [-1, 1]) for (const h of [.45, 1.4, 2.3]) for (const l of [-1, 1]) fis.box(s * .92, 20 + l * .055, .86, .025, y + h, y + h + .14, 0, 'madera', { nt: true }); }
  const pg = new T.BufferGeometry(); { const P = [], N = [], uv = [], V = [], v = new T.Vector3(); for (const [i, j] of CASCO.H) { const x = i / 2, y = j / 2; P.push(x, y, 0); v.set(x * .9, y * .9 + .15, .8).normalize(); N.push(v.x, v.y, v.z); uv.push(x + .5, y + .5); V.push(.75 - y / 2); } for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', uv, 2], ['aV', V, 1]]) pg.setAttribute(k, new T.Float32BufferAttribute(a, n)); pg.setIndex(Array.from({ length: CASCO.H.length - 2 }, (_, i) => [0, i + 1, i + 2]).flat()); }
  const im = laminas(pg, matLamina(TEX.hojas, { celdas: true, viento: .05, paso: .35, corta: true }), hiedra); im.castShadow = im.receiveShadow = true; im.customDepthMaterial = matSombra(TEX.hojas, true); grp.add(im); grp.traverse((o) => { o.renderOrder = o === im ? 2 : 1; });
  return { grupo: grp, ladrillo: lad, hiedra: im, calidad(q) { const v = q.normales ? TEX.muroN : null; if (lad.normalMap !== v) { lad.normalMap = v; lad.needsUpdate = true; } im.castShadow = q.sombraHiedra; } };
}
