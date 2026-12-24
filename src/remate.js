// Ataque por la espalda. No tiene botón: si estás detrás de un Bendito y pegás, sale esto. Hay tres maneras, según lo que lleves
//   punta    lo agarra del hombro, le clava el arma en la espalda, la revuelve y la saca de una patada
//   golpe    le quiebra la rodilla de una patada y, arrodillado, le baja el golpe más pesado del arma en la nuca
//   manos    le agarra la cabeza con las dos manos y se la da vuelta
// Mientras dura, los dos cuerpos van sincronizados: el jugador se acomoda detrás de él y nadie le puede pegar
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { posarGolpe } from './armas.js';
import { B } from './esqueleto.js';
import { tactoGolpe, vibra } from './tacto.js';
import { angDiff, clamp, lerp, sat, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _q = new T.Quaternion();
export const CONO = 2.05, ALCANCE = 1.75;
// estocada para las armas que no tienen: a una mano (machete) y a dos (katana)
const n = (...v) => V(...v).normalize();
const UNA = { tipo: 'punta', dur: .60, t0: .16, t1: .24, t2: .36, vuelve: 1, hs: V(-.30, 1.02, -.16), he: V(-.05, 1.17, .42), b: n(.05, .10, 1), filo: n(0, -1, .1), c0: [-.30, -.60, .02, 0, -.03, -.05], c1: [.26, .50, .20, 0, -.09, .12], paso: 0, f: 1, eR: [-.7, -.3, -.7] };
const DOS = { tipo: 'punta', dur: .70, t0: .20, t1: .28, t2: .42, vuelve: 1, hs: V(-.20, 1.06, -.06), he: V(-.03, 1.16, .44), b: n(.03, .08, 1), filo: n(0, -1, .1), c0: [-.30, -.54, .04, 0, -.05, -.06], c1: [.16, .26, .24, 0, -.11, .14], paso: 0, f: 1, eR: [-.7, -.2, -.7], eL: [.7, -.5, -.2] };
const CLAVA = ['cuchillo', 'punzon', 'lanza', 'alabarda', 'katana'], TC = .27, QUEDA = .44, PATEA = .26;
// cuánto saca según el arma: las hojas cortas son malas de frente y buenísimas acá
const FILO = { cuchillo: 2.3, punzon: 2.5, katana: 1.35, lanza: 1.3 };
function plan(A) {
  if (A.clase === 'manos') return { tipo: 'manos', D: .50, tc: .56, T: 1.30, sale: .56 };
  if (CLAVA.includes(A.fam) || A.id === 'machete') { const L = A.golpes.filter((g) => g.tipo === 'punta'), G = L.length ? L[L.length - 1] : A.una ? UNA : DOS, D = clamp(G.he.z + A.largo - .20, .62, 1.62); return { tipo: 'punta', G, D, tc: TC, T: TC + QUEDA + .62, sale: TC + QUEDA }; }
  const G = A.golpes[A.golpes.length - 1]; return { tipo: 'golpe', G, D: clamp(A.largo * .72 + .42, .66, 1.16), tc: PATEA + G.t1 - .02, T: PATEA + G.t2 + .22, sale: PATEA + G.t1 };
}
export const danoRemate = (A) => Math.round(150 + (A.golpes ? A.golpes[0].dano : 16) * 2.7 * (FILO[A.fam] || 1));
// ---------- ¿hay alguien dándote la espalda? ----------
export function espalda(j) {
  const J = j.J, A = j.A; if (A.clase !== 'cuerpo' && A.clase !== 'manos' || !j.suelo || j.ocupado || j.rem || j.muerto) return null; let b = null, m = 1e9; for (const e of J.enem.L) {
    if (!e.daEspalda || !e.daEspalda()) continue; const x = j.pos.x - e.pos.x, z = j.pos.z - e.pos.z, d = Math.hypot(x, z); if (d > ALCANCE + Math.max(0, A.largo - .6) * .4 || d >= m || Math.abs(j.pos.y - e.pos.y) > .55) continue;
    if (Math.abs(angDiff(Math.atan2(x, z), e.yaw)) < CONO) continue; if (J.fij.q !== e && Math.abs(angDiff(Math.atan2(-x, -z), j.yaw)) > (d < 1.5 ? 2.4 : 1.4)) continue; m = d; b = e; } return b;
}
export function rematar(j, e) {
  const J = j.J, A = j.A, p = plan(A), sig = !e.despierto; j.buf.golpe = 0; if (j.esq) j.finEsquive(); j.golpe = null; j.agachado = false; j.recarga = 0; j.combo = 0; j.rem = { ...p, t: 0, q: e, sig, yaw: e.yaw, d: Math.round(danoRemate(A) * (sig ? 2 : 1)), dio: false, solto: false, lado: 0 }; j.pelea = 4; j.an.cambio(.13); j.tInv = p.T + .25;
  e.expone(j.rem); J.son.tocar('ropa', 1.2); J.son.golpe(A.golpeSon || 'mano', { pesa: true, t0: .1, t1: .2 }); J.cam.golpe(.12);
  // la cámara se corre al costado que tenga lugar, para que se vea a los dos
  const y = e.yaw, F = J.mundo.fis, r = {}; let la = J.op.hombro === 'izq' ? -1 : 1; const mx = e.pos.x - Math.sin(y) * p.D * .5, mz = e.pos.z - Math.cos(y) * p.D * .5, lugar = (s) => { F.rayo(_a.set(mx, e.pos.y + 1.3, mz), _b.set(-Math.cos(y) * s * .93 - Math.sin(y) * .36, 0, Math.sin(y) * s * .93 - Math.cos(y) * .36), 2.3, .15, true, r); return r.hit ? r.t : 2.3; }; if (lugar(la) < 1.7 && lugar(-la) > lugar(la) + .3) la = -la;
  J.cam.plano((o) => { const q = j.rem, k = q ? smooth(0, .5, q.t) : 1, c = Math.cos(y), s = Math.sin(y), dl = lerp(1.40, 1.95, k), at = lerp(1.40, .52, k); o.p.set(mx - c * la * dl - s * at, e.pos.y + lerp(1.55, 1.32, k), mz + s * la * dl - c * at); o.m.set(mx + s * .30, e.pos.y + (p.tipo === 'golpe' ? lerp(1.15, .92, k) : 1.14), mz + c * .30); o.f = lerp(54, 47, k); o.t = .25; }, 5.5, 3.2);
}
// ---------- un paso ----------
export function rematando(j, dt, cam) {
  const q = j.rem, J = j.J, e = q.q, A = j.A, t0 = q.t; q.t += dt; j.tTiro += dt; j.vy = 0; j.suelo = true; j.lento = 0; j.pelea = 2;
  // se acomoda detrás. Después del golpe ya no lo sigue
  if (q.t < q.sale) { const x = e.pos.x - Math.sin(q.yaw) * q.D * j.per.esc, z = e.pos.z - Math.cos(q.yaw) * q.D * j.per.esc, k = 1 - Math.exp(-dt * 17), X = j.pos.x, Z = j.pos.z; J.mundo.fis.mover(j.pos, (x - X) * k, (z - Z) * k, .2, j.alto, .3); }
  j.vel.x = j.vel.z = 0; j.yaw += angDiff(q.yaw, j.yaw) * (1 - Math.exp(-dt * 20)); j.pos.y = lerp(j.pos.y, J.mundo.fis.piso(j.pos.x, j.pos.z, j.pos.y + .2, .3), 1 - Math.exp(-dt * 16));
  const f = cam.yaw; j.corre = j.apu = j.apT = j.trote = j.escucha = false; j.posar(dt, { mx: 0, my: 0 }, cam, { apu: false, apT: false, corre: false, agv: false, fx: Math.sin(f), fz: Math.cos(f) }); j.an.pisada = null;
  if (q.tipo === 'golpe' && t0 < .19 && q.t >= .19) { J.son.sonar('hueso', .9, .8, e.pos, .1); J.son.sonar('cuerpo', .9, .9, e.pos, .1); J.cam.golpe(.25); J.freno(.03); vibra(J, 20); }
  if (q.tipo === 'manos' && t0 < .14 && q.t >= .14) J.son.sonar('cuerpo', .7, 1.1, e.pos, .1);
  if (!q.dio && q.t >= q.tc) { q.dio = true; dar(j, q); }
  if (q.tipo === 'punta' && t0 < q.tc + .24 && q.t >= q.tc + .24) { J.son.sonar('carne', .9, .8, e.pos, .1); J.son.sonar('corte', .5, .8, e.pos, .1); e.salpica(punto(e, _c), _d.set(-Math.sin(q.yaw), .3, -Math.cos(q.yaw)), 8); J.cam.golpe(.2); vibra(J, 24); }
  if (!q.solto && q.t >= q.sale) { q.solto = true; if (q.tipo === 'punta') { J.son.sonar('arranca', .8, 1.1, e.pos, .15); J.son.sonar('golpeB', .6, 1, e.pos, .1); J.cam.golpe(.3); e.salpica(punto(e, _c), _d.set(-Math.sin(q.yaw), .5, -Math.cos(q.yaw)), 14); vibra(J, 30); } }
  if (q.t >= q.T) { j.rem = null; j.an.cambio(.24); j.an.pie.ok = false; J.cam.ty = j.yaw; J.cam.tp = -.08; J.cam.tMan = 0; j.tCombo = 9; }
}
const punto = (e, o) => o.set(0, .02, -.07).applyMatrix4(e.per.H[B.spine2].matrixWorld);
function dar(j, q) {
  const J = j.J, e = q.q, A = j.A, t = tactoGolpe(A), dir = V(Math.sin(q.yaw), .1, Math.cos(q.yaw)), p = q.tipo === 'punta' ? punto(e, V()) : V(0, .08, 0).applyMatrix4(e.per.H[B.head].matrixWorld);
  J.son.golpeCuerpo(p, A, t, 1.5, true, e); J.son.sonar('hueso', 1, q.tipo === 'manos' ? .7 : .85, p, .2); J.son.sonar('golpeB', .9, .7, p, .15); J.freno(q.tipo === 'punta' ? .13 : .11); J.cam.empuje(dir, t.cam * 1.3, .02, -3.2); J.cam.golpe(.55); vibra(J, 60); J.ui.marca(true); J.hit.log(e.nombre, q.sig ? 'por la espalda, sin que te vea' : 'por la espalda', q.d); J.hit.ultQ = e; J.hit.tUlt = J.hit.t; J.ruido(p, 9, j.arma); e.apunala(q, p, dir);
}
// ---------- pose del jugador ----------
const l3 = (P, k, x, y, z, w) => { const v = P.v; v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); };
// lleva una mano a un punto del cuerpo del otro (en el mundo): hueso, corrimiento
const mano = (j, P, l, e, hueso, x, y, z, b, f, w) => { const R = j.per.root; _c.set(x, y, z).applyMatrix4(e.per.H[hueso].matrixWorld); R.worldToLocal(_c); l3(P, l === 'L' ? K.mL : K.mR, _c.x, clamp(_c.y, .2, 1.75), Math.min(_c.z, .72), w); giroMano(_q, _a.set(...b), _b.set(...f)); P[l].slerp(_q, w); };
export function poseRemate(j, P) {
  const q = j.rem, t = q.t, v = P.v, an = j.an, A = j.A, e = q.q, fin = 1 - smooth(q.T - .26, q.T, t); an.ladea = 0;
  if (q.tipo === 'punta') {
    const G = q.G, h = q.tc + QUEDA, tg = t < q.tc ? t * G.t1 / q.tc : t < h ? G.t1 : G.t1 + .05 + (t - h) * (G.dur - G.t1) / (q.T - h); posarGolpe(G, tg, P, an);
    // la revuelve, y tira para atrás
    const re = smooth(q.tc + .20, q.tc + .30, t) * (1 - smooth(h, h + .1, t)), ti = Math.sin(t * 61) * .004 * (t > q.tc && t < h ? 1 : 0); if (re > 0) P.R.multiply(_q.setFromAxisAngle(_a.set(0, 0, 1), -.75 * re)); v[K.mR] += ti; v[K.mR + 1] += .03 * re + ti; v[K.co + 1] += .06 * re; if (A.L && !A.una) v[K.ag] = 1;
    else { v[K.ag] *= 0; const w = smooth(.03, .15, t) * (1 - smooth(h + .06, h + .24, t)); if (w > 0) { mano(j, P, 'L', e, B.chest, .10, .10, -.055, [.55, .8, .2], [-.3, .25, 1], w); P.set(K.eL, .8, -.3, -.2); v[K.dL] = lerp(v[K.dL], 1.0, w); } }
    // patada para sacarla (con las de asta no llega: la arranca)
    v[K.pL] = .13; v[K.pL + 2] = .20; v[K.pR] = -.12; v[K.pR + 2] = -.20; if (q.D < .95) { const k = smooth(h - .20, h - .02, t) * (1 - smooth(h + .16, h + .42, t)), z = smooth(h - .02, h + .07, t); l3(P, K.pR, -.05, .66 + .04 * z, .30 + .30 * z, k); v[K.gR] = lerp(v[K.gR], -.95, k); v[K.co + 1] -= .30 * k * z; v[K.ca + 2] -= .05 * k; v[K.ca] += .04 * k; }
  } else if (q.tipo === 'golpe') {
    const G = q.G, tg = t - PATEA, k = smooth(.0, .13, t) * (1 - smooth(.24, .42, t)), z = smooth(.10, .185, t); posarGolpe(G, Math.max(0, tg), P, an); if (A.L) v[K.ag] = 1; v[K.pL] = .13; v[K.pL + 2] = lerp(-.16, .16, smooth(.3, .5, t)); v[K.pR] = -.13; v[K.pR + 2] = lerp(.05, -.16, smooth(.3, .5, t));
    l3(P, K.pR, -.06, .52, .20 + .36 * z, k); v[K.gR] = lerp(v[K.gR], -.55, k); v[K.co + 1] -= .16 * k * z; v[K.ca + 2] -= .05 * k; v[K.ca] += .05 * k;
  } else {
    // una mano en la mandíbula, la otra en la coronilla; carga un poco para un lado y de golpe para el otro
    const w = smooth(.02, .15, t) * (1 - smooth(q.tc + .16, q.tc + .36, t)), ca = smooth(.18, .42, t) * (1 - smooth(q.tc - .06, q.tc + .02, t)), g = smooth(q.tc - .06, q.tc + .03, t); v[K.ag] *= 0; mano(j, P, 'R', e, B.head, -.085, .045, .055, [.2, .5, .8], [.55, -.2, .8], w); mano(j, P, 'L', e, B.head, .075, .145, .010, [-.3, .7, .6], [-.5, .1, .85], w); P.set(K.eR, -.9, -.2 + .5 * ca, -.1); P.set(K.eL, .9, .1, -.1); v[K.dR] = v[K.dL] = lerp(.4, 1.0, w);
    v[K.co] += (.34 * ca - .62 * g) * fin; v[K.gc] += (.16 * ca - .30 * g) * fin; v[K.co + 1] += (.10 + .12 * g) * w; v[K.ca + 1] -= .06 * w; v[K.pL] = .13; v[K.pL + 2] = .16; v[K.pR] = -.12; v[K.pR + 2] = -.16;
  }
  v[K.cz] = lerp(v[K.cz], 0, .8); v[K.cz + 1] = lerp(v[K.cz + 1], .16, fin);
}
void sat;
