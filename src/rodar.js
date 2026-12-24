// Rodada y paso atrás. La rodada es una voltereta por encima del hombro: el cuerpo se agacha, se hace una bola alrededor de sus rodillas,
// da la vuelta entera apoyado en el piso y sale ya parado. La altura de la cadera no está puesta a mano: sale de qué parte del cuerpo
// toca el suelo en cada momento, así nunca flota ni se hunde
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { B } from './esqueleto.js';
import { lerp, sat, smooth } from './util.js';
// iIni-iFin: cuándo no te pueden tocar · otra: desde cuándo se puede encadenar la segunda · sale: desde cuándo se puede pegar
// dist: metros · mov: [segundo, qué parte del recorrido lleva] · cadena y espera: dos seguidas y después hay que tomar aire
export const ROD = { dur: .64, iIni: .04, iFin: .40, otra: .50, sale: .42, dist: 3.25, distCorre: 3.75, mov: [[0, 0], [.10, .17], [.30, .70], [.45, .925], [.64, 1]] };
export const ATRAS = { dur: .44, iIni: .03, iFin: .24, otra: .34, sale: .24, dist: 1.75, distCorre: 1.75, mov: [[0, 0], [.04, .02], [.26, .92], [.36, 1], [.44, 1]] };
export const CADENA = 2, ESPERA = .72, GUARDADO = .34;
// curva suave que pasa por los puntos (sin pasarse de largo)
export function curva(L, t) { if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t < L[i][0]) { const a = L[i - 1], b = L[i], h = b[0] - a[0], p = (b[1] - a[1]) / h, z = L[i - 2], c = L[i + 1], pa = z ? (a[1] - z[1]) / (a[0] - z[0]) : p, pb = c ? (c[1] - b[1]) / (c[0] - b[0]) : p, ta = z ? pa * p > 0 ? 2 * pa * p / (pa + p) : 0 : p, tb = c ? pb * p > 0 ? 2 * pb * p / (pb + p) : 0 : 0, u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * ta + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * h * tb; } return L[L.length - 1][1]; }
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), R2 = Math.PI * 2, H0 = .95;
const GIRO = [[0, .10], [.09, 1.25], [.18, 2.95], [.27, 4.60], [.37, 5.82], [.48, 6.34], [.64, R2]], BOLA = [[0, 0], [.05, .30], [.13, 1], [.29, 1], [.40, .34], [.52, 0], [.64, 0]], CURVA = [[0, .25], [.09, .80], [.18, 1.12], [.29, 1.02], [.40, .62], [.52, .24], [.64, .06]], BAJA = [[0, -.12], [.08, -.40], [.30, -.52], [.40, -.46], [.52, -.21], [.64, -.03]];
const q = Q(), qs = Q(), qt = Q(), qh = Q(), _e = new T.Euler(), _p = V(), _v = V(), _w = V(), _b = V(), _f = V(), C = V(0, .10, .13), rod = Q();
// puntos del cuerpo hecho una bola, en el espacio de la cadera: [hueso del tronco o -1, corrimiento, radio]
const PUNTOS = [[-1, V(0, -.05, -.07), .075], [-1, V(0, .06, -.09), .05], [B.spine2, V(0, .05, -.09), .055], [B.chest, V(0, .06, -.10), .06], [B.chest, V(-.12, .10, -.04), .06], [B.neck, V(0, .02, -.05), .05], [B.head, V(0, .10, -.05), .085], [B.head, V(0, .12, .05), .06]];
export function poseRodar(j, P) {
  const e = j.esq, t = e.t, an = j.an, H = j.per.H, v = P.v, th = curva(GIRO, t), w = sat(curva(BOLA, t)), fl = curva(CURVA, t), esc = j.per.esc, sg = e.lado;
  // cadera: gira entera; sobre el hombro (sg) y con el cuerpo apenas de costado, que es como rueda alguien que no quiere romperse el cuello
  v[K.gc] = lerp(v[K.gc], .34 * sg, w); v[K.gc + 1] = th; v[K.gc + 2] = lerp(v[K.gc + 2], .30 * sg, w); q.setFromEuler(_e.set(th, v[K.gc], v[K.gc + 2], 'YXZ')); v[K.co] = lerp(v[K.co], -.16 * sg, w); v[K.co + 1] = fl; v[K.co + 2] = lerp(v[K.co + 2], -.10 * sg, w);
  // la cabeza va metida contra el pecho mientras rueda y al salir ya mira adelante
  { const m = smooth(.0, .09, t) * (1 - smooth(.31, .50, t)); v[K.cz + 1] = lerp(th < Math.PI ? v[K.cz + 1] : R2 + v[K.cz + 1], th + fl + .42, m); v[K.cz] = lerp(v[K.cz], .30 * sg, m); }
  // ---- altura: lo más bajo del cuerpo toca el piso
  let y = -9; const pts = (o, r) => { y = Math.max(y, r - o.y); }; qs.copy(q); _p.set(0, 0, 0); qt.setFromEuler(_e.set(fl / 3, v[K.co] / 3, v[K.co + 2] / 3, 'YXZ')); let k = 0; for (; PUNTOS[k][0] < 0; k++) pts(_v.copy(PUNTOS[k][1]).applyQuaternion(q), PUNTOS[k][2]);
  for (const b of [B.spine, B.spine2, B.chest, B.neck, B.head]) { _p.add(_v.copy(H[b].position).applyQuaternion(qs)); if (b === B.neck) qs.setFromEuler(_e.set(th + fl + .15, 0, 0)); else if (b === B.head) qs.setFromEuler(_e.set(th + fl + .42, 0, 0)); else qs.multiply(qt); for (; k < PUNTOS.length && PUNTOS[k][0] === b; k++) pts(_v.copy(PUNTOS[k][1]).applyQuaternion(qs).add(_p), PUNTOS[k][2]); }
  const pie = (l) => { const s = l === 'L' ? 1 : -1, r = s === sg ? 0 : 1; return _w.set(s * .085, -.33 + .05 * r, .15 + .07 * r).applyQuaternion(q); };
  for (const l of 'LR') if (w > .5) pts(pie(l), .06); _v.copy(C).applyQuaternion(q); const cx = v[K.ca] * (1 - w), cy = lerp(H0 + curva(BAJA, t), Math.max(y, .10), w), cz = lerp(v[K.ca + 2], C.z - _v.z, w); P.set(K.ca, cx, cy - H0, cz);
  // ---- pies: el que empuja queda atrás donde estaba, se recogen contra el cuerpo y caen adelante, uno antes que el otro
  const falta = j.choque ? 0 : e.d * (1 - curva(e.R.mov, t)) / esc, c = Math.cos(j.yaw), s = Math.sin(j.yaw), F = an.pie;
  for (const l of ['L', 'R']) {
    const i = l === 'L' ? 1 : -1, ad = i === sg, sale = t < .2, k = i > 0 ? K.pL : K.pR, kg = i > 0 ? K.gL : K.gR, b = pie(l); b.x += cx; b.y += cy; b.z += cz; let x, h, z, gi, u;
    if (sale) { const p = e['p' + l], dx = p[0] - j.pos.x, dz = p[1] - j.pos.z, al = ad ? smooth(.05, .16, t) : smooth(.02, .12, t); x = (dx * c - dz * s) / esc; z = (dx * s + dz * c) / esc; const ln = Math.hypot(x, z - cz), mx = .62; if (ln > mx) { x *= mx / ln; z = cz + (z - cz) * mx / ln; } h = an.tob + .11 * smooth(.02, .10, t); gi = .75 * smooth(.0, .09, t); u = 1 - al; }
    else { const cae = ad ? smooth(.27, .375, t) : smooth(.31, .45, t); x = i * .115; z = Math.min(.52, falta * (ad ? 1 : .55)) + (ad ? .15 : -.13) * (1 - .55 * smooth(.50, .64, t)); h = an.tob + (ad ? 0 : .05 * (1 - smooth(.42, .56, t))); gi = ad ? -.22 * (1 - smooth(.35, .42, t)) : .50 * (1 - smooth(.44, .60, t)); u = cae; }
    P.set(k, lerp(b.x, x, u), lerp(b.y, h, u), lerp(b.z, z, u)); P.set(kg, lerp(th - .35, sale ? gi : R2 + gi, u), lerp(0, i * .16, u)); F[l].x = j.pos.x + (x * c + z * s) * esc; F[l].z = j.pos.z + (-x * s + z * c) * esc; F[l].a = j.yaw + i * .16; F[l].t = 1; v[i > 0 ? K.tL : K.tR] = sale ? -.5 * gi * u : ad ? 0 : -.5 * gi * u;
  }
  F.ok = true;
  // ---- brazos: la mano del hombro que rueda busca el piso y el arma va cruzada contra el pecho, siempre de costado para no clavarla
  const A = j.A, mano = (l, x, y, z, b, f, m) => { _v.set(x, y, z).applyQuaternion(q); _v.x += cx; _v.y += cy; _v.z += cz; const k = l === 'R' ? K.mR : K.mL; for (let i = 0; i < 3; i++) v[k + i] = lerp(v[k + i], _v.getComponent(i), m); if (b) { giroMano(qh, _b.set(...b), _f.set(...f)).premultiply(q); if (l === 'R' && A.fija) qh.multiply(qs.copy(A.q).invert()); P[l].slerp(qh, m); } }, m = Math.max(w, smooth(.0, .06, t) * (1 - smooth(.38, .54, t)));
  if (A.fija) { const arco = A.tipo === 'arco'; mano('R', -.13, .24, .27, arco ? [0, .1, 1] : [1, .12, .10], arco ? [1, 0, 0] : [0, -1, .1], m); if (v[K.ag] < .5) mano('L', .20, .22, .28, null, null, m); }
  else if (A.L && !A.una) { const ad = A.L.p.z > 0; mano('R', ad ? -.16 : -.02, .22, .30, ad ? [1, .06, .06] : [-1, .10, .06], [0, .1, 1], m); }
  else { mano('R', -.21, .16, .27, A.clase === 'manos' ? [-.2, .9, .3] : [-.95, .12, .28], A.clase === 'manos' ? [0, -.3, 1] : [0, -.25, 1], m); mano('L', .20, .10, .28, [.25, .95, .1], [0, -.2, 1], m); v[K.ag] *= 1 - m; v[K.dL] = lerp(v[K.dL], .7, m); }
  // la mano que busca el suelo antes de meter el hombro
  if (!(A.L && !A.una) && !A.fija) { const u = smooth(.02, .09, t) * (1 - smooth(.14, .21, t)), l = sg > 0 && A.clase !== 'manos' || sg > 0 ? 'L' : A.clase === 'manos' ? 'R' : null; if (l) { const k = l === 'R' ? K.mR : K.mL; v[k] = lerp(v[k], sg * .20, u); v[k + 1] = lerp(v[k + 1], .05, u); v[k + 2] = lerp(v[k + 2], cz + .42, u); } }
  // codos y rodillas apuntan según cómo está girado el cuerpo, no según el piso
  an.rueda = rod.copy(q);
}
// al terminar (o si algo la corta) el cuerpo dio una vuelta entera: se descuenta para que la mezcla no la deshaga
export function desenrolla(an) { an.rueda = null; const o = an.out.v; for (const k of [K.gc + 1, K.cz + 1, K.gR, K.gL]) o[k] -= R2 * Math.round(o[k] / R2); }
