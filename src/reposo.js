// Parado sin hacer nada: el peso se apoya en una pierna y cada tanto pasa a la otra, la cabeza mira alrededor y, si pasa un rato, aparece
// un gesto suelto (acomodarse la correa del arma, mirarse las manos, rascarse...). La base es la del remaster; los gestos son nuevos.
// Todo se suma sobre la pose que ya armó el animador y se va apenas el jugador se mueve
import * as T from 'three';
import { K, Pose, giroMano } from './animacion.js';
import { B } from './esqueleto.js';
import { lerp, smooth, Spring } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sin = Math.sin, _a = V(), _b = V(), _p = V(), _q = new T.Quaternion(), _P = new Pose();
// sube de a a b, se queda, y baja de c a d
const pul = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));
// cuánto pide cada gesto a cada mano (lo demás del tiempo los brazos cuelgan igual que al caminar)
let USO = null;
// lleva una mano a un punto del cuerpo. b: hacia dónde queda el pulgar; e: hacia dónde apuntan los dedos; codo: hacia dónde va el codo
function mano(P, l, w, x, y, z, b, e, codo, dedos) {
  if (w <= 0) return; if (USO) USO[l] = Math.max(USO[l], w); const v = P.v, k = l === 'R' ? K.mR : K.mL, c = l === 'R' ? K.eR : K.eL, d = l === 'R' ? K.dR : K.dL; v[k] = lerp(v[k], x, w); v[k + 1] = lerp(v[k + 1], y, w); v[k + 2] = lerp(v[k + 2], z, w); for (let i = 0; i < 3; i++) v[c + i] = lerp(v[c + i], codo[i], w); giroMano(_q, _a.set(...b), _b.set(...e)); P[l].slerp(_q, w); if (dedos != null) v[d] = lerp(v[d], dedos, w);
}
// cada gesto: dur (s), manos que necesita libres ('R', 'L', 'RL' o ''), si (condición) y hace(P, t de 0 a 1, lado, segundos, contexto)
export const GESTOS = {
  // se engancha la correa con la mano, la sube de un tirón y mueve el hombro para que el arma se acomode
  correa: { dur: 2.9, si: (x) => x.correa && (x.libre.R || x.libre.L), hace(P, t, s, sg, x) {
    // con la mano de ese lado ocupada, cruza la otra por delante del pecho
    const c = x.correa, k = c.l === 'R' ? -1 : 1, l = x.libre[c.l] ? c.l : k > 0 ? 'R' : 'L', q = l === 'R' ? -1 : 1, cr = q !== k, w = pul(t, .02, .26, .80, 1), tira = pul(t, .34, .44, .50, .62) + .7 * pul(t, .60, .68, .72, .82), p = c.p; mano(P, l, w, p.x - q * (cr ? .004 : .020), p.y - .020 + tira * .050, p.z + (cr ? .050 : .036) + tira * .026, [q * .10, .96, .12], [-q * .84, .36, -.40], [q * .70, -.90, .05], lerp(.35, 1.2, smooth(.22, .32, t)));
    P.v[K.co + 2] += k * (-.05 * w + .11 * tira); P.v[K.co] += k * .07 * w; P.v[K.co + 1] -= .05 * tira; P.v[K.cz] += k * .28 * w; P.v[K.cz + 1] += .30 * w * (1 - tira * .6); P.v[K.ca + 1] += .006 * tira; x.sacude = Math.max(x.sacude, tira); } },
  // se mira las palmas, las da vuelta y abre y cierra los dedos
  manos: { dur: 4.4, manos: 'RL', hace(P, t, s, sg) {
    const w = pul(t, .02, .20, .84, 1), g = smooth(.44, .56, t), ab = .5 + .5 * sin(sg * 5.2), dd = lerp(.18, .95, pul(t, .60, .66, .76, .82) * ab); for (const l of ['R', 'L']) { const k = l === 'R' ? -1 : 1, d = l === 'R' ? 0 : .018; mano(P, l, w, k * (.095 + .012 * g), 1.075 + d, .265 - d * .6, [k * lerp(.95, -.93, g), lerp(.25, .30, g), lerp(-.05, .10, g)], [-k * .22, .30, .95], [k * .75, -.65, -.45], dd); }
    P.v[K.cz + 1] += .56 * w; P.v[K.cz] += .10 * w * sin(sg * 1.4); P.v[K.co + 1] += .05 * w; } },
  // se rasca la nuca
  nuca: { dur: 2.8, uno: 1, hace(P, t, s, sg) {
    const w = pul(t, .03, .30, .74, 1), r = pul(t, .28, .36, .66, .74), o = sin(sg * 23) * r; mano(P, s > 0 ? 'L' : 'R', w, s * (.045 + o * .012), 1.425 + o * .016, -.105 - pul(t, .05, .16, .20, .34) * -.05, [s * .12, -.95, -.30], [-s * .92, .20, .10], [s * .95, .50, .12], lerp(.35, .75, r * (.5 + .5 * o)));
    P.v[K.cz + 1] += .26 * w; P.v[K.cz] -= s * .16 * w; P.v[K.co + 2] += s * -.05 * w; P.v[K.co] += s * .04 * w; } },
  // se rasca el brazo contrario
  brazo: { dur: 2.6, manos: 'RL', hace(P, t, s, sg) {
    const w = pul(t, .03, .24, .78, 1), r = pul(t, .22, .30, .70, .78), o = sin(sg * 21) * r, l = s > 0 ? 'L' : 'R', m = s > 0 ? 'R' : 'L'; mano(P, m, w, -s * .165, .985, .120, [-s * .55, .75, .20], [s * .15, .05, .98], [-s * .8, -.6, -.5], .5); mano(P, l, w, -s * .135, 1.035 + o * .028, .165, [s * .25, .95, .10], [-s * .92, -.05, -.30], [s * .75, -.70, .10], lerp(.55, .95, r * (.5 + .5 * o)));
    P.v[K.cz] -= s * .34 * w; P.v[K.cz + 1] += .34 * w; P.v[K.co] -= s * .06 * w; } },
  // se seca la frente con el dorso
  frente: { dur: 2.3, uno: 1, hace(P, t, s) {
    const w = pul(t, .04, .32, .70, 1), pa = smooth(.34, .66, t); mano(P, s > 0 ? 'L' : 'R', w, s * lerp(-.045, .085, pa), 1.525, .130 - .012 * pa, [0, -.55, .80], [-s * .96, .12, .10], [s * .95, .10, .35], .30); P.v[K.cz + 1] += .07 * w; P.v[K.cz] += s * lerp(-.12, .16, pa) * w; P.v[K.co + 1] -= .04 * w; } },
  // del remaster: mirar por encima del hombro, aflojar el cuello y sacudir los brazos
  mirar: { dur: 2.6, hace(P, t, s) { const k = pul(t, 0, .30, .62, 1); P.v[K.cz] += s * 1.15 * k; P.v[K.co] += s * .36 * k; P.v[K.gc] += s * .07 * k; P.v[K.cz + 1] -= .05 * k; } },
  cuello: { dur: 2.4, hace(P, t, s, sg, x) { const k = sin(Math.PI * t); x.ladea += .30 * k * sin(t * 8) * s; P.v[K.cz + 1] -= .14 * k; P.v[K.co + 1] -= .05 * k; P.v[K.co + 2] += .05 * k * sin(t * 8 + 1) * s; } },
  sacudir: { dur: 1.8, manos: 'RL', hace(P, t, s, sg) { const k = sin(Math.PI * t); if (USO) USO.R = USO.L = k; for (const l of ['R', 'L']) { const q = l === 'R' ? -1 : 1, o = sin(sg * 26 + (q > 0 ? 0 : 1.2)); P.v[(l === 'R' ? K.mR : K.mL)] += q * k * (.030 + .022 * o); P.v[(l === 'R' ? K.mR : K.mL) + 2] += k * .012 * o; giroMano(_q, _a.set(-q * .3, .15, 1), _b.set(q * (.25 + .35 * o), -1, .15)); P[l].slerp(_q, k); } P.v[K.co + 1] -= .04 * k; P.v[K.cz + 1] -= .10 * k; } },
  // con un arma corta o de golpe en la mano: la levanta y la revisa de un lado y del otro
  revisar: { dur: 3.6, si: (x) => x.una, hace(P, t, s, sg) { const w = pul(t, .02, .22, .80, 1), g = smooth(.36, .52, t) * (1 - smooth(.62, .74, t)); mano(P, 'R', w, -.105, 1.085, .270, [.55 - .5 * g, .55, lerp(.62, .75, g)], [lerp(.45, -.55, g), -.62, lerp(.62, .55, g)], [-.75, -.70, -.35], null); P.v[K.cz] -= .12 * w; P.v[K.cz + 1] += .40 * w; P.v[K.co + 1] += .03 * w; } }
};
export class Reposo {
  constructor() { this.w = 0; this.t = 0; this.lado = new Spring(1); this.hacia = 1; this.cambia = 5; this.g = null; this.fin = 0; this.prox = 5 + Math.random() * 4; this.ult = []; this.tl = 0; this.x = { sacude: 0, ladea: 0, uso: { R: 0, L: 0 } }; this.jt = 0; }
  // dónde agarrar la correa de lo que lleva colgado (en el espacio del cuerpo, con la pose del cuadro anterior)
  correa(j) {
    const m = j.esp.cor.find((c) => c.userData.tipo === 'hombro'); if (!m || !m.userData.pts) return null; if (m !== this.cm) { this.cm = m; let b = null, bd = 9; for (const p of m.userData.pts) { const d = Math.abs(p.y - (j.esp.pos[B.armR].y - .125)) + (p.z < 0 ? 5 : 0); if (d < bd) { bd = d; b = p; } } this.cp = b.clone().sub(j.esp.pos[B.chest]); }
    return { l: this.cp.x < 0 ? 'R' : 'L', p: j.enCuerpo(B.chest, _p.copy(this.cp)) };
  }
  // quieto: no hay nada más importante que hacer
  poner(j, P, dt, quieto) { USO = null; this.x.uso.R = this.x.uso.L = 0; this.armar(j, P, dt, quieto); USO = null; j.an.ladea = this.x.ladea * this.w; j.esp.sacude = this.x.sacude * this.w; }
  armar(j, P, dt, quieto) {
    const A = j.A; this.w += ((quieto ? 1 : 0) - this.w) * (1 - Math.exp(-dt * (quieto ? 5 : 12))); if (this.w < .004) { this.w = 0; this.t = 0; this.g = null; this.lado.set(this.hacia); this.x.sacude = this.x.ladea = 0; return; }
    const w = this.w, v = P.v, x = this.x, dos = !!A.L && !A.una && !A.relaja; this.jt += dt; if (quieto) { this.t += dt; this.tl += dt; } else { this.t = 0; this.prox = 5 + Math.random() * 4; }
    if (this.tl > this.cambia) { this.tl = 0; this.cambia = 6 + Math.random() * 7; this.hacia = -this.hacia; } const s = this.lado.to(this.hacia, .55, dt), t = this.jt, br = sin(t * 1.7);
    // peso en una pierna: la cadera va hacia ese lado y se levanta, los hombros compensan
    v[K.ca] += s * .034 * w; v[K.ca + 1] += (.010 - Math.abs(s) * .004) * w; v[K.ca + 2] += .010 * w; v[K.gc] += s * .07 * w; v[K.gc + 1] -= .035 * w; v[K.gc + 2] += s * .062 * w; v[K.co] -= s * .10 * w; v[K.co + 1] += (.045 + br * .006) * w; v[K.co + 2] -= s * .085 * w;
    x.libre = { R: A.clase === 'manos', L: !dos && !(A.L && v[K.ag] > .3) }; x.una = !!A.una && A.clase !== 'manos' && A.clase !== 'tira'; x.sacude = 0; x.ladea = 0;
    // brazos sueltos: codos un poco doblados, manos contra el muslo, el del lado del peso más bajo y atrás
    const cae = (l) => { const k = l === 'R' ? -1 : 1, q = k * s; mano(P, l, w, k * (.196 - .010 * q) + s * .020, .778 - .012 * q + .003 * br, .058 + .022 * q + .006 * sin(t * .8 + k), [-k * .42, .10, 1], [k * .06, -1, .22 - .05 * q], [k * .62, .05, -1], .48); };
    if (x.libre.L) cae('L'); if (x.libre.R) cae('R'); else if (x.una && v[K.dR] !== undefined) { v[K.mR + 1] -= .010 * w; v[K.mR + 2] -= .012 * w; }
    USO = x.uso;
    // mira alrededor (del remaster) mientras no haya gesto
    const gw = this.g ? pul(this.g.t, 0, .12, .88, 1) : 0, mw = w * (1 - gw) * smooth(1.2, 3, this.t), ly = (sin(t * .31) * .6 + sin(t * .13 + 2) * .4) * .62; v[K.cz] += ly * mw; v[K.cz + 1] += .035 * sin(t * .23) * mw; v[K.co] += ly * .12 * mw;
    // gestos
    if (!this.g && quieto && this.t > this.prox) this.elegir(j); if (this.g) { const g = this.g, G = GESTOS[g.n]; g.t += dt / G.dur; if (!quieto) g.k = Math.max(0, (g.k ?? 1) - dt * 7); if (g.t >= 1 || g.k === 0) { this.g = null; this.t = Math.min(this.t, 1.5); this.prox = 6 + Math.random() * 8; } else { if (G.si && g.n === 'correa') x.correa = this.correa(j); if (g.n !== 'correa' || x.correa) { if ((g.k ?? 1) < 1) { _P.copy(P); G.hace(_P, g.t, g.s, g.t * G.dur, x); P.mix(_P, g.k); P.R.slerp(_P.R, g.k); P.L.slerp(_P.L, g.k); x.uso.R *= g.k; x.uso.L *= g.k; } else G.hace(P, g.t, g.s, g.t * G.dur, x); } } }
    
  }
  elegir(j, n) {
    const x = this.x; x.correa = this.correa(j); const L = Object.keys(GESTOS).filter((k) => { const G = GESTOS[k]; if (G.si && !G.si(x)) return false; if (G.manos && [...G.manos].some((l) => !x.libre[l])) return false; if (G.uno && !x.libre.R && !x.libre.L) return false; return true; });
    // la correa sale más seguido (es la gracia) y no se repiten los dos últimos
    let C = L.filter((k) => !this.ult.includes(k)); if (!C.length) C = L; if (C.includes('correa') && Math.random() < .35) C = ['correa']; const k = n || C[Math.floor(Math.random() * C.length)]; if (!k) { this.prox += 4; return; } let s = Math.random() < .5 ? 1 : -1; if (GESTOS[k].uno) { if (!x.libre.R) s = 1; else if (!x.libre.L) s = -1; } this.ult = [k, ...this.ult].slice(0, 2); this.g = { n: k, t: 0, s };
  }
}
