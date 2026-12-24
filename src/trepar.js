// Parkour: saltar por encima de muebles y muros bajos, y trepar bordes altos. Busca el obstáculo en las mismas cajas con las que
// choca el cuerpo, así nunca promete un salto que no entra
import { sat, lerp, smooth } from './util.js';
export const ALTO_MAX = 2.95, SALTO_MAX = 1.3, CLIP_MAX = 1.8, FONDO_MAX = 1.6;
const L = [];
export function cima(fis, x, z, y, max) { let g = fis.alt(x, z), b = null; for (const q of fis.near(x - .02, z - .02, x + .02, z + .02, L)) { const dx = x - q.x, dz = z - q.z, lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c; if (Math.abs(lx) < q.hx + .02 && Math.abs(lz) < q.hz + .02 && q.y1 <= y + max && q.y1 > g) { g = q.y1; b = q; } } return { y: g, b }; }
export function libre(fis, x, z, y0, y1, r) { for (const q of fis.near(x - r, z - r, x + r, z + r, L)) { if (q.y1 <= y0 || q.y0 >= y1) continue; const dx = x - q.x, dz = z - q.z, lx = Math.abs(dx * q.c - dz * q.s) - q.hx, lz = Math.abs(dx * q.s + dz * q.c) - q.hz; if (Math.hypot(Math.max(0, lx), Math.max(0, lz)) < r) return false; } return true; }
export function buscar(fis, p, dx, dz, r) {
  const y = p.y, X = (d) => p.x + dx * d, Z = (d) => p.z + dz * d; let d0 = 0, d1 = -1, C = null;
  for (let d = .20; d <= 1.16; d += .08) { const c = cima(fis, X(d), Z(d), y, ALTO_MAX); if (c.y - y > .35) { d1 = d; C = c; break; } if (!libre(fis, X(d), Z(d), y + .5, y + 1.3, .02)) return null; d0 = d; }
  if (d1 < 0 || (C.b && C.b.nt)) return null; for (let i = 0; i < 6; i++) { const m = (d0 + d1) / 2; if (cima(fis, X(m), Z(m), y, ALTO_MAX).y - y > .35) d1 = m; else d0 = m; }
  // la parte más alta de los primeros 30 cm (un remate de piedra, una tabla que sobresale)
  let top = C.y; for (let d = d1; d < d1 + .30; d += .06) { const c = cima(fis, X(d), Z(d), y, ALTO_MAX + .3); if (c.b && c.b.nt) return null; if (c.y > top && c.y - top < .35) top = c.y; } const h = top - y; if (h > ALTO_MAX) return null;
  const O = { h, top, borde: d1, bx: X(d1), bz: Z(d1), dx, dz, x0: p.x, z0: p.z, y0: y, cara: Math.atan2(dx, dz), t: 0 }; if (!libre(fis, X(d1 + .12), Z(d1 + .12), top + .06, top + .9, .05)) return null;
  // con un techo encima no se sube
  if (h > .85) { const m = Math.max(.02, d1 - .30); if (!libre(fis, X(m), Z(m), y + 1.2, top + (h > SALTO_MAX ? 1.1 : .9), .12)) return null; }
  // ¿se puede pasar de largo?
  let far = -1; for (let d = d1 + .06; d < d1 + FONDO_MAX + .1; d += .06) { const c = cima(fis, X(d), Z(d), y, ALTO_MAX); if (c.y - y > h + .25) break; if (c.y - y < .35) { far = d; break; } }
  O.fondo = far > 0 ? far - d1 : 9;
  if (h <= SALTO_MAX && far > 0 && O.fondo <= FONDO_MAX) { const l = far + .45, xl = X(l), zl = Z(l), yl = fis.piso(xl, zl, y, .35); let ok = libre(fis, xl, zl, yl + .10, yl + 1.45, r); for (let d = d1; ok && d < l; d += .15) ok = libre(fis, X(d), Z(d), top + .10, top + .95, .16); if (ok) { O.tipo = 'salto'; O.x1 = xl; O.z1 = zl; O.y1 = yl; O.lift = h + .2; O.dur = .5 + O.lift * .35; O.nombre = 'Saltar'; return O; } }
  const e = Math.min(.34, Math.max(.16, O.fondo / 2)), xt = X(d1 + e), zt = Z(d1 + e), T = cima(fis, xt, zt, y, ALTO_MAX + .3); if (Math.abs(T.y - top) > .3 || !libre(fis, xt, zt, T.y + .32, T.y + 1.5, .20)) return null;
  O.tipo = h > CLIP_MAX ? 'borde' : h > .85 ? 'subir' : 'escalon'; O.x1 = xt; O.z1 = zt; O.y1 = T.y; const m = Math.max(.02, d1 - .30); O.xm = X(m); O.zm = Z(m); O.dur = O.tipo === 'escalon' ? .42 : O.tipo === 'borde' ? .75 + h * .32 : .6 + h * .32; O.nombre = O.tipo === 'escalon' ? 'Subir' : 'Trepar'; return O;
}
// avanza la maniobra: devuelve false cuando termina
export function avanzar(O, p, dt) {
  O.t = Math.min(1, O.t + dt / O.dur); const t = O.t;
  if (O.tipo === 'salto') { const s = smooth(0, 1, t); p.x = lerp(O.x0, O.x1, s); p.z = lerp(O.z0, O.z1, s); p.y = lerp(O.y0, O.y1, s) + Math.sin(Math.PI * t) * O.lift; }
  else if (O.tipo === 'escalon') { const s = smooth(0, 1, t); p.x = lerp(O.x0, O.x1, s); p.z = lerp(O.z0, O.z1, s); p.y = lerp(O.y0, O.y1, smooth(0, .75, t)) + Math.sin(Math.PI * t) * .10; }
  else if (O.tipo === 'subir') { const a = smooth(0, .25, t), up = smooth(.15, .70, t), ov = smooth(.60, 1, t); p.x = lerp(lerp(O.x0, O.xm, a), O.x1, ov); p.z = lerp(lerp(O.z0, O.zm, a), O.z1, ov); p.y = lerp(O.y0, O.y1, up) + .06 * Math.sin(Math.PI * sat((t - .5) / .5)); }
  // borde alto: se cuelga con los brazos estirados, tira hasta el pecho, pasa el cuerpo por encima y se para
  else { const a = smooth(0, .20, t), yh = Math.max(O.y0, O.top - 1.72), yc = O.top - 1.0, yt = O.top - .32, ov = smooth(.54, .95, t); let y = lerp(O.y0, yh, smooth(.10, .27, t)); y = lerp(y, yc, smooth(.30, .55, t)); y = lerp(y, yt, smooth(.53, .74, t)); p.y = lerp(y, O.y1, smooth(.74, .97, t)); p.x = lerp(lerp(O.x0, O.xm, a), O.x1, ov); p.z = lerp(lerp(O.z0, O.zm, a), O.z1, ov); }
  return t < 1;
}
