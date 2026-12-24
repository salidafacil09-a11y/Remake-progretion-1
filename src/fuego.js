// Manejo de las armas de fuego: qué hace cada mano y cada pieza al disparar y al recargar. Todo sale de dos relojes: el tiempo
// desde el último tiro (j.tTiro) y el avance de la recarga (0..1)
import * as T from 'three';
import { K, giroMano } from './animacion.js';
import { lerp, sat, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), w = (t, a, b) => smooth(a, b, t), pul = (t, a, b, c, d) => w(t, a, b) * (1 - w(t, c, d));
const _a = V(), _b = V(), _q = new T.Quaternion();
const bolso = (o, s, ag) => o.set(s * .125, .925 - ag * .28, .085 + ag * .10);
export function manejo(j, P, dt) {
  const an = j.an, A = j.A, U = j.objArma ? j.objArma.userData : {}, t = j.tTiro, ag = j.agacha.x, r = j.recarga > 0 ? sat(1 - j.recarga / A.recT) : -1, iz = an.izq, r2 = an.r2, L = A.L.p, vacia = j.balas <= 0;
  an.cerrojo = 0; an.cerrojoZ = 0; r2.p.set(0, 0, 0); r2.b = 0; iz.w = iz.b = 0; an.lib.w = 0; j.magEnMano = false; j.sonAntes = j.sonAntes || 0; bolso(iz.pb, 1, ag); bolso(r2.pb, -1, ag);
  const suena = (q, n, g, k) => { if (r >= q && r - dt / A.recT < q) j.J.son.tocar(n, g, k); };
  // recargando: el arma se inclina hacia la mano que trabaja
  if (r >= 0) { const s = pul(r, 0, .16, .84, 1); P.v[K.co + 1] += .08 * s; P.v[K.cz + 1] += .26 * s; P.v[K.cz] += .10 * s;
    if (A.tipo === 'corta') { P.v[K.mR] = lerp(P.v[K.mR], -.055, s); P.v[K.mR + 1] = lerp(P.v[K.mR + 1], 1.13 - ag * .22, s); P.v[K.mR + 2] = lerp(P.v[K.mR + 2], .25 + ag * .08, s); giroMano(_q, _a.set(.42, .84, .30), _b.set(.22, -.02, .97)); P.R.slerp(_q, s); P.v[K.ag] = Math.max(P.v[K.ag], s); P.set(K.eR, -.7, -.7, -.2); P.set(K.eL, .7, -.7, .1); } else if (A.tipo === 'larga' && A.maneja !== 'cerrojo') P.v[K.mR + 1] += .045 * s; }
  const cor = U.corredera, m = A.maneja;
  if (A.tipo === 'corta') {
    if (cor) cor.position.z = -.030 * (vacia && r < .80 ? 1 : pul(t, -.01, .008, .035, .07));
    if (r >= 0) { const p = A.id === 'revolver' ? _a.set(.034, .030, .058) : _a.set(0, -.096, -.008); iz.p.copy(p); iz.w = pul(r, .02, .14, .66, .76); iz.b = pul(r, .20, .36, .42, .58); j.magEnMano = U.cargador && r > .16 && r < .60; suena(.16, 'mag', .5, 1.15); suena(.58, 'mag', .7, .95); if (cor) { const s = pul(r, .72, .80, .90, .98); if (s > 0) { iz.p.lerp(_b.set(0, .060, -.020 - .026 * pul(r, .80, .85, .86, .88)), w(r, .70, .78)); iz.w = Math.max(iz.w, s); } suena(.86, 'corredera', .6, 1); } else suena(.72, 'corredera', .5, .8); }
    if (U.tambor) { const o = r >= 0 ? pul(r, .06, .16, .66, .76) : 0; U.tambor.position.set(.034 * o, -.010 * o, 0); j.giroT = j.giroT || 0; const obj = (j.nTiro || 0) * 1.0472; j.giroT += (obj - j.giroT) * (1 - Math.exp(-22 * dt)); U.tambor.children[0].rotation.z = 0; }
  } else if (m === 'cerrojo') {
    // la mano suelta la empuñadura, tira para atrás y vuelve
    let W = pul(t, .20, .32, .72, .86), Z = -.085 * (w(t, .36, .48) - w(t, .56, .68)); if (r >= 0) { W = pul(r, .10, .23, .80, .93); Z = -.085 * (w(r, .23, .33) - w(r, .67, .77)); const c = pul(r, .36, .42, .60, .66); r2.b = c * .5 * (1 - Math.cos(r * 60)) * .55; suena(.25, 'cerrojo', .35, 1.1); suena(.44, 'cartucho', .5, 1); suena(.54, 'cartucho', .5, 1.06); } else if (t - dt < .40 && t >= .40 && t < .6) j.J.son.tocar('cerrojo');
    an.cerrojo = W; an.cerrojoZ = Z; if (W > .3) P.v[K.dR] = .8; const b = U.cerrojo; if (b) { b.position.z = Z; b.rotation.z = -.7 * smooth(0, .4, W) * (Math.abs(Z) > .001 || W > .6 ? 1 : 0); }
  } else if (m === 'bomba') {
    const s = r >= 0 ? 0 : pul(t, .20, .32, .40, .54), z = -.080 * s; if (cor) cor.position.z = z; iz.p.copy(L); iz.p.z += z; iz.w = s > 0 ? 1 : 0; if (r < 0 && t - dt < .24 && t >= .24 && t < .5) j.J.son.tocar('bomba'); if (r >= 0) { iz.p.set(.004, -.020, .115); iz.w = pul(r, .0, .2, .80, 1); iz.b = r < .5 ? 1 - w(r, .22, .55) : 0; if (r < .22) iz.b = w(r, 0, .22); suena(.62, 'cartucho', .7, 1); }
  } else if (m === 'quiebre') {
    const o = r >= 0 ? pul(r, .08, .24, .78, .90) : 0, C = U.canones; if (C) C.rotation.x = .56 * o; if (r >= 0) { iz.p.set(0, .055, .105); iz.w = pul(r, .26, .40, .64, .76); iz.b = pul(r, .24, .36, .44, .56); if (iz.w < 1) { iz.p.lerpVectors(_a.set(0, L.y - .10 * o, L.z - .03 * o), iz.p, iz.w); iz.w = 1; } suena(.14, 'corredera', .6, .7); suena(.52, 'cartucho', .7, .95); suena(.60, 'cartucho', .7, 1.02); suena(.88, 'corredera', .8, .75); }
  } else if (m === 'cargador') {
    if (cor) cor.position.z = -.052 * pul(t, -.01, .01, .03, .06); if (r >= 0) { iz.p.copy(A.pozo); iz.p.y -= .06; iz.w = pul(r, .02, .13, .62, .72); iz.b = pul(r, .20, .34, .40, .54); j.magEnMano = U.cargador && r > .15 && r < .57; const c = pul(r, .68, .76, .88, .97); if (c > 0) { iz.p.lerp(_b.set(.03, .060, .150 - .060 * pul(r, .77, .83, .85, .88)), w(r, .66, .75)); iz.w = Math.max(iz.w, c); if (cor) cor.position.z = -.060 * pul(r, .77, .83, .85, .87); } suena(.15, 'mag', .6, 1); suena(.55, 'mag', .8, .9); suena(.85, 'corredera', .8, .92); }
  } else if (m === 'palanca') {
    // la mano baja con la palanca sin soltarla
    const s = r >= 0 ? 0 : pul(t, .12, .24, .30, .44), a = -.95 * s, pv = _a.set(0, -.004, .098), g = U.palanca; if (g) { g.rotation.x = a; g.position.copy(pv).sub(_b.copy(pv).applyAxisAngle(_x, a)); } an.cerrojo = pul(t, .02, .10, .46, .58) * (r >= 0 ? 0 : 1) * (t < 1 ? 1 : 0); _b.copy(A.R2.p).sub(pv).applyAxisAngle(_x, a).add(pv).sub(A.R2.p); r2.p.copy(_b); if (r < 0 && t - dt < .16 && t >= .16 && t < .4) j.J.son.tocar('palanca'); if (r >= 0) { iz.p.set(.010, .024, .120); iz.w = pul(r, .0, .2, .80, 1); iz.b = r < .22 ? w(r, 0, .22) : 1 - w(r, .22, .55); suena(.62, 'cartucho', .6, 1.12); }
  } else if (m === 'tanque') {
    if (r >= 0) { iz.p.set(.045, -.062, .13); iz.w = pul(r, .08, .20, .80, .94); iz.b = pul(r, .34, .46, .52, .64); suena(.20, 'corredera', .5, .6); suena(.68, 'mag', .8, .7); } if (U.llama) U.llama.visible = j.balas + j.reserva > 0 && Math.sin(j.J.reloj * 41) * Math.sin(j.J.reloj * 23) > -.7;
  } else if (m === 'ballesta') {
    // tira la cuerda hasta la nuez, busca un virote y lo apoya
    let zc = vacia ? .262 : .045; if (r >= 0) { const tira = w(r, .22, .44); zc = lerp(.262, .045, tira); an.cerrojo = pul(r, .04, .18, .86, .97); an.cerrojoZ = (zc - .262) * (1 - w(r, .62, .72)) + (.12 - .262) * w(r, .62, .72); r2.b = pul(r, .46, .58, .62, .74); P.v[K.co] += .22 * pul(r, .20, .42, .46, .6); suena(.24, 'tension', .7, 1); suena(.43, 'cerrojo', .3, 1.3); suena(.76, 'cartucho', .5, 1.2); } if (r < 0 && t < .12) zc = lerp(.045, .262, sat(t / .03)); if (U.cuerda) { const p = U.cuerda.geometry.attributes.position; p.setZ(1, zc); p.setY(1, .042); p.needsUpdate = true; } if (U.flecha) U.flecha.visible = !vacia || r > .74;
  } else if (m === 'arco') {
    // la derecha busca una flecha en el carcaj, la calza y tira de la cuerda hasta la mandíbula
    const ap = smooth(0, 1, j.wAp.x), te = j.tensa, cy = r; let zc = -.112 - .40 * te * ap; an.cerrojo = 1; an.cerrojoZ = zc + .112; an.lib.w = 1 - ap; if (cy >= 0) { an.lib.w = 0; an.cerrojoZ = 0; an.cerrojo = 1; r2.pb.set(-.10, 1.36 - ag * .30, -.09 + ag * .14); r2.b = pul(cy, .0, .34, .44, .80); an.lib.w = (1 - ap) * w(cy, .86, 1); suena(.40, 'tomar', .5, 1.2); } if (cy < 0 && vacia) { an.lib.w = Math.max(1 - ap, w(t, .30, .55)); an.cerrojoZ = -.42 * ap; } const vi = t < .35 ? .018 * Math.sin(t * 95) * Math.exp(-t * 11) : 0; if (U.cuerda) { const p = U.cuerda.geometry.attributes.position; p.setZ(1, zc + vi); p.needsUpdate = true; } if (U.flecha) { U.flecha.visible = !vacia || cy > .44; if (cy >= 0) U.flecha.position.z = lerp(-.30, -.112, w(cy, .7, .95)); else U.flecha.position.z = zc; U.flecha.visible = U.flecha.visible && (cy < 0 || cy > .62) && ap > .03; } P.v[K.dR] = ap > .5 ? 1.15 : .5;
  }
}
const _x = V(1, 0, 0), _m = new T.Matrix4(), _p = V();
// después de resolver los brazos: el cargador que se lleva la mano izquierda viaja con ella
export function trasManejo(j) { const U = j.objArma && j.objArma.userData, c = U && U.cargador; if (!c) return; if (j.magEnMano) { const an = j.an, r = 1 - j.recarga / j.A.recT; _p.copy(an.w.L).sub(an.pA).applyQuaternion(_q.copy(an.qA).invert()); if (!j.magD) j.magD = _p.clone(); c.position.copy(_p).sub(j.magD); c.visible = r < .37 || r > .43; } else { c.position.set(0, 0, 0); c.visible = true; j.magD = null; } }
