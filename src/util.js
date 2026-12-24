// Cuentas chicas que usa todo el juego
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const rng = (seed) => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const hash2 = h2;
export function noise2(x, y) {
  const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
  return lerp(lerp(h2(X, Y), h2(X + 1, Y), u), lerp(h2(X, Y + 1), h2(X + 1, Y + 1), u), v) * 2 - 1;
}
export const fbm2 = (x, y, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise2(x + i * 19.7, y - i * 7.3); x *= 2.03; y *= 2.03; a *= .5; } return s; };
// resorte con amortiguación crítica: llega sin pasarse ni dar tirones (cámara y poses)
export class Spring {
  constructor(x = 0) { this.x = x; this.v = 0; }
  to(target, time, dt) { const w = 2 / Math.max(1e-4, time), k = w * dt, e = 1 / (1 + k + .48 * k * k + .235 * k * k * k), c = this.x - target, t = (this.v + w * c) * dt; this.v = (this.v - w * t) * e; this.x = target + (c + t) * e; return this.x; }
  set(x) { this.x = x; this.v = 0; }
}
