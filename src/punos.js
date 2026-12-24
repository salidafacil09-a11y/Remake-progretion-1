// Pelea a mano limpia. Cada golpe nace en el piso: primero empuja la cadera, después gira el torso y al final sale la mano (por eso
// pesa). Cuatro golpes bien distintos: directo de adelante, cruzado de atrás, gancho y uno de abajo hacia arriba que cierra la serie.
//   carga    cómo se junta el cuerpo antes de soltar          choque   cómo está en el instante en que pega
//   ca cadera (x, y, z) · gc giro de cadera · co giro del torso · cz cabeza (giro, inclinación y ladeo cada uno)
//   M mano que pega · O la otra, que cubre la cara · b hacia dónde queda el pulgar · e hacia dónde apuntan los nudillos · c codo
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { lerp, sat, smooth } from './util.js';
const V = (a) => new T.Vector3(...a), _a = new T.Vector3(), _b = new T.Vector3(), _h = new T.Vector3(), _q = new T.Quaternion(), _r = new T.Quaternion();
const S = (x) => { x = sat(x); return x * x * (3 - 2 * x); };
const g = (o) => { o.tipo = 'puno'; for (const f of [o.carga, o.choque]) { f.M = V(f.M); f.O = V(f.O); f.b = V(f.b); f.e = V(f.e); } if (o.medio) o.medio = V(o.medio); return o; };
export const PUNOS = () => [
  // directo de izquierda: sale derecho del mentón y vuelve igual de rápido
  g({ lado: 'L', dur: .37, t0: .075, t1: .150, t2: .200, para: .022, f: .8, r: .078, paso: .24, pies: [.10, -.12, .20, -.12], tal: { R: .35 },
    carga: { ca: [0, -.022, -.012], gc: [-.14, .02, 0], co: [-.20, .10, .02], cz: [.02, .04], M: [.115, 1.195, .200], O: [-.070, 1.235, .165], b: [-.45, .80, -.30], e: [0, .25, .95], c: [.60, -.90, -.15] },
    choque: { ca: [.008, -.034, .078], gc: [-.36, .06, 0], co: [-.66, .16, -.05], cz: [0, .06], M: [.018, 1.262, .570], O: [-.050, 1.232, .185], b: [-1, .12, 0], e: [-.03, .05, 1], c: [.80, -.45, -.20] } }),
  // cruzado de derecha: la cadera pasa de largo y el talón de atrás gira
  g({ lado: 'R', dur: .50, t0: .105, t1: .200, t2: .275, para: .034, f: 1.2, r: .084, paso: .30, pies: [.13, -.16, .17, -.10], tal: { R: .85, gR: .42 },
    carga: { ca: [-.012, -.050, -.026], gc: [-.40, .03, -.02], co: [-.62, .08, -.05], cz: [.06, .06], M: [-.115, 1.180, .110], O: [.098, 1.225, .245], b: [.40, .85, -.25], e: [0, .30, .95], c: [-.70, -.80, -.30] },
    choque: { ca: [.022, -.062, .105], gc: [.44, .08, .03], co: [.66, .24, .06], cz: [-.06, .10], M: [.022, 1.235, .600], O: [.085, 1.205, .200], b: [1, .12, 0], e: [.02, .0, 1], c: [-.80, -.35, -.25] } }),
  // gancho de izquierda: el codo sube a la altura del hombro y todo el cuerpo gira con él
  g({ lado: 'L', dur: .60, t0: .150, t1: .255, t2: .350, para: .040, f: 1.55, r: .090, paso: .20, pies: [.12, -.13, .14, -.13], tal: { L: .60, gL: -.55 },
    carga: { ca: [.030, -.082, -.010], gc: [.26, .05, .05], co: [.52, .14, .14], cz: [-.10, .08], M: [.255, 1.150, .070], O: [-.066, 1.205, .190], b: [-.20, .75, .35], e: [-.10, .10, 1], c: [1, .10, -.45] },
    medio: [.345, 1.235, .330],
    choque: { ca: [-.022, -.046, .062], gc: [-.44, .06, -.04], co: [-.74, .10, -.10], cz: [.10, .06], M: [-.075, 1.262, .410], O: [-.055, 1.225, .185], b: [.10, .92, -.30], e: [-.97, .02, .22], c: [1, .42, .10] } }),
  // de abajo hacia arriba: se hunde, junta y sube con las dos piernas. Cierra la serie y levanta al que lo recibe
  g({ lado: 'R', dur: .84, t0: .225, t1: .335, t2: .510, para: .055, f: 2.2, r: .095, pesa: 1, paso: .36, pies: [.12, -.14, .18, -.08], tal: { R: 1.0, L: .30, gR: .35 },
    carga: { ca: [-.035, -.185, .010], gc: [-.26, .10, -.06], co: [-.58, .34, -.20], cz: [.08, -.10], M: [-.190, .890, .110], O: [.085, 1.120, .235], b: [-.90, .35, .10], e: [.05, .05, 1], c: [-.60, -.40, -.90] },
    medio: [-.105, .985, .430],
    choque: { ca: [.018, .022, .098], gc: [.40, .02, .05], co: [.62, -.12, .08], cz: [-.06, .0], M: [.0, 1.400, .400], O: [.095, 1.225, .180], b: [-.96, .10, .20], e: [.05, 1, .10], c: [-.30, -1, .25] } })
];
const cs = [['ca', K.ca, 1], ['gc', K.gc, 0], ['co', K.co, 0]];
export function posarPuno(G, t, P, an, corte, tc) {
  const v = P.v, x = (t - G.t0) / (G.t1 - G.t0), A = S(t / G.t0), r = S((t - G.t1 - G.para) / (G.dur - G.t1 - G.para)), C = G.carga, D = G.choque;
  // cadena: cadera, torso, mano. La mano arranca última y es la que más acelera
  const uh = S(x / .78), ut = S((x - .06) / .84); let um = Math.pow(sat((x - .12) / .88), 1.45); if (corte != null) um = Math.min(um, corte) - .16 * sat((t - tc) / .09); const pasa = x > 1 ? .05 * (1 - Math.exp(-(t - G.t1) / .045)) : 0;
  const mz = (b, c, d, u) => { const m = lerp(lerp(b, c, A), d, u); return lerp(m, b, r); };
  for (const [n, k, suma] of cs) { const u = n === 'co' ? ut : uh; for (let i = 0; i < 3; i++) v[k + i] = suma ? v[k + i] + mz(0, C[n][i], D[n][i], u + pasa) : mz(v[k + i], C[n][i], D[n][i], u + pasa); }
  v[K.cz] = mz(v[K.cz], C.cz[0], D.cz[0], ut); v[K.cz + 1] = mz(v[K.cz + 1], C.cz[1], D.cz[1], ut);
  const l = G.lado, o = l === 'R' ? 'L' : 'R', km = l === 'R' ? K.mR : K.mL, ko = l === 'R' ? K.mL : K.mR, em = l === 'R' ? K.eR : K.eL, w = um + (x > 1 && corte == null ? pasa : 0);
  if (G.medio) { const a = (1 - w) * (1 - 2 * w), b = 4 * w * (1 - w), e = w * (2 * w - 1); _h.copy(C.M).multiplyScalar(a).addScaledVector(G.medio, b).addScaledVector(D.M, e); } else _h.copy(C.M).lerp(D.M, w);
  for (let i = 0; i < 3; i++) { const q = _h.getComponent(i), b = v[km + i]; v[km + i] = lerp(lerp(b, q, A), b, r); v[ko + i] = mz(v[ko + i], C.O.getComponent(i), D.O.getComponent(i), ut); v[em + i] = mz(v[em + i], C.c[i], D.c[i], um); }
  giroMano(_q, C.b, C.e); giroMano(_r, D.b, D.e); _q.slerp(_r, S((um - .25) / .70)); P[l].slerp(_q, A * (1 - r)); v[K.dR] = v[K.dL] = 2.1;
  // el talón de atrás se levanta y el pie gira con la cadera
  const T_ = G.tal, ff = uh * (1 - r); for (const [q, kg, kt, kp] of [['R', K.gR, K.tR, K.pR], ['L', K.gL, K.tL, K.pL]]) if (T_[q]) { const h = T_[q] * .75 * ff; v[kg] += h; v[kt] -= h * .8; v[kp + 1] += Math.sin(h) * .085; v[kg + 1] += (T_['g' + q] || 0) * ff; }
  return x >= 0 && x <= 1.05 ? sat(x) : -1;
}
// guardia: codos pegados, puños a la altura del mentón y el cuerpo que no se queda quieto
export function guardiaPunos(P, I, s, an) {
  const w = s.pelea * (1 - I.run); if (w <= 0) return; const v = P.v, L = (k, x) => { v[k] = lerp(v[k], x, w); }, t = an.t, vai = Math.sin(t * 3.1), reb = Math.abs(Math.sin(t * 3.1 + .5)) * (1 - I.mv * .6), ag = s.agacha * .30;
  L(K.mR, -.074 + vai * .004); L(K.mR + 1, 1.208 - ag + reb * .008); L(K.mR + 2, .175 + vai * .006); L(K.mL, .104 + vai * .005); L(K.mL + 1, 1.200 - ag + reb * .010); L(K.mL + 2, .285 - vai * .008);
  for (const l of ['R', 'L']) { const sg = l === 'L' ? 1 : -1, k = l === 'R' ? K.eR : K.eL; giroMano(_q, _a.set(-sg * .42, .66, -.62), _b.set(-sg * .12, .72, .68)); P[l].slerp(_q, w); L(k, sg * .55); L(k + 1, -1); L(k + 2, -.12); } L(K.dR, 2.1); L(K.dL, 2.1);
  v[K.co] -= .32 * w; v[K.gc] -= .24 * w; v[K.co + 1] += .13 * w; v[K.ca + 1] -= (.030 + .010 * reb) * w; v[K.ca] += .010 * vai * w; v[K.co + 2] -= .02 * vai * w; v[K.cz + 1] += .08 * w;
}
