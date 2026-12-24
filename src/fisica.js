// Física: cajas giradas en Y, cápsula del jugador y rayos. Lo que se choca es exactamente lo que se registra acá
// (y el modo de hitboxes dibuja estas mismas cajas, no una copia)
import { clamp } from './util.js';
const CELL = 4;
export class Fisica {
  constructor(alt) { this.alt = alt; this.boxes = []; this.grid = new Map(); this.stamp = 0; }
  box(x, z, hx, hz, y0, y1, a = 0, mat = 'muro', o = {}) {
    const b = { x, z, hx, hz, y0, y1, a, c: Math.cos(a), s: Math.sin(a), mat, st: 0, ...o };
    const ex = Math.abs(b.c) * hx + Math.abs(b.s) * hz, ez = Math.abs(b.s) * hx + Math.abs(b.c) * hz;
    b.cells = [];
    for (let i = Math.floor((x - ex) / CELL); i <= Math.floor((x + ex) / CELL); i++) for (let j = Math.floor((z - ez) / CELL); j <= Math.floor((z + ez) / CELL); j++) { const k = i * 4096 + j; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(b); b.cells.push(l); }
    this.boxes.push(b); return b;
  }
  quitar(b) { this.boxes.splice(this.boxes.indexOf(b), 1); for (const l of b.cells) l.splice(l.indexOf(b), 1); }
  near(x0, z0, x1, z1, out) {
    out.length = 0; const st = ++this.stamp;
    for (let i = Math.floor(Math.min(x0, x1) / CELL); i <= Math.floor(Math.max(x0, x1) / CELL); i++) for (let j = Math.floor(Math.min(z0, z1) / CELL); j <= Math.floor(Math.max(z0, z1) / CELL); j++) { const l = this.grid.get(i * 4096 + j); if (l) for (const b of l) if (b.st !== st) { b.st = st; out.push(b); } }
    return out;
  }
  // altura del piso bajo un punto: terreno o la tapa de una caja (si se llega con un escalón)
  piso(x, z, y, step = .32, r = .12) {
    let g = this.alt(x, z);
    for (const b of this.near(x - r, z - r, x + r, z + r, _n1)) { const dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; if (Math.abs(lx) < b.hx + r && Math.abs(lz) < b.hz + r && b.y1 <= y + step && b.y1 > g) g = b.y1; }
    return g;
  }
  // mueve una cápsula vertical (radio r, alto h) y la saca de las paredes; el movimiento se parte en pasos cortos
  mover(p, dx, dz, r, h, step = .32) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * .6))); let hit = null;
    for (let i = 0; i < n; i++) {
      p.x += dx / n; p.z += dz / n;
      for (let it = 0; it < 3; it++) {
        let any = false;
        for (const b of this.near(p.x - r, p.z - r, p.x + r, p.z + r, _n2)) {
          if (b.y1 <= p.y + step || b.y0 >= p.y + h) continue;
          const ox = p.x - b.x, oz = p.z - b.z, lx = ox * b.c - oz * b.s, lz = ox * b.s + oz * b.c;
          const qx = clamp(lx, -b.hx, b.hx), qz = clamp(lz, -b.hz, b.hz); let nx = lx - qx, nz = lz - qz, d = Math.hypot(nx, nz), pen;
          if (d > r) continue;
          if (d > 1e-5) { pen = r - d; nx /= d; nz /= d; } else { const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz); if (px < pz) { nx = Math.sign(lx) || 1; nz = 0; pen = px + r; } else { nx = 0; nz = Math.sign(lz) || 1; pen = pz + r; } }
          if (pen < 1e-5) continue;
          const wx = nx * b.c + nz * b.s, wz = -nx * b.s + nz * b.c; p.x += wx * pen; p.z += wz * pen; any = true; hit = { nx: wx, nz: wz, b };
        }
        if (!any) break;
      }
    }
    return hit;
  }
  // rayo (r = 0) o esfera barrida (r > 0) contra las cajas y el terreno. Devuelve la distancia más corta
  rayo(o, d, max, r = 0, terreno = true, out = {}) {
    out.t = max; out.hit = false; out.box = null;
    const steps = Math.ceil(max / 12);
    for (let s = 0; s < steps; s++) {
      const a = s * max / steps, e = (s + 1) * max / steps; if (a > out.t) break;
      for (const b of this.near(Math.min(o.x + d.x * a, o.x + d.x * e) - r, Math.min(o.z + d.z * a, o.z + d.z * e) - r, Math.max(o.x + d.x * a, o.x + d.x * e) + r, Math.max(o.z + d.z * a, o.z + d.z * e) + r, _n3)) {
        const ox = o.x - b.x, oz = o.z - b.z, lx = ox * b.c - oz * b.s, lz = ox * b.s + oz * b.c, dx = d.x * b.c - d.z * b.s, dz = d.x * b.s + d.z * b.c;
        let t0 = 0, t1 = out.t, ax = -1, sg = 0; const P = [lx, o.y - (b.y0 + b.y1) / 2, lz], D = [dx, d.y, dz], H = [b.hx + r, (b.y1 - b.y0) / 2 + r, b.hz + r]; let ok = true;
        for (let k = 0; k < 3 && ok; k++) { if (Math.abs(D[k]) < 1e-9) { if (Math.abs(P[k]) > H[k]) ok = false; continue; } let u = (-H[k] - P[k]) / D[k], v = (H[k] - P[k]) / D[k], q = -1; if (u > v) { const w = u; u = v; v = w; q = 1; } if (u > t0) { t0 = u; ax = k; sg = q; } if (v < t1) t1 = v; if (t0 > t1) ok = false; }
        if (!ok || t0 >= out.t) continue;
        out.t = t0; out.hit = true; out.box = b; const nx = ax === 0 ? sg : 0, nz = ax === 2 ? sg : 0; out.nx = nx * b.c + nz * b.s; out.ny = ax === 1 ? sg : 0; out.nz = -nx * b.s + nz * b.c;
      }
    }
    if (terreno) {
      let a = 0; const st = .35; for (let t = 0; t < out.t; t += st + t * .02) { const y = o.y + d.y * t - r - this.alt(o.x + d.x * t, o.z + d.z * t); if (y < 0) { let lo = a, hi = t; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (o.y + d.y * m - r - this.alt(o.x + d.x * m, o.z + d.z * m) < 0) hi = m; else lo = m; } out.t = lo; out.hit = true; out.box = null; const x = o.x + d.x * lo, z = o.z + d.z * lo, e = .15; const gx = (this.alt(x + e, z) - this.alt(x - e, z)) / (2 * e), gz = (this.alt(x, z + e) - this.alt(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); out.nx = -gx / l; out.ny = 1 / l; out.nz = -gz / l; break; } a = t; }
    }
    return out;
  }
}
const _n1 = [], _n2 = [], _n3 = [];
// distancia mínima entre dos segmentos (golpes contra cápsulas); devuelve d² y deja el punto en out
export function segSeg(a, b, c, d, out) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = d.x - c.x, vy = d.y - c.y, vz = d.z - c.z, wx = a.x - c.x, wy = a.y - c.y, wz = a.z - c.z;
  const A = ux * ux + uy * uy + uz * uz, E = vx * vx + vy * vy + vz * vz, F = vx * wx + vy * wy + vz * wz; let s = 0, t = 0;
  if (A < 1e-9 && E < 1e-9) { /* dos puntos */ } else if (A < 1e-9) t = clamp(F / E, 0, 1);
  else { const C = ux * wx + uy * wy + uz * wz; if (E < 1e-9) s = clamp(-C / A, 0, 1); else { const B = ux * vx + uy * vy + uz * vz, dn = A * E - B * B; s = dn > 1e-9 ? clamp((B * F - C * E) / dn, 0, 1) : 0; t = (B * s + F) / E; if (t < 0) { t = 0; s = clamp(-C / A, 0, 1); } else if (t > 1) { t = 1; s = clamp((B - C) / A, 0, 1); } } }
  const px = a.x + ux * s, py = a.y + uy * s, pz = a.z + uz * s, qx = c.x + vx * t, qy = c.y + vy * t, qz = c.z + vz * t;
  if (out) { out.x = qx; out.y = qy; out.z = qz; out.s = s; out.t = t; } return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
}
