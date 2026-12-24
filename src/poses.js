// Poses por claves para los enemigos: [momento 0-1, giros por hueso, curva de llegada]. Un '+' delante del hueso suma a lo que ya venía
// haciendo; sin el signo, lo reemplaza. hipsY sube o baja la cadera. Los giros son XYZ, como en marcha.js
import { B } from './esqueleto.js';
import { lerp, sat } from './util.js';
const Z3 = [0, 0, 0], curva = (e, u) => (e === 'i' ? u * u * (.35 + .65 * u) : e === 'o' ? 1 - (1 - u) * (1 - u) : e === 'l' ? u : u * u * (3 - 2 * u));
const esp = (o) => { const r = {}; for (const k in o) { const m = k[0] === '+' ? '+' : '', n = m ? k.slice(1) : k, q = n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n, [a, b, c] = o[k]; r[m + q] = n === 'hipsY' ? o[k] : [a, -b, -c]; } return r; };
export const espejo = (L) => L.map(([t, o, e]) => [t, esp(o), e]);
// aplica un clip sobre los giros E (uno por hueso) con peso w. Devuelve cuánto se corre la cadera
export function clip(E, L, u0, w = 1) {
  let y = 0, i = 1; while (i < L.length - 1 && u0 > L[i][0]) i++; const A = L[i - 1], D = L[i], u = curva(D[2], sat((u0 - A[0]) / (D[0] - A[0])));
  for (const q of new Set([...Object.keys(A[1]), ...Object.keys(D[1])])) { const m = q[0] === '+', o = q === 'hipsY' ? null : E[B[m ? q.slice(1) : q]], va = A[1][q] || (m || !o ? Z3 : o.slice()), vb = D[1][q] || (m || !o ? Z3 : o.slice()); if (!o) { y += lerp(va[0], vb[0], u) * w; continue; } for (let j = 0; j < 3; j++) { const x = lerp(va[j], vb[j], u); o[j] = m ? o[j] + x * w : lerp(o[j], x, w); } } return y;
}
// resorte suelto para los sacudones
export const res = () => ({ x: 0, v: 0 });
export const tira = (r, dt, k = 150, a = 13, m = .9) => { r.v += (-r.x * k - r.v * a) * dt; r.x = Math.max(-m, Math.min(m, r.x + r.v * dt)); };
