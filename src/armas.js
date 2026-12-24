// Armas: datos, agarre, guardia y golpes de cada una. Un golpe se describe por el recorrido del arma (inicio, medio y final de la
// mano y de la hoja); el filo sale solo de la dirección del movimiento, así un tajo siempre corta con el filo.
// Para sumar un arma: un modelo en modelos.js y una línea acá abajo
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { lerp, sat, smooth, clamp } from './util.js';
import { PUNOS, posarPuno, guardiaPunos } from './punos.js';
export { modelo, fundido, setEnv, FLECHA, VIROTE } from './modelos.js';
const V = (x, y, z) => new T.Vector3(x, y, z), n = (x, y, z) => V(x, y, z).normalize(), base = (a, b, c) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a, b, c));
// ---------- recorridos ----------
const slv = (o, a, b, t) => { const w = Math.acos(clamp(a.dot(b), -1, 1)), s = Math.sin(w); if (s < 1e-4) return o.copy(a); const x = Math.sin((1 - t) * w) / s, y = Math.sin(t * w) / s; return o.set(a.x * x + b.x * y, a.y * x + b.y * y, a.z * x + b.z * y); };
const _d = V(0, 0, 0), _e = V(0, 0, 0), _f = V(0, 0, 0), _h = V(0, 0, 0), _q = new T.Quaternion();
const dir = (o, G, t) => (t < .5 ? slv(o, G.s, G.m, t * 2) : slv(o, G.m, G.e, t * 2 - 1));
const S = (x) => { x = sat(x); return .55 * x * x * (3 - 2 * x) + .45 * Math.pow(x, 1.7); };
const G3 = (a) => a.map((v) => V(...v));
const tajo = (o) => { [o.hs, o.hm, o.he] = G3([o.hs, o.hm, o.he]); [o.s, o.m, o.e] = [o.s, o.m, o.e].map((v) => n(...v)); o.tipo = 'tajo'; return o; };
const punta = (o) => { [o.hs, o.he] = G3([o.hs, o.he]); o.b = n(...o.b); o.filo = n(...(o.filo || [0, -1, .1])); o.tipo = 'punta'; return o; };
// escribe en la pose el momento t (segundos) del golpe; devuelve el avance del filo 0..1 (o -1 fuera del golpe)
export function posarGolpe(G, t, P, an, corte, tc = t) {
  if (G.tipo === 'puno') return posarPuno(G, t, P, an, corte, tc);
  const x = (t - G.t0) / (G.t1 - G.t0); let u = x <= 0 ? -.045 * smooth(0, G.t0, t) : x < 1 ? S(x) : 1 + (G.sigue ?? .10) * (1 - Math.exp(-(t - G.t1) / .07)); if (corte != null) u = Math.min(u, corte) - .10 * sat((t - tc) / .10);
  if (x > 1 && G.vuelve) u = 1 - .72 * smooth(G.t1 + .045, G.dur, t);
  const c = G.c0, d = G.c1, w = sat(u + .12 * Math.sin(Math.PI * sat(x))), q = (i) => lerp(c[i], d[i], smooth(0, 1, w)); P.v[K.gc] = q(0); P.v[K.co] = q(1); P.v[K.co + 1] = q(2) + P.v[K.co + 1] * .5; P.v[K.co + 2] = q(3); P.v[K.ca + 1] += q(4); P.v[K.ca + 2] += q(5); P.v[K.cz] = 0; P.v[K.cz + 1] = .05;
  if (G.zL) an.desliza = lerp(G.zL[0], G.zL[1], sat(u));
  if (G.tipo === 'tajo') { const h = sat(u) + (u > 1 ? u - 1 : u < 0 ? u : 0) + .10 * Math.sin(Math.PI * sat(x)), a = (1 - h) * (1 - 2 * h), b = 4 * h * (1 - h), e = h * (2 * h - 1); _h.copy(G.hs).multiplyScalar(a).addScaledVector(G.hm, b).addScaledVector(G.he, e); P.mano('R', _h.x, _h.y, _h.z); dir(_d, G, u); dir(_e, G, u + .03); dir(_f, G, u - .03); giroMano(P.R, _d, _e.sub(_f)); }
  else if (G.tipo === 'punta') { _h.copy(G.hs).lerp(G.he, u); P.mano('R', _h.x, _h.y, _h.z); giroMano(P.R, G.b, G.filo); }
  if (G.eR) P.set(K.eR, ...G.eR); if (G.eL) P.set(K.eL, ...G.eL);
  return x >= 0 && x <= 1.04 ? sat(x) : -1;
}
// ---------- familias de golpes (f = cuánto pega cada uno respecto del daño del arma) ----------
const FAM = {
  punos: PUNOS,
  // a una mano, de hachar: cortos, con el peso cayendo (machete, hachas chicas)
  hachar: () => [tajo({ dur: .60, t0: .16, t1: .28, t2: .37, hs: [-.29, 1.44, -.02], hm: [-.07, 1.24, .40], he: [.20, .93, .24], s: [-.42, .80, -.42], m: [-.06, .22, 1], e: [.80, -.55, .25], c0: [-.22, -.55, -.02, .06, .01, -.04], c1: [.24, .52, .26, -.05, -.07, .10], paso: .34, f: 1 }),
    tajo({ dur: .58, t0: .15, t1: .26, t2: .35, hs: [.20, 1.18, .14], hm: [.0, 1.20, .42], he: [-.34, 1.12, .18], s: [.90, .22, -.22], m: [.05, .02, 1], e: [-.94, -.10, .10], c0: [.22, .62, .16, 0, -.05, 0], c1: [-.26, -.50, .10, 0, -.05, .08], paso: .30, f: .92, eR: [-.7, -.3, -.6] }),
    tajo({ dur: .80, t0: .25, t1: .38, t2: .52, hs: [-.11, 1.60, -.02], hm: [-.06, 1.42, .38], he: [-.01, .84, .34], s: [-.10, .42, -.90], m: [.0, .62, .78], e: [.03, -.80, .58], c0: [-.12, -.25, -.20, .02, .03, -.07], c1: [.12, .22, .50, 0, -.15, .12], paso: .52, f: 1.6, pesa: 1 })],
  // a una mano, contundentes: revés que sube y remate con todo el brazo
  maza: () => [tajo({ dur: .60, t0: .16, t1: .275, t2: .36, hs: [-.24, 1.50, -.04], hm: [-.10, 1.34, .38], he: [.13, 1.00, .30], s: [-.25, .72, -.65], m: [-.08, .42, .92], e: [.55, -.62, .55], c0: [-.20, -.50, -.05, .05, .01, -.05], c1: [.22, .46, .24, -.04, -.06, .09], paso: .32, f: 1 }),
    tajo({ dur: .60, t0: .15, t1: .265, t2: .36, hs: [.16, .98, .16], hm: [.02, 1.16, .42], he: [-.28, 1.40, .14], s: [.72, -.55, -.10], m: [.06, .05, 1], e: [-.66, .72, .05], c0: [.22, .56, .22, -.03, -.08, 0], c1: [-.22, -.46, .0, .03, -.01, .07], paso: .30, f: .95, eR: [-.8, -.2, -.5] }),
    tajo({ dur: .82, t0: .27, t1: .395, t2: .54, hs: [-.30, 1.40, -.06], hm: [-.06, 1.30, .42], he: [.24, 1.16, .16], s: [-.72, .42, -.60], m: [-.04, .14, 1], e: [.90, -.12, -.25], c0: [-.32, -.72, -.02, .04, -.02, -.06], c1: [.36, .74, .18, -.03, -.09, .13], paso: .56, f: 1.65, pesa: 1 })],
  // a dos manos: bate, tabla, pala. El arma cruza de lado a lado con la cadera
  bate: () => [tajo({ dur: .78, t0: .22, t1: .355, t2: .46, sigue: .14, hs: [-.24, 1.28, -.02], hm: [-.04, 1.16, .40], he: [.20, 1.14, .18], s: [-.55, .60, -.60], m: [-.10, .04, 1], e: [.93, .14, -.30], c0: [-.28, -.70, -.02, .05, -.02, -.05], c1: [.34, .66, .16, -.02, -.08, .11], paso: .46, f: 1 }),
    tajo({ dur: .76, t0: .21, t1: .345, t2: .45, sigue: .14, hs: [.17, 1.08, .14], hm: [.02, 1.13, .40], he: [-.22, 1.30, .14], s: [.84, -.12, -.46], m: [.08, .04, 1], e: [-.86, .46, -.12], c0: [.28, .60, .14, 0, -.07, -.02], c1: [-.26, -.56, .06, .03, -.04, .09], paso: .42, f: .95, eR: [-.8, -.2, -.5] }),
    tajo({ dur: .98, t0: .32, t1: .465, t2: .62, hs: [-.08, 1.58, .02], hm: [-.04, 1.42, .38], he: [.0, .90, .36], s: [-.06, .34, -.94], m: [.0, .66, .75], e: [.02, -.66, .74], c0: [-.12, -.22, -.24, .02, .03, -.08], c1: [.12, .20, .54, 0, -.17, .13], paso: .60, f: 1.65, pesa: 1 })],
  // a dos manos y pesadas: mazo, pico, hacha de bombero. La cadera baja con el golpe
  pesada: () => [tajo({ dur: 1.0, t0: .33, t1: .485, t2: .62, sigue: .06, hs: [-.22, 1.46, -.02], hm: [-.06, 1.30, .38], he: [.12, .92, .32], s: [-.34, .56, -.75], m: [-.08, .50, .86], e: [.42, -.66, .62], c0: [-.26, -.60, -.14, .06, .02, -.08], c1: [.26, .50, .42, -.05, -.15, .14], paso: .55, f: 1 }),
    tajo({ dur: .98, t0: .30, t1: .455, t2: .60, sigue: .10, hs: [.17, 1.0, .14], hm: [.02, 1.08, .40], he: [-.22, 1.24, .12], s: [.86, -.22, -.40], m: [.08, -.06, 1], e: [-.90, .34, -.10], c0: [.32, .66, .22, -.02, -.10, -.02], c1: [-.32, -.64, .10, .03, -.07, .11], paso: .50, f: .9, eR: [-.8, -.2, -.5] }),
    tajo({ dur: 1.24, t0: .46, t1: .62, t2: .84, sigue: .02, hs: [-.07, 1.60, -.04], hm: [-.04, 1.44, .36], he: [.0, .78, .38], s: [-.05, .10, -.99], m: [.0, .76, .65], e: [.02, -.66, .74], c0: [-.10, -.16, -.34, .02, .03, -.10], c1: [.10, .16, .70, 0, -.24, .15], paso: .70, f: 1.8, pesa: 1 })],
  katana: () => [tajo({ dur: .74, t0: .20, t1: .345, t2: .43, sigue: .13, hs: [-.15, 1.46, .02], hm: [-.02, 1.27, .40], he: [.17, .90, .26], s: [-.40, .62, -.68], m: [-.06, .30, .95], e: [.70, -.62, .34], c0: [-.20, -.50, -.05, .05, .01, -.05], c1: [.22, .48, .24, -.04, -.09, .11], paso: .46, f: 1 }),
    tajo({ dur: .72, t0: .18, t1: .325, t2: .42, sigue: .13, hs: [.15, .88, .20], hm: [.02, 1.10, .42], he: [-.20, 1.42, .16], s: [.74, -.62, .16], m: [.08, .0, 1], e: [-.62, .76, .18], c0: [.24, .55, .24, -.04, -.11, .02], c1: [-.18, -.42, -.02, .04, .0, .08], paso: .40, f: .95, eR: [-.8, -.2, -.5] }),
    tajo({ dur: .92, t0: .27, t1: .44, t2: .58, sigue: .16, hs: [-.22, 1.20, .02], hm: [.0, 1.17, .42], he: [.20, 1.10, .16], s: [-.88, .20, -.45], m: [.0, .02, 1], e: [.90, -.10, -.36], c0: [-.34, -.72, .06, 0, -.07, -.05], c1: [.36, .72, .18, 0, -.13, .13], paso: .72, f: 1.38, pesa: 1 })],
  // estocadas: la punta va derecho al blanco y vuelve por el mismo camino; la mano de adelante guía y el asta corre
  lanza: () => [punta({ dur: .56, t0: .15, t1: .235, t2: .33, vuelve: 1, hs: [-.22, 1.08, -.16], he: [-.05, 1.19, .33], b: [.03, .06, 1], zL: [.44, .10], c0: [-.34, -.62, .04, 0, -.03, -.06], c1: [.10, .16, .20, 0, -.09, .14], paso: .42, f: 1, eR: [-.7, .15, -.8], eL: [.6, -.8, 0] }),
    punta({ dur: .54, t0: .14, t1: .22, t2: .31, vuelve: 1, hs: [-.20, 1.24, -.13], he: [-.04, 1.36, .32], b: [.02, .10, 1], zL: [.42, .08], c0: [-.30, -.58, -.03, 0, 0, -.05], c1: [.10, .20, .16, 0, -.05, .12], paso: .34, f: .95, eR: [-.8, .3, -.6], eL: [.6, -.8, 0] }),
    punta({ dur: .84, t0: .26, t1: .37, t2: .52, vuelve: 1, hs: [-.24, 1.02, -.21], he: [-.03, 1.08, .36], b: [.02, .04, 1], zL: [.46, .06], c0: [-.42, -.72, .10, 0, -.09, -.10], c1: [.18, .30, .34, 0, -.21, .20], paso: .95, f: 1.55, pesa: 1, eR: [-.7, .15, -.8], eL: [.6, -.8, 0] })],
  // hoja corta: dos tajos rápidos pegados al cuerpo y una puñalada a fondo
  cuchillo: () => [tajo({ dur: .44, t0: .11, t1: .19, t2: .25, hs: [-.25, 1.33, .10], hm: [-.06, 1.23, .43], he: [.18, 1.07, .26], s: [-.30, .80, .25], m: [-.18, .30, .93], e: [.75, -.35, .40], c0: [-.16, -.46, .04, .04, -.02, -.02], c1: [.18, .44, .18, -.04, -.05, .07], paso: .28, f: 1 }),
    tajo({ dur: .42, t0: .10, t1: .18, t2: .24, hs: [.16, 1.22, .18], hm: [.0, 1.24, .45], he: [-.28, 1.22, .22], s: [.80, .22, .25], m: [.12, .12, 1], e: [-.86, .10, .36], c0: [.18, .50, .12, 0, -.04, 0], c1: [-.20, -.44, .08, 0, -.04, .06], paso: .26, f: .95, eR: [-.8, -.2, -.5] }),
    punta({ dur: .60, t0: .17, t1: .245, t2: .36, vuelve: 1, hs: [-.22, 1.10, -.06], he: [.0, 1.27, .50], b: [.04, .08, 1], c0: [-.34, -.62, .06, 0, -.04, -.05], c1: [.28, .54, .22, 0, -.08, .13], paso: .62, f: 1.7, pesa: 1, eR: [-.6, -.3, -.8] })],
  punzon: () => [punta({ dur: .40, t0: .09, t1: .16, t2: .23, vuelve: 1, hs: [-.20, 1.16, -.02], he: [-.02, 1.28, .49], b: [.03, .05, 1], c0: [-.24, -.50, .05, 0, -.03, -.03], c1: [.22, .46, .16, 0, -.05, .09], paso: .34, f: 1, eR: [-.6, -.4, -.7] }),
    punta({ dur: .40, t0: .09, t1: .16, t2: .23, vuelve: 1, hs: [-.22, 1.04, .02], he: [.02, 1.12, .48], b: [.10, .16, 1], c0: [-.22, -.46, .12, .04, -.05, -.02], c1: [.24, .48, .20, 0, -.07, .09], paso: .28, f: .95, eR: [-.7, -.4, -.6] }),
    tajo({ dur: .66, t0: .21, t1: .30, t2: .42, hs: [-.16, 1.56, .04], hm: [-.08, 1.46, .36], he: [-.02, 1.10, .42], s: [.05, .30, .60], m: [.05, -.10, 1], e: [.03, -.80, .60], c0: [-.18, -.32, -.18, .02, .02, -.05], c1: [.16, .34, .34, 0, -.08, .11], paso: .48, f: 1.8, pesa: 1 })],
  // guadaña: barridas anchas y bajas; el filo engancha y arrastra
  guadana: () => [tajo({ dur: 1.02, t0: .32, t1: .52, t2: .66, sigue: .08, zL: [-.40, -.40], hs: [-.26, 1.06, .02], hm: [-.04, .98, .34], he: [.20, 1.02, .16], s: [-.86, .12, -.45], m: [-.05, -.16, 1], e: [.92, .02, -.05], c0: [-.36, -.76, .06, .04, -.06, -.05], c1: [.40, .78, .22, -.03, -.12, .12], paso: .50, f: 1 }),
    tajo({ dur: 1.0, t0: .30, t1: .50, t2: .64, sigue: .08, zL: [-.40, -.40], hs: [.18, 1.08, .12], hm: [.0, 1.10, .36], he: [-.26, 1.16, .06], s: [.90, .06, -.20], m: [.05, .02, 1], e: [-.92, .16, -.20], c0: [.34, .70, .14, 0, -.08, -.02], c1: [-.34, -.70, .08, .03, -.06, .10], paso: .45, f: .95, eR: [-.8, -.1, -.5] }),
    tajo({ dur: 1.26, t0: .46, t1: .63, t2: .86, sigue: .02, zL: [-.40, -.40], hs: [-.10, 1.44, .02], hm: [-.04, 1.34, .34], he: [.0, .98, .30], s: [-.10, .60, -.78], m: [.0, .82, .56], e: [.02, -.10, 1], c0: [-.14, -.26, -.26, .02, .02, -.08], c1: [.14, .24, .56, 0, -.20, .13], paso: .62, f: 1.7, pesa: 1 })],
  // alabarda: estocada, barrida larga y hachazo de arriba con todo el asta
  alabarda: () => [punta({ dur: .66, t0: .18, t1: .275, t2: .39, vuelve: 1, hs: [-.22, 1.06, -.16], he: [-.05, 1.17, .32], b: [.03, .06, 1], zL: [.44, .10], c0: [-.34, -.62, .04, 0, -.03, -.06], c1: [.10, .16, .20, 0, -.09, .14], paso: .46, f: .95, eR: [-.7, .15, -.8], eL: [.6, -.8, 0] }),
    tajo({ dur: .98, t0: .30, t1: .48, t2: .62, sigue: .08, zL: [.34, .30], hs: [-.27, 1.06, -.06], hm: [-.15, 1.03, .10], he: [.02, 1.06, .16], s: [-.62, .16, .76], m: [.0, .06, 1], e: [.88, .02, .42], c0: [-.44, -.84, .04, .03, -.05, -.06], c1: [.34, .62, .18, -.03, -.10, .12], paso: .48, f: 1.05, eR: [-.8, -.1, -.6], eL: [.6, -.7, .1] }),
    tajo({ dur: 1.14, t0: .40, t1: .57, t2: .78, sigue: .02, zL: [.36, .24], hs: [-.17, 1.24, -.06], hm: [-.12, 1.20, .12], he: [-.05, .94, .26], s: [.02, .93, .10], m: [.02, .66, .75], e: [.03, -.26, .96], c0: [-.24, -.46, -.16, .02, .02, -.07], c1: [.12, .20, .46, 0, -.17, .15], paso: .66, f: 1.7, pesa: 1, eR: [-.8, 0, -.6], eL: [.6, -.7, .1] })]
};
// MANO: cuánto pega de más todo lo que obliga a acercarse. Las proporciones entre armas no cambian
export const MANO = 1.6;
const golpes = (f, dano, v = 1) => FAM[f]().map((G) => { for (const k of ['dur', 't0', 't1', 't2']) G[k] *= v; G.dano = Math.round(dano * G.f * MANO); return G; });
// ---------- guardias ----------
const par = (b, e) => [n(...b), n(...e)], G0 = par([-.10, -.42, .90], [.0, -.90, -.42]), G1 = par([-.18, .30, .93], [0, -.95, .30]), GP0 = par([-.04, .62, .78], [0, -.78, .62]);
const lado1 = (P, I, h, r, g, gr, ag) => { const w = I.sn * I.mv * I.dz; P.mano('R', lerp(h[0], r[0], I.run), lerp(h[1], r[1], I.run) - ag * .20 + Math.abs(w) * .01, lerp(h[2], r[2], I.run) + ag * .16 + w * lerp(.09, .13, I.run)); _d.copy(g[0]).lerp(gr[0], I.run).normalize(); _e.copy(g[1]).lerp(gr[1], I.run); giroMano(P.R, _d, _e); P.v[K.dR] = 1.45; };
const a3 = (P, k, w, x, y, z) => { P.v[k] = lerp(P.v[k], x, w); P.v[k + 1] = lerp(P.v[k + 1], y, w); P.v[k + 2] = lerp(P.v[k + 2], z, w); };
const GU = {
  manos: guardiaPunos,
  una(P, I, s) { const w = s.pelea * (1 - I.run); lado1(P, I, [-.215, .80, .05], [-.235, .93, .02], G0, G1, s.agacha); if (w > 0) { a3(P, K.mR, w, -.20, 1.06, .20); giroMano(_q, _d.set(.22, .80, .55), _e.set(.05, -.45, .9)); P.R.slerp(_q, w); a3(P, K.mL, w, .14, 1.10, .22); P.v[K.co] -= .22 * w; P.v[K.gc] -= .14 * w; P.v[K.co + 1] += .10 * w; } },
  katana(P, I, s) { const r = I.run, w = I.sn * I.mv; P.mano('R', lerp(-.06, -.235, r), lerp(1.0, .85, r) - s.agacha * .25, lerp(.27, -.02, r) + s.agacha * .16 + w * lerp(.012, .06, r)); _d.set(lerp(.05, -.34, r), lerp(.46, -.16, r), lerp(.88, -.92, r)); if (r > .02 && r < .98) { _d.x -= .9 * Math.sin(r * Math.PI); } _e.set(0, lerp(-.88, -.97, r), lerp(.46, .20, r)); giroMano(P.R, _d.normalize(), _e); P.v[K.ag] = (1 - smooth(.05, .5, r)) * smooth(.1, .75, s.pelea); P.v[K.dR] = 1.5; P.v[K.dL] = lerp(1.5, .6, r); P.v[K.co] -= .10 * (1 - r) * s.pelea; P.set(K.eR, -.65, -.45, -.5); if (r < .5) P.set(K.eL, .75, -.45, -.35); },
  // las de dos manos pesadas descansan en el hombro; en pelea se toman con las dos y corriendo cuelgan atrás
  hombro(P, I, s, an) { const r = I.run, w = s.pelea * (1 - r), ag = s.agacha * (1 - w), v = I.sn * I.mv, h = this.fam === 'guadana'; P.mano('R', -.175, 1.150 - ag * .29, .165 + ag * .17 + v * .008); _d.set(h ? -.12 : -.06, .80, -.60 + ag * .35); _e.set(h ? .85 : -.05, h ? .35 : .60, h ? .30 : .80); giroMano(P.R, _d, _e); P.set(K.eR, -.75, -.60, -.25);
    if (w > 0) { a3(P, K.mR, w, -.09, 1.08 - s.agacha * .10, .27); giroMano(_q, _d.set(-.34, .84, h ? -.05 : .16), _e.set(h ? -.75 : .25, h ? .05 : -.10, .95)); P.R.slerp(_q, w); P.v[K.co] -= .16 * w; P.v[K.gc] -= .10 * w; P.v[K.co + 1] += .06 * w; P.set(K.eL, .7, -.5, -.3); }
    if (r > 0) { a3(P, K.mR, r, -.235, .87 - s.agacha * .16, -.02 + v * .06); giroMano(_q, _d.set(-.30, h ? .25 : -.10, -.93), _e.set(h ? -.8 : 0, -.97, .20)); P.R.slerp(_q, smooth(0, 1, r)); P.set(K.eR, -.65, -.45, -.5); } P.v[K.ag] = smooth(.35, .9, w); P.v[K.dR] = 1.5; P.v[K.dL] = lerp(P.v[K.dL], 1.5, w); an.desliza += (0 - an.desliza) * (1 - Math.exp(-13 * s.dt)); },
  asta(P, I, s, an) { const r = I.run, w = I.sn * I.mv; P.mano('R', lerp(-.205, -.225, r), lerp(.97, .84, r) - s.agacha * .22, lerp(-.02, .02, r) + s.agacha * .16 + w * lerp(.02, .10, r)); _d.set(lerp(.15, .02, r), lerp(.13, .10, r), 1); giroMano(P.R, _d.normalize(), _e.set(0, -1, .12)); P.v[K.ag] = (1 - smooth(.10, .55, r)) * smooth(.1, .75, s.pelea); an.desliza += (lerp(.30, .40, s.pelea) - an.desliza) * (1 - Math.exp(-13 * s.dt)); P.v[K.dR] = 1.5; P.v[K.dL] = lerp(1.5, .6, r); P.v[K.co] -= .42 * (1 - r) * s.pelea; P.v[K.gc] -= .24 * (1 - r) * s.pelea; P.set(K.eR, -.7, .1, -.8); if (r < .5) P.set(K.eL, .55, -.8, -.1); },
  // largas de fuego: cruzada por delante del cuerpo
  larga(P, I, s) { const r = I.run, w = I.sn * I.mv, ag = s.agacha; P.mano('R', lerp(-.15, -.12, r), lerp(1.03, 1.08, r) - ag * .29, lerp(.13, .17, r) + ag * .17 + w * .02); _d.set(lerp(.50, .72, r), lerp(lerp(-.42, .42, r), -.12, ag), lerp(.76, .55, r)).normalize(); _f.set(0, 1, 0).addScaledVector(_d, -_d.y).normalize(); giroMano(P.R, _f, _d); P.v[K.ag] = 1; P.v[K.dR] = 1.2; P.v[K.dL] = 1.05; P.v[K.co] -= .12; P.set(K.eR, -.8, -.5, -.4); P.set(K.eL, .55, -.85, -.1); },
  corta(P, I, s) { const w = s.pelea * (1 - I.run); lado1(P, I, [-.205, .81, .06], [-.225, .95, .06], GP0, GP0, s.agacha); if (w > 0) { a3(P, K.mR, w, -.045, 1.06 - s.agacha * .20, .30); giroMano(_q, _d.set(0, .90, .44), _e.set(.05, -.44, .90)); P.R.slerp(_q, w); P.v[K.ag] = smooth(.4, .95, w); P.v[K.dL] = lerp(P.v[K.dL], 1.2, w); P.set(K.eL, .7, -.7, -.1); } },
  // arco: va en la mano izquierda, colgando al costado; la derecha queda libre
  arco(P, I, s, an) { const r = I.run, w = I.sn * I.mv, ag = s.agacha; an.lib.p.set(P.v[K.mR], P.v[K.mR + 1], P.v[K.mR + 2]); an.lib.q.copy(P.R); P.mano('R', lerp(.225, .20, r), lerp(.84, 1.0, r) - ag * .13, lerp(.08, .16, r) + ag * .16 - w * .05); _f.set(.12 + ag * .75, .95 - ag * .45, lerp(.16, .55, r)).normalize(); _d.set(lerp(.10, -.25, r), -.12, 1); _d.addScaledVector(_f, -_d.dot(_f)).normalize(); giroMano(P.R, _f, _d); P.v[K.ag] = 1; P.v[K.dL] = 1.35; P.set(K.eL, .55, -.5, -.7); }
};
const AP = {
  // apuntar: culata al hombro, mejilla a la mira; todo gira con la mirada
  larga(P, w, s) { const p = s.mira, c = Math.cos(p), z = Math.sin(p), R = (x, y, q) => { const yy = y - 1.24; return [x, 1.24 + yy * c + q * z - s.agacha * .33, q * c - yy * z + s.agacha * .06]; }; const k = s.culata, a = R(-.082, 1.292 + (.092 - this.miraY) - (this.cadera || 0) + k * .012, .185 - k * .055); a3(P, K.mR, w, ...a); const pk = p + k * .075; giroMano(_q, _f.set(0, Math.cos(pk), -Math.sin(pk)), _d.set(.015, Math.sin(pk), Math.cos(pk))); P.R.slerp(_q, w); P.v[K.ag] = 1; P.v[K.gc] = lerp(P.v[K.gc], -.22, w); P.v[K.co] = lerp(P.v[K.co], -.36 - k * .045, w); P.v[K.co + 1] = lerp(P.v[K.co + 1], .10 - p * .42 + s.agacha * .20 - k * .05, w); P.v[K.ca + 2] -= k * .010 * w; P.v[K.cz] = lerp(P.v[K.cz], -.05, w); P.v[K.cz + 1] = lerp(P.v[K.cz + 1], -p + .10, w); P.set(K.eR, -.9, -.55, -.2); P.set(K.eL, .45, -.95, 0); },
  // cortas: brazos estirados, la izquierda envuelve a la derecha
  corta(P, w, s) { const p = s.mira, c = Math.cos(p), z = Math.sin(p), k = s.culata, y = .075 + k * .018, q = .405 - k * .05, yy = 1.25 + y * c + q * z - s.agacha * .30, zz = q * c - y * z + s.agacha * .04, pk = p + k * .22; a3(P, K.mR, w, -.030, yy, zz); giroMano(_q, _f.set(0, Math.cos(pk), -Math.sin(pk)), _d.set(.01, Math.sin(pk), Math.cos(pk))); P.R.slerp(_q, w); P.v[K.ag] = Math.max(P.v[K.ag], w); P.v[K.dL] = lerp(P.v[K.dL], 1.2, w); P.v[K.gc] = lerp(P.v[K.gc], -.10, w); P.v[K.co] = lerp(P.v[K.co], -.10, w); P.v[K.co + 1] = lerp(P.v[K.co + 1], .08 - p * .40 + s.agacha * .20 - k * .03, w); P.v[K.cz + 1] = lerp(P.v[K.cz + 1], -p + .08, w); P.set(K.eR, -.7, -.8, -.2); P.set(K.eL, .7, -.8, -.1); },
  // arco: de perfil, brazo izquierdo estirado; la cuerda llega a la mandíbula
  arco(P, w, s, an) { const p = s.mira, c = Math.cos(p), z = Math.sin(p), y = .115, q = .43, yy = 1.24 + y * c + q * z - s.agacha * .30, zz = -.03 + q * c - y * z + s.agacha * .05; a3(P, K.mR, w, -.030, yy, zz); giroMano(_q, _f.set(-.16, Math.cos(p), -Math.sin(p)), _d.set(.02, Math.sin(p), Math.cos(p))); P.R.slerp(_q, w); P.v[K.ag] = 1; P.v[K.gc] = lerp(P.v[K.gc], -.50, w); P.v[K.co] = lerp(P.v[K.co], -.62, w); P.v[K.co + 1] = lerp(P.v[K.co + 1], .02 - p * .40 + s.agacha * .20, w); P.v[K.cz] = lerp(P.v[K.cz], .02, w); P.v[K.cz + 1] = lerp(P.v[K.cz + 1], -p + .04, w); P.set(K.eR, -.95, .15, -.35); P.set(K.eL, .6, -.8, .1); an.lib.w *= 1; }
};
// ---------- agarres de la izquierda y giro del arma en la mano ----------
const QF = base(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0)), PALMA = base(V(0, -1, 0), V(1, 0, 0), V(0, 0, 1)), PUNO = QF.clone().invert(), I0 = new T.Quaternion();
const cm = (nombre, fam, dano, v, o) => ({ nombre, clase: 'cuerpo', fam, dano, largo: o.hoja[1][1], r: .045, golpes: golpes(fam, dano, v), ...o, guardia: GU[o.g || (o.dos ? 'hombro' : 'una')], una: !o.dos, L: o.dos ? { p: V(0, 0, o.dos), q: I0 } : null });
const fg = (nombre, tipo, o) => ({ nombre, clase: tipo === 'corta' ? 'corta' : 'larga', fuego: true, tipo, dano: 20, cargador: 1, reserva: 5, cadencia: .5, recT: 1.4, disp: .01, kick: [.02, .008], golpe: .55, q: QF, perd: 1, miraY: .06, ...o, fija: tipo !== 'corta', una: tipo === 'corta', guardia: GU[tipo], apunta: AP[tipo], boca: V(...o.boca), L: { p: V(...o.L), q: tipo === 'arco' ? PUNO : tipo === 'corta' ? base(V(.85, 0, -.53), V(-.5, -.25, -.83), V(-.14, .97, -.21)) : o.puno ? PUNO : PALMA }, R2: o.R2 || { p: V(0, 0, 0), q: PUNO } });
export const ARMAS = {
  manos: { nombre: 'Manos', clase: 'manos', fam: 'punos', largo: 0, dano: 10, golpes: golpes('punos', 10), guardia: GU.manos },
  // ---- las 33 del remaster: contundentes a dos manos
  bate: cm('Bate de béisbol', 'bate', 24, 1, { dos: -.090, hoja: [[0, .24], [0, .67]], r: .045, son: 'madera' }),
  bate_clavos: cm('Bate con clavos', 'bate', 29, 1.04, { dos: -.090, hoja: [[0, .24], [0, .67]], r: .055, son: 'madera', corta: 1 }),
  golf: cm('Palo de golf', 'bate', 17, .90, { dos: -.085, hoja: [[0, .20], [-.07, .81]], r: .035, son: 'metal' }),
  mazo: cm('Mazo', 'pesada', 58, 1.06, { dos: -.235, hoja: [[0, .14], [-.05, .59]], r: .065, son: 'metal' }),
  pala: cm('Pala', 'bate', 26, 1.10, { dos: -.26, hoja: [[0, .22], [0, .93]], r: .055, son: 'metal' }),
  tabla: cm('Tabla de madera', 'bate', 17, .95, { dos: -.090, hoja: [[0, .25], [0, .78]], r: .05, son: 'madera' }),
  tabla_clavos: cm('Tabla con clavos', 'bate', 22, .98, { dos: -.090, hoja: [[0, .25], [0, .78]], r: .055, son: 'madera', corta: 1 }),
  // contundentes a una mano
  palanca: cm('Palanca', 'maza', 20, 1, { hoja: [[0, .14], [-.03, .61]], r: .035, son: 'metal' }),
  martillo: cm('Martillo', 'maza', 18, .90, { hoja: [[0, .12], [-.03, .235]], r: .040, son: 'metal' }),
  llave: cm('Llave inglesa', 'maza', 18, .94, { hoja: [[0, .10], [0, .23]], r: .040, son: 'metal' }),
  sarten: cm('Sartén', 'maza', 18, 1.02, { hoja: [[0, .20], [0, .40]], r: .095, son: 'sarten' }),
  tubo: cm('Tubo de plomo', 'maza', 21, 1.03, { hoja: [[0, .12], [0, .50]], r: .036, son: 'metal' }),
  rodillo: cm('Rodillo de cocina', 'maza', 13, .88, { hoja: [[0, .08], [0, .37]], r: .045, son: 'madera' }),
  porra: cm('Porra policial', 'maza', 18, .86, { hoja: [[0, .12], [0, .47]], r: .034, son: 'madera' }),
  // hachas
  hacha_bombero: cm('Hacha de bombero', 'pesada', 62, .90, { dos: -.210, hoja: [[0, .16], [-.085, .54]], r: .050, son: 'metal', corta: 1 }),
  hacha_grimes: cm('Hacha de Grimes', 'hachar', 56, 1.12, { hoja: [[0, .12], [-.075, .40]], r: .045, son: 'metal', corta: 1 }),
  hacha_mano: cm('Hacha de mano', 'hachar', 28, 1.0, { hoja: [[0, .10], [-.055, .19]], r: .040, son: 'metal', corta: 1 }),
  // hojas
  machete: cm('Machete', 'hachar', 26, 1, { hoja: [[0, .10], [-.01, .55]], golpeSon: 'machete', son: 'metal', corta: 1 }),
  katana: cm('Katana', 'katana', 38, 1, { dos: -.165, g: 'katana', hoja: [[0, .10], [.045, .785]], r: .04, golpeSon: 'katana', son: 'metal', corta: 1 }),
  cuchillo: cm('Cuchillo de cocina', 'cuchillo', 15, 1, { hoja: [[0, .06], [0, .245]], r: .035, son: 'metal', corta: 1 }),
  cuchillo_caza: cm('Cuchillo de caza', 'cuchillo', 19, 1.02, { hoja: [[0, .06], [0, .235]], r: .035, son: 'metal', corta: 1 }),
  destornillador: cm('Destornillador', 'punzon', 12, 1, { hoja: [[0, .05], [0, .20]], r: .030, son: 'metal', corta: 1 }),
  cuchilla: cm('Cuchilla de carnicero', 'cuchillo', 22, 1.16, { hoja: [[-.03, .07], [-.04, .235]], r: .042, son: 'metal', corta: 1 }),
  navaja: cm('Navaja', 'cuchillo', 17, .92, { hoja: [[0, .04], [0, .145]], r: .034, son: 'metal', corta: 1 }),
  lanza: cm('Lanza improvisada', 'lanza', 30, 1, { dos: .001, g: 'asta', hoja: [[0, .55], [0, 1.335]], r: .05, golpeSon: 'lanza', son: 'metal', corta: 1 }),
  // ---- nuevas
  facon: cm('Facón', 'cuchillo', 25, 1.08, { nueva: 1, hoja: [[0, .08], [0, .375]], r: .036, son: 'metal', corta: 1 }),
  pico: cm('Pico', 'pesada', 54, 1.02, { nueva: 1, dos: -.245, hoja: [[0, .16], [-.25, .52]], r: .050, son: 'metal', corta: 1 }),
  guadana: cm('Guadaña', 'guadana', 44, 1, { nueva: 1, dos: .001, hoja: [[0, .22], [-.52, .72]], r: .060, golpeSon: 'katana', son: 'metal', corta: 1, alc: .90 }),
  alabarda: cm('Alabarda casera', 'alabarda', 40, 1, { nueva: 1, dos: .001, g: 'asta', hoja: [[-.02, .25], [-.05, 1.20]], r: .055, golpeSon: 'lanza', son: 'metal', corta: 1 }),
  // ---- de fuego (y las que tiran cosas)
  pistola: fg('Pistola 9 mm', 'corta', { cargador: 17, reserva: 34, mun: '9mm', cadencia: .24, recT: 1.15, dano: 26, disp: .010, son: 'pistola', kick: [.020, .006], golpe: .30, miraY: .075, boca: [0, .052, .167], L: [.018, -.020, .012] }),
  revolver: fg('Revólver', 'corta', { cargador: 6, reserva: 18, mun: '.357', cadencia: .58, recT: 1.7, dano: 48, disp: .008, son: 'revolver', kick: [.044, .012], golpe: .55, miraY: .075, boca: [0, .052, .255], L: [.018, -.024, .010] }),
  escopeta: fg('Escopeta', 'larga', { cargador: 4, reserva: 15, mun: 'cartuchos', cadencia: .95, recT: .48, unidad: 1, perd: 7, dano: 13, disp: .050, son: 'escopeta', kick: [.052, .014], golpe: .8, maneja: 'bomba', miraY: .058, boca: [0, .040, .770], L: [0, -.018, .285], cor: [-.26, -.082, .60, 0] }),
  doble: fg('Escopeta de doble caño', 'larga', { cargador: 2, reserva: 16, mun: 'cartuchos', cadencia: .32, recT: 1.9, perd: 8, dano: 17, disp: .064, son: 'escopeta', kick: [.066, .018], golpe: .9, maneja: 'quiebre', miraY: .054, boca: [0, .034, .722], L: [0, -.008, .275], cor: [-.26, -.080, .46, .020] }),
  rifle: fg('Rifle con mira', 'larga', { cargador: 5, reserva: 15, mun: '.308', cadencia: .92, recT: 1.5, dano: 90, disp: .0012, son: 'rifle', kick: [.036, .010], golpe: .55, maneja: 'cerrojo', mira2: 1, miraY: .092, boca: [0, .034, .80], L: [0, -.024, .275], cor: [-.24, -.078, .42, -.012], R2: { p: V(-.050, .032, .012), q: base(V(.94, -.34, 0), V(-.20, -.55, -.81), V(.276, .762, -.585)) } }),
  subfusil: fg('Subfusil con silenciador', 'larga', { cargador: 24, reserva: 96, mun: '9mm', cadencia: .085, auto: 1, recT: 1.6, dano: 13, disp: .020, son: 'silen', kick: [.0075, .006], golpe: .10, maneja: 'cargador', pozo: V(0, -.04, .128), miraY: .080, boca: [0, .046, .456], L: [0, .012, .195], cor: [-.24, .030, .23, .046] }),
  lanzallamas: fg('Lanzallamas', 'larga', { cargador: 60, reserva: 120, mun: 'combustible', cadencia: .06, auto: 1, recT: 2, dano: 4, disp: .05, son: 'llama', kick: [.0012, .001], golpe: .02, maneja: 'tanque', cadera: .20, puno: 1, miraY: .09, boca: [0, .052, .69], L: [0, -.004, .285], cor: [-.26, -.050, .42, .040] }),
  arco: fg('Arco', 'arco', { cargador: 1, reserva: 12, mun: 'flechas', cadencia: .3, recT: .75, dano: 56, disp: .0015, son: 'arco', kick: [.004, .002], golpe: .10, maneja: 'arco', flecha: 1, vel: [22, 52], miraY: 0, boca: [0, .012, .10], L: [0, 0, .010], R2: { p: V(0, 0, -.112), q: PUNO } }),
  carabina: fg('Carabina de palanca', 'larga', { nueva: 1, cargador: 8, reserva: 24, mun: '.44', cadencia: .62, recT: .42, unidad: 1, dano: 54, disp: .004, son: 'carabina', kick: [.034, .010], golpe: .5, maneja: 'palanca', miraY: .070, boca: [0, .042, .714], L: [0, -.002, .285], cor: [-.27, -.070, .60, .020], R2: { p: V(0, -.050, -.040), q: PUNO } }),
  fusil: fg('Fusil de asalto', 'larga', { nueva: 1, cargador: 30, reserva: 120, mun: '7,62', cadencia: .105, auto: 1, recT: 1.8, dano: 25, disp: .012, son: 'fusil', kick: [.0125, .008], golpe: .22, maneja: 'cargador', pozo: V(0, -.05, .150), miraY: .082, boca: [0, .040, .755], L: [0, .012, .285], cor: [-.24, -.036, .50, .030] }),
  ballesta: fg('Ballesta', 'larga', { nueva: 1, cargador: 1, reserva: 12, mun: 'virotes', cadencia: .3, recT: 2.0, dano: 70, disp: .002, son: 'ballesta', kick: [.012, .004], golpe: .30, maneja: 'ballesta', flecha: 1, vel: [46, 46], miraY: .068, boca: [0, .046, .42], L: [0, -.010, .270], cor: [-.27, -.070, .33, -.004], R2: { p: V(0, .044, .255), q: PUNO } }),
  // ---- para lanzar (se juntan del suelo)
  piedra: { nombre: 'Piedra', clase: 'tira', largo: 0, una: true, dano: 14, r: .055, ruido: 18, guardia: GU.una, q: base(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)), desp: V(.012, -.004, .012) },
  botella: { nombre: 'Botella', clase: 'tira', largo: 0, una: true, dano: 10, r: .045, ruido: 22, guardia: GU.una, desp: V(0, 0, .055) }
};
// fuera de la pelea, la katana y las de asta se llevan en una mano con el brazo caído (relaja: cuánto baja la punta)
for (const id in ARMAS) { const A = ARMAS[id]; A.id = id; if (A.fam === 'katana') A.relaja = .56; else if (A.g === 'asta') A.relaja = .04; }
export const LISTA = Object.keys(ARMAS).filter((id) => ARMAS[id].clase !== 'manos' && ARMAS[id].clase !== 'tira');
// ficha para el mueble: barras de 0 a 1
export const TIPO = { bate: 'Contundente a dos manos', maza: 'Contundente a una mano', pesada: 'Pesada a dos manos', hachar: 'De filo a una mano', katana: 'De filo a dos manos', cuchillo: 'Hoja corta', punzon: 'Hoja corta', lanza: 'De asta', guadana: 'De asta', alabarda: 'De asta', corta: 'Arma corta', larga: 'Arma larga', arco: 'Arma larga, silenciosa' };
export const ficha = (A) => (A.fuego ? [['Daño', sat(A.dano * (A.perd || 1) / 125)], ['Ritmo', sat(A.auto ? 1 - (A.cadencia - .06) * 3 : .75 - A.cadencia * .55)], ['Precisión', sat(1 - A.disp / .066)], ['Cargador', sat(Math.sqrt(A.cargador / 60))]] : [['Daño', sat(A.dano / 62)], ['Rapidez', sat(1.28 - A.golpes[0].dur * 1.02)], ['Alcance', sat(((A.alc || A.largo) + .1) / 1.4)], ['Peso', sat(A.golpes[2].dur * 1.5 - .75)]]);
