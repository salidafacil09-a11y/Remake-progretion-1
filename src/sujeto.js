// Cuando el jugador no manda sobre su cuerpo: se tapa los oídos por un grito, lo tienen agarrado de la cabeza, flota en una luz, cae
// contra el piso o está tirado y se levanta. Las poses son objetivos (manos, pies, cadera), como el resto de la animación
//   orejas   camina doblado con las manos en los oídos. No puede hacer nada más
//   preso    q.p: dónde lo tienen · q.k: cuánto se soltó (0-1), sube con cada toque del botón de atacar
//   aire     q.h: a qué altura lo llevan · q.rig: 0-1, la luz lo deja duro
//   cae      baja de golpe desde donde esté; al tocar llama a q.toca()
//   piso     tirado q.yace segundos y después se levanta
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { B } from './esqueleto.js';
import { vibra } from './tacto.js';
import { angDiff, clamp, damp, lerp, sat, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, H0 = .95;
const _a = V(), _b = V(), _c = V(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _e = new T.Euler();
export const LEVANTA = 1.35, POR_TOQUE = .115, AFLOJA = .17;
// ---------- entrar y salir ----------
export function sujetar(j, tipo, o = {}) {
  if (j.muerto) return null; j.apurar(); if (j.trepa || j.toma || j.tira) { j.trepa = j.toma = j.tira = null; } if (j.apunta || j.apAuto > 0) j.soltarMira(); if (j.esq) j.finEsquive(); j.rem = null; j.golpe = null; j.recarga = 0; j.cargaT = 0; j.tensa = 0; j.agachado = false; j.escucha = j.apu = j.apT = j.corre = j.trote = false; j.parkour = null; j.buf = {}; if (j.J.mue.abierto) j.J.mue.cerrar(true);
  // con las dos manos ocupadas, el arma larga queda en la espalda y vuelve sola
  const A = j.A; if (!j.colgada && A.clase !== 'manos' && A.clase !== 'tira' && !A.una) { j.colgada = true; j.esp.guardar(j.ranDe(j.arma), j.arma, j.an.pA, j.an.qA); }
  j.suj = { tipo, t: 0, k: 0, f: 0, y0: j.pos.y, ...o }; j.an.cambio(o.mez ?? .16); return j.suj;
}
export function soltar(j, inv = .7) { if (!j.suj) return; j.suj = null; j.suelo = true; j.vy = 0; j.vel.x = j.vel.z = 0; j.pos.y = j.J.mundo.fis.piso(j.pos.x, j.pos.z, j.pos.y + .3, .35); if (j.colgada) j.descolgar(); j.an.cambio(.22); j.an.pie.ok = false; j.tInv = inv; j.buf = {}; }
// lo tiran al piso. dir: hacia dónde sale · v: con cuánta fuerza (m/s) · yace: cuánto queda tirado (s)
export function derribar(j, dir, v = 4, yace = .5) { const q = sujetar(j, 'piso', { mez: .10, yace, boca: -1, vx: dir.x * v, vz: dir.z * v, sale: .30 }); if (q) j.yaw = Math.atan2(-dir.x, -dir.z); return q; }
// ---------- un paso ----------
// con los oídos tapados todavía camina, despacio
export function tapado(j, dt, E) { const q = j.suj; q.t += dt; if (q.t >= q.dur) { soltar(j, 0); return E; } return { ...E, mx: E.mx * .42, my: E.my * .42, correr: false, apuntar: false, atacar: false, atacarM: false, esquivar: false, saltar: false, agachar: false, recargar: false, x2: false, escuchar: false }; }
export function sujetado(j, dt, E, cam) {
  const q = j.suj, J = j.J; if (q.de && q.de.tiene !== q) { if (q.tipo === 'aire') { sujetar(j, 'cae', { yace: .4 }); } else soltar(j); return; } q.t += dt; j.golpe = null; j.vy = 0; j.suelo = true; j.lento = 0; j.pelea = 2; j.tTiro += dt; q.f = Math.max(0, q.f - dt * 3.4);
  if (q.tipo === 'preso') {
    if (!q.libre) q.k = Math.max(0, q.k - dt * AFLOJA); if (E.atacar) { q.k = Math.min(1, q.k + POR_TOQUE); if (q.k >= 1) q.libre = true; q.f = 1; q.n = (q.n || 0) + 1; q.lad = q.n % 2 ? 1 : -1; vibra(J, 16); J.son.sonar('ropa', .9, .9 + Math.random() * .3, j.pos, 0); if (q.n % 3 === 1) J.son.voz('herido', j.pos, .35, 1.1); }
    const w = 1 - Math.exp(-dt * 13); j.pos.x += (q.p.x - j.pos.x) * w; j.pos.z += (q.p.z - j.pos.z) * w; j.pos.y += (q.p.y - j.pos.y) * w; j.yaw += angDiff(q.yaw, j.yaw) * w;
  } else if (q.tipo === 'aire') { j.pos.y = q.y0 + q.h + .05 * S(q.t * 1.7) * sat(q.t); j.yaw += angDiff(q.yaw, j.yaw) * (1 - Math.exp(-dt * 3)); }
  else if (q.tipo === 'cae') { q.v = Math.min(34, (q.v || 6) + 130 * dt); j.pos.y -= q.v * dt; const g = J.mundo.fis.piso(j.pos.x, j.pos.z, j.pos.y + .3, .35); if (j.pos.y <= g) { j.pos.y = g; const f = q.toca; sujetar(j, 'piso', { mez: .06, yace: q.yace, boca: 1, golpe: 1 }); f && f(); if (!j.suj || j.muerto) return; } }
  else if (q.tipo === 'piso') { if (q.sale > 0) { q.sale -= dt; J.mundo.fis.mover(j.pos, q.vx * dt, q.vz * dt, .27, 1.0, .3); q.vx *= Math.exp(-dt * 3.5); q.vz *= Math.exp(-dt * 3.5); if (q.sale <= 0) { J.son.sonar('caeB', .6, 1.1, j.pos, .1); J.fx.polvo(j.pos, 10, .9); J.cam.golpe(.28); } } j.pos.y = damp(j.pos.y, J.mundo.fis.piso(j.pos.x, j.pos.z, j.pos.y + .2, .3), 18, dt); if (!q.son && q.t > q.yace) { q.son = true; J.son.tocar('ropa', 1.1); } if (q.t >= q.yace + LEVANTA) soltar(j, .8); }
  const f = cam.yaw; j.corre = j.apu = j.apT = j.trote = j.escucha = false; j.posar(dt, { mx: 0, my: 0 }, cam, { apu: false, apT: false, corre: false, agv: false, fx: S(f), fz: C(f) }); j.an.pisada = null;
}
// cuánto baja la cámara: tirado, el cuerpo está en el piso
export function bajo(j) { const q = j.suj; if (!q || q.tipo !== 'piso') return 0; return smooth(0, .25, q.t) * (1 - smooth(q.yace + LEVANTA * .25, q.yace + LEVANTA * .95, q.t)); }
// ---------- poses ----------
const l3 = (P, k, x, y, z, w = 1) => { const v = P.v; v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); }, l1 = (P, k, x, w = 1) => { P.v[k] = lerp(P.v[k], x, w); };
const palma = (P, l, b, e, w = 1) => { giroMano(_q, _a.set(b[0], b[1], b[2]), _b.set(e[0], e[1], e[2])); P[l].slerp(_q, w); };
// inclina la pose entera alrededor de la cadera
function vuelca(P, rx, rz) {
  const v = P.v; _q2.setFromEuler(_e.set(rx, 0, rz, 'XYZ')); _c.set(v[K.ca], H0 + v[K.ca + 1], v[K.ca + 2]); for (const k of [K.mR, K.mL, K.pR, K.pL]) { _a.set(v[k], v[k + 1], v[k + 2]).sub(_c).applyQuaternion(_q2).add(_c); v[k] = _a.x; v[k + 1] = _a.y; v[k + 2] = _a.z; } for (const k of [K.eR, K.eL]) { _a.set(v[k], v[k + 1], v[k + 2]).applyQuaternion(_q2); v[k] = _a.x; v[k + 1] = _a.y; v[k + 2] = _a.z; }
  P.R.premultiply(_q2); P.L.premultiply(_q2); v[K.gc + 1] += rx; v[K.gc + 2] += rz; v[K.cz + 1] += rx * .80; v[K.gR] += rx; v[K.gL] += rx;
}
const AB = [[1, 0, 0], [0, 0, 1]], abajoR = AB, abajoL = [[-1, 0, 0], [0, 0, 1]], colR = [[.05, .1, 1], [0, -1, .1]], colL = [[-.05, .1, 1], [0, -1, .1]];
// claves de levantarse: cadera (corrimiento y giro), columna, cabeza, manos, pies. m: 0 mano apoyada, 1 colgando
const ARRIBA = {
  // boca abajo: empuja con las manos, mete una rodilla y se para
  1: [[0, { ca: [0, -.83, 0], gc: 1.50, co: -.02, cz: 1.38, mL: [.30, .05, .60], mR: [-.33, .05, .34], pL: [.15, .08, -.80], pR: [-.13, .08, -.78], g: [1.35, 1.35], m: 0 }],
    [.20, { ca: [0, -.80, 0], gc: 1.42, co: -.16, cz: .95, mL: [.27, .05, .50], mR: [-.27, .05, .46], pL: [.14, .08, -.78], pR: [-.12, .08, -.76], g: [1.30, 1.30], m: 0 }],
    [.42, { ca: [0, -.56, -.05], gc: 1.12, co: -.10, cz: .55, mL: [.23, .05, .52], mR: [-.23, .05, .50], pL: [.13, .10, -.62], pR: [-.12, .10, -.36], g: [1.0, .75], m: 0 }],
    [.62, { ca: [0, -.46, -.10], gc: .78, co: .25, cz: .35, mL: [.21, .10, .42], mR: [-.24, .42, .22], pL: [.12, .11, -.42], pR: [-.12, .085, .10], g: [.70, 0], m: .4 }],
    [.82, { ca: [0, -.20, -.05], gc: .35, co: .34, cz: .15, mL: [.24, .62, .20], mR: [-.24, .64, .14], pL: [.11, .09, -.16], pR: [-.11, .085, .08], g: [.22, 0], m: 1 }], [1, null]],
  // de espaldas: se sienta, junta los pies y se levanta apoyando una mano
  '-1': [[0, { ca: [0, -.83, 0], gc: -1.48, co: .05, cz: -1.15, mL: [.42, .05, -.18], mR: [-.46, .05, -.38], pL: [.17, .08, .78], pR: [-.14, .08, .74], g: [-1.0, -1.0], m: 0 }],
    [.18, { ca: [0, -.83, 0], gc: -1.30, co: .30, cz: -.55, mL: [.36, .05, -.22], mR: [-.36, .05, -.24], pL: [.15, .08, .70], pR: [-.14, .08, .56], g: [-.7, -.3], m: 0 }],
    [.42, { ca: [0, -.80, .02], gc: -.40, co: .55, cz: .10, mL: [.30, .05, -.20], mR: [-.32, .05, -.16], pL: [.14, .085, .50], pR: [-.13, .085, .38], g: [-.1, 0], m: 0 }],
    [.64, { ca: [.02, -.52, .10], gc: .42, co: .55, cz: .25, mL: [.30, .06, .06], mR: [-.26, .52, .34], pL: [.13, .085, .16], pR: [-.12, .085, .30], g: [.25, 0], m: .35 }],
    [.84, { ca: [0, -.20, .05], gc: .32, co: .32, cz: .12, mL: [.25, .62, .18], mR: [-.24, .66, .18], pL: [.11, .085, .02], pR: [-.11, .085, .14], g: [.1, 0], m: 1 }], [1, null]]
};
function claves(P, L, u) {
  let i = 1; while (i < L.length - 1 && u > L[i][0]) i++; const [t0, A] = L[i - 1], [t1, D] = L[i], k = smooth(t0, t1, u), M = (n, c) => (D ? lerp(A[n][c], D[n][c], k) : A[n][c]), m = (n) => (D ? lerp(A[n], D[n], k) : A[n]), w = D ? 1 : 1 - k; if (w <= 0) return;
  l3(P, K.ca, M('ca', 0), M('ca', 1), M('ca', 2), w); l3(P, K.gc, 0, m('gc'), 0, w); l3(P, K.co, 0, m('co'), 0, w); l1(P, K.cz, 0, w); l1(P, K.cz + 1, m('cz'), w); l3(P, K.mL, M('mL', 0), M('mL', 1), M('mL', 2), w); l3(P, K.mR, M('mR', 0), M('mR', 1), M('mR', 2), w); l3(P, K.eL, .9, .1, -.5, w); l3(P, K.eR, -.9, .1, -.5, w); l3(P, K.pL, M('pL', 0), M('pL', 1), M('pL', 2), w); l3(P, K.pR, M('pR', 0), M('pR', 1), M('pR', 2), w);
  l1(P, K.gL, M('g', 0), w); l1(P, K.gR, M('g', 1), w); l1(P, K.gL + 1, .12, w); l1(P, K.gR + 1, -.12, w); const su = m('m'); for (const [l, a, c] of [['L', abajoL, colL], ['R', abajoR, colR]]) { giroMano(_q, _a.set(...a[0]), _b.set(...a[1])); giroMano(_q2, _a.set(...c[0]), _b.set(...c[1])); P[l].slerp(_q.slerp(_q2, su), w); } l1(P, K.dL, .15 + .3 * su, w); l1(P, K.dR, (P.arma ? 1.4 : .15) + .2 * su, w); l1(P, K.tL, 0, w); l1(P, K.tR, 0, w);
}
export function poseSujeto(j, P, dt) {
  const q = j.suj, t = q.t, v = P.v, an = j.an; v[K.ag] = 0; an.lib.w = 0; an.cerrojo = 0; an.r2.b = an.izq.b = an.izq.w = 0; an.ladea = 0; void dt;
  if (q.tipo === 'orejas') {
    const w = smooth(0, .15, t) * (1 - smooth(q.dur - .40, q.dur, t)), tr = S(t * 43) * .006; v[K.ca + 1] -= .15 * w; v[K.ca + 2] -= .05 * w; v[K.co + 1] += (.62 + .05 * S(t * 9)) * w; v[K.co] += .10 * S(t * 3.1) * w; l1(P, K.cz + 1, .80 + .06 * S(t * 11), w); l1(P, K.cz, .16 * S(t * 4.3), w);
    // las manos siguen a la cabeza de verdad (del cuadro anterior): si no, quedan al costado del cuello
    const R = j.per.root, h = j.per.H[B.head]; for (const l of ['L', 'R']) { const s = l === 'L' ? 1 : -1; _c.set(s * .096, .072, .012).applyMatrix4(h.matrixWorld); R.worldToLocal(_c); l3(P, l === 'L' ? K.mL : K.mR, _c.x + tr, _c.y, _c.z, w); palma(P, l, [0, -.55, -.85], [0, .85, -.45], w); l3(P, l === 'L' ? K.eL : K.eR, s * .9, -.25, .55, w); l1(P, l === 'L' ? K.dL : K.dR, l === 'R' && j.A.clase === 'cuerpo' ? 1.45 : .25, w); } return;
  }
  if (q.tipo === 'preso') {
    const f = q.f, g = .35 + .65 * f, la = q.lad || 1; P.set(K.ca, .03 * S(t * 7.1) * g, 0, .02 * S(t * 5.7) * g); P.set(K.gc, .14 * S(t * 5.3) * g, -.05 + .10 * S(t * 6.3) * g, .10 * la * f); P.set(K.co, -.12 * S(t * 5.3) * g, -.12 + .08 * S(t * 6.3 + 1) * g, -.05 * la * f); P.set(K.cz, .05 * S(t * 8) * g, -.10);
    // patalea en el aire
    for (const l of ['L', 'R']) { const s = l === 'L' ? 1 : -1, p = t * (6 + 4 * f) + (s > 0 ? 0 : Math.PI), a = .35 + .65 * f; P.set(l === 'L' ? K.pL : K.pR, s * (.10 + .03 * a), an.tob + .05 + .15 * a * Math.max(0, S(p)), -.05 + .19 * a * C(p)); P.set(l === 'L' ? K.gL : K.gR, .62 + .3 * S(p) * a, s * .15); v[l === 'L' ? K.tL : K.tR] = -.2; }
    // se cuelga de las muñecas de quien lo tiene
    const R = j.per.root, H = q.de.per.H; R.position.copy(j.pos); R.rotation.set(0, j.yaw, 0); R.updateMatrixWorld(); for (const l of ['L', 'R']) { const s = l === 'L' ? 1 : -1, o = l === 'L' ? 'R' : 'L'; _c.setFromMatrixPosition(H[B['fore' + o]].matrixWorld); _a.setFromMatrixPosition(H[B['hand' + o]].matrixWorld); _c.lerp(_a, .74 + .05 * S(t * 9 + s) * f); R.worldToLocal(_c); P.set(l === 'L' ? K.mL : K.mR, _c.x + s * .015, _c.y + .01, _c.z); palma(P, l, [s * .2, .5, -.8], [-s * .75, .62, .25]); P.set(l === 'L' ? K.eL : K.eR, s * .8, -.65, .1); v[l === 'L' ? K.dL : K.dR] = 1.0; } return;
  }
  if (q.tipo === 'aire') {
    // lo levantan: se va para atrás, manotea y patalea buscando enderezarse, hasta que la luz lo deja duro
    const rg = q.rig || 0, a = (1 - rg) * smooth(0, .45, t), ca = 1 - rg, rx = (-1.02 * smooth(.05, 1.0, t) * (1 - smooth(1.15, 1.95, t)) + .42 * smooth(1.2, 2.0, t) * (1 - smooth(2.1, 2.9, t)) - .26 * smooth(2.2, 3.0, t)) * ca - .10 * rg, rz = (.42 * S(t * 1.55 + .3) * smooth(.2, .9, t) * (1 - .45 * smooth(1.8, 3, t))) * ca;
    P.set(K.ca, 0, 0, 0); P.set(K.gc, .30 * S(t * 1.2) * a, .10 * S(t * 3.1) * a, 0); P.set(K.co, -.42 * S(t * 2.3 + .6) * a, .22 * S(t * 2.9) * a + .16 * a - .20 * rg, .20 * S(t * 2.1) * a); P.set(K.cz, .15 * S(t * 2.0) * a, .22 * a - .42 * rg);
    for (const l of ['L', 'R']) { const s = l === 'L' ? 1 : -1, p = t * 5.1 + (s > 0 ? 0 : 2.5), p2 = t * 4.2 + (s > 0 ? 0 : Math.PI); P.set(l === 'L' ? K.mL : K.mR, s * lerp(.34 + .20 * C(p * .7), .70, rg), lerp(1.40 + .34 * S(p), 1.47, rg), lerp(.10 + .30 * C(p), -.05, rg)); palma(P, l, [-s * .2, .3, .9], [s * .8, .1, .4]); palma(P, l, [0, .2, 1], [s, .15, 0], rg); P.set(l === 'L' ? K.eL : K.eR, s * .5, -.8, -.5); v[l === 'L' ? K.dL : K.dR] = l === 'R' && j.A.clase === 'cuerpo' ? 1.4 : .12; P.set(l === 'L' ? K.pL : K.pR, s * lerp(.12, .045, rg), an.tob + lerp(.16 + .16 * S(p2), -.02, rg), lerp(.02 + .26 * C(p2), -.04, rg)); P.set(l === 'L' ? K.gL : K.gR, lerp(.35 + .4 * S(p2), .95, rg), s * .10); v[l === 'L' ? K.tL : K.tR] = 0; }
    vuelca(P, rx, rz); an.ladea = rz * .5; return;
  }
  if (q.tipo === 'cae') { const u = smooth(0, .15, t); P.set(K.ca, 0, -.80 * u, 0); P.set(K.gc, 0, 1.50 * u, 0); P.set(K.co, 0, -.30 * u, 0); P.set(K.cz, 0, 1.0 * u); for (const l of ['L', 'R']) { const s = l === 'L' ? 1 : -1; P.set(l === 'L' ? K.mL : K.mR, s * .50, .30, .45); palma(P, l, [-s, 0, 0], [0, .1, 1]); P.set(l === 'L' ? K.eL : K.eR, s, .6, -.3); P.set(l === 'L' ? K.pL : K.pR, s * .16, .36, -.68); P.set(l === 'L' ? K.gL : K.gR, 1.5, s * .1); } return; }
  // tirado: respira, tiembla un poco con el golpe y se levanta
  P.arma = j.A.clase === 'cuerpo'; const u = t < q.yace ? 0 : (t - q.yace) / LEVANTA, L = ARRIBA[q.boca]; claves(P, L, clamp(u, 0, 1)); if (u <= 0) { const b = S(t * 5.2) * .012, r = q.golpe ? Math.exp(-t * 9) * .10 * Math.abs(S(t * 22)) : 0; v[K.ca + 1] += r; v[K.co + 1] += b; v[K.cz + 1] += b * 1.5; }
}
