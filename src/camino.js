// Búsqueda de caminos sobre las mismas cajas con las que se choca. La usan la medición automática y los enemigos
import { clamp } from './util.js';
// camino sobre una grilla de medio metro: libre = entra el cuerpo parado
export class Camino {
  constructor(fis, lim) { this.f = fis; this.P = .5; this.L = lim; this.N = Math.floor(lim * 2 / this.P) + 1; this.o = new Uint8Array(this.N * this.N); this.b = []; for (let j = 0; j < this.N; j++) for (let i = 0; i < this.N; i++) this.o[j * this.N + i] = this.libre(i * this.P - lim, j * this.P - lim, .42) ? 0 : 1; }
  libre(x, z, r) { const g = this.f.alt(x, z); for (const b of this.f.near(x - r, z - r, x + r, z + r, this.b)) { if (b.y1 <= g + .3 || b.y0 >= g + 1.65) continue; const ox = x - b.x, oz = z - b.z, lx = ox * b.c - oz * b.s, lz = ox * b.s + oz * b.c; if (Math.hypot(lx - clamp(lx, -b.hx, b.hx), lz - clamp(lz, -b.hz, b.hz)) < r) return false; } return true; }
  recta(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .2); for (let i = 1; i <= n; i++) if (!this.libre(ax + (bx - ax) * i / n, az + (bz - az) * i / n, .38)) return false; return true; }
  celda(x, z) { const N = this.N, i0 = clamp(Math.round((x + this.L) / this.P), 0, N - 1), j0 = clamp(Math.round((z + this.L) / this.P), 0, N - 1); for (let r = 0; r < 8; r++) for (let j = Math.max(0, j0 - r); j <= Math.min(N - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(N - 1, i0 + r); i++) if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) === r && !this.o[j * N + i]) return j * N + i; return -1; }
  buscar(ax, az, bx, bz) {
    const N = this.N, A = this.celda(ax, az), B = this.celda(bx, bz); if (A < 0 || B < 0) return null; const D = new Int32Array(N * N).fill(1e9), de = new Int32Array(N * N).fill(-1), Q = [[A]]; D[A] = 0; let u = 0;
    for (let c = 0; c < Q.length && D[B] === 1e9 || c <= D[B] && c < Q.length; c++) for (const k of Q[c] || []) { if (D[k] < c) continue; const i = k % N, j = (k - i) / N; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const I = i + di, H = j + dj; if (I < 0 || H < 0 || I >= N || H >= N) continue; const q = H * N + I; if (this.o[q] || di && dj && (this.o[j * N + I] || this.o[H * N + i])) continue; const e = c + (di && dj ? 14 : 10); if (e < D[q]) { D[q] = e; de[q] = k; (Q[e] || (Q[e] = [])).push(q); } } u = c; } void u;
    if (D[B] === 1e9) return null; const L = []; for (let k = B; k >= 0; k = de[k]) L.push([(k % N) * this.P - this.L, Math.floor(k / N) * this.P - this.L]); L.reverse(); L.push([bx, bz]); return L;
  }
}
