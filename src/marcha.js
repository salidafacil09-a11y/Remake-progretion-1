// Andar, correr y saltar del remaster, hueso por hueso (mismas fórmulas, mismo ritmo de paso y mismo suavizado).
// El resto del cuerpo (armas, golpes, esquive) sigue con el sistema nuevo: el animador mezcla las dos cosas
import * as T from 'three';
import { NOM, B } from './esqueleto.js';
import { clamp, sat, lerp, angDiff } from './util.js';
import SALTO from '../arte/salto.json';
const sin = Math.sin, cos = Math.cos, max = Math.max, PARADO = .065, REF = 2;
const sm = (x) => { x = sat(x); return x * x * (3 - 2 * x); };
// poses por claves del remaster (mismos números): [t, huesos, curva]. '+' suma al hueso; sin '+' lo fija
const RDY = { armR: [-.62, 0, -.12], foreR: [-1.05, 0, 0], handR: [-.25, 0, 0], armL: [-.45, 0, .18], foreL: [-.95, 0, 0] }, kp = (o) => ({ ...RDY, ...o });
export const CLAVES = {
  tirar: [[0, kp({})], [.32, { armR: [-2.6, 0, -.35], foreR: [-1.6, 0, 0], handR: [.3, 0, 0], armL: [-1.2, 0, .25], foreL: [-.3, 0, 0], '+chest': [0, -.45, 0], '+spine': [-.08, -.15, 0], '+legL': [-.3, 0, 0], '+shinL': [.2, 0, 0], '+legR': [.15, 0, 0] }, 'o'],
    [.46, { armR: [-1.45, 0, .1], foreR: [-.2, 0, 0], handR: [-.4, 0, 0], armL: [-.4, 0, .35], foreL: [-.7, 0, 0], '+chest': [.08, .45, 0], '+spine': [.22, .15, 0], '+legL': [-.35, 0, 0], '+shinL': [.3, 0, 0], '+legR': [.25, 0, 0], '+toeR': [-.5, 0, 0] }, 'i'], [.7, { armR: [-.6, 0, .3], foreR: [-.5, 0, 0], armL: [-.35, 0, .3], foreL: [-.8, 0, 0], '+chest': [.05, .35, 0], '+spine': [.15, .1, 0], '+legL': [-.2, 0, 0], '+legR': [.12, 0, 0] }, 'o'], [1, kp({})]],
  // la del remaster se quedaba a media altura (la mano no llegaba al piso): misma pose, más profunda
  recoger: [[0, {}], [.42, { '+spine': [1.12, .10, 0], '+chest': [.22, .30, 0], '+neck': [-.35, 0, 0], hipsY: [-.38, 0, 0], '+legL': [-1.38, 0, .08], '+shinL': [1.88, 0, 0], '+footL': [-.50, 0, 0], '+legR': [-.18, 0, -.06], '+shinR': [1.66, 0, 0], '+footR': [-.55, 0, 0], '+toeR': [-.8, 0, 0], armR: [-1.25, 0, .10], foreR: [-.15, 0, 0], armL: [-.75, 0, .25], foreL: [-.9, 0, 0] }, 'o'], [.54, { '+spine': [1.02, .10, 0], '+chest': [.20, .28, 0], '+neck': [-.30, 0, 0], hipsY: [-.35, 0, 0], '+legL': [-1.32, 0, .08], '+shinL': [1.80, 0, 0], '+footL': [-.48, 0, 0], '+legR': [-.18, 0, -.06], '+shinR': [1.56, 0, 0], '+footR': [-.52, 0, 0], '+toeR': [-.8, 0, 0], armR: [-1.15, 0, .10], foreR: [-.3, 0, 0], armL: [-.7, 0, .25], foreL: [-.9, 0, 0] }, 's'], [1, {}]],
  alcanzar: [[0, {}], [.42, { '+spine': [.24, .12, 0], '+chest': [0, .12, 0], armR: [-1.15, 0, .12], foreR: [-.35, 0, 0], handR: [-.35, 0, 0], armL: [-.3, 0, .2], foreL: [-.6, 0, 0], '+legL': [-.22, 0, 0], '+shinL': [.22, 0, 0], hipsY: [-.03, 0, 0] }, 'o'], [.62, { '+spine': [.12, .05, 0], armR: [-.8, 0, .1], foreR: [-.9, 0, 0], handR: [-.2, 0, 0], armL: [-.25, 0, .18], foreL: [-.5, 0, 0] }, 's'], [1, {}]]
};
const Z3 = [0, 0, 0], curva = (e, u) => (e === 'i' ? u * u * (.4 + .6 * u) : e === 'o' ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u));
export const DUR_SALTO = SALTO.dur;
export const BRAZOS = { diarco: .08, vera: .11, eira: .13 };          // separación de los brazos de cada malla (medida en el remaster)
export class Marcha {
  constructor(id) { this.sep = BRAZOS[id] ?? .1; this.e = NOM.map(() => [0, 0, 0]); this.q = NOM.map(() => new T.Quaternion()); this.y = .95; this.ok = false; this.fase = 0; this.a = 0; this.cara = null; this.giro = 0; this.ac = 0; this.v0 = 0; this.jadeo = 0; this.jt = 0; this.paso = null; }
  // s: { v (m/s), rel (hacia dónde va respecto de hacia dónde mira), yaw, corre, una (arma de una mano), dos (a dos manos), apu 0..1, agacha 0..1,
  //      salto 0..1 o null, cae 0..1, clave: [nombre, t], clip: { t } (salto sobre muebles) }
  update(dt, s) {
    this.a += (Math.min(1, s.v / REF) - this.a) * Math.min(1, dt * 12); if (this.cara == null) { this.cara = s.yaw; this.v0 = s.v; }
    if (dt > 0) { this.giro += (clamp(angDiff(s.yaw, this.cara) / dt, -6, 6) - this.giro) * Math.min(1, dt * 8); this.ac += (clamp((s.v - this.v0) / dt, -12, 12) - this.ac) * Math.min(1, dt * 6); this.cara = s.yaw; this.v0 = s.v; }
    this.jadeo = clamp(this.jadeo + (s.corre && s.v > 3.5 ? dt * .16 : -dt * .07), 0, 1); this.jt += dt * (1.7 + 1.9 * this.jadeo);
    const f0 = this.fase; if (this.a > .05) this.fase += dt * 6.283185307 * (.62 + .21 * Math.min(6, s.v)); this.paso = null; const n0 = Math.floor((f0 - 1.92) / Math.PI), n1 = Math.floor((this.fase - 1.92) / Math.PI); if (n1 > n0) this.paso = ((n1 % 2) + 2) % 2 ? 'R' : 'L';
    this.pose(this.fase, this.a, s); this.suavizar(this.ok ? 1 - Math.exp(-dt * 15) : 1); this.ok = true;
  }
  pose(p, a, s) {
    const E = this.e; for (const r of E) r[0] = r[1] = r[2] = 0; const h = (n) => E[B[n]], spd = s.v, k = clamp((spd - 1.2) / 4.2, 0, 1); let rel = s.rel || 0, tw = 0;
    if (a > .05) { if (Math.abs(rel) <= 2) tw = clamp(rel, -.95, .95); else { p = -p; tw = clamp(angDiff(rel, Math.PI * Math.sign(rel)), -.8, .8); } }
    // --- marcha: zancada, rodilla, braceo, rebote e inclinación crecen con la velocidad
    const cr = s.agacha || 0, amp = a * (.42 + .52 * k) * (s.corre ? 1 - .38 * cr : 1), kn = .75 + .95 * k, sp = sin(p), fl = max(0, cos(p)), fr = max(0, -cos(p)); h('legL')[0] = -sp * amp; h('legR')[0] = sp * amp; h('shinL')[0] = a * (.08 + kn * fl * fl); h('shinR')[0] = a * (.08 + kn * fr * fr);
    h('footL')[0] = a * (-.25 * max(0, -sp) + .15 * fl); h('footR')[0] = a * (-.25 * max(0, sp) + .15 * fr); h('toeL')[0] = -a * (.4 + .3 * k) * max(0, -sp); h('toeR')[0] = -a * (.4 + .3 * k) * max(0, sp);
    let y = .95 - .02 * a - .03 * k * a + (.016 + .024 * k) * a * cos(2 * p); h('hips')[1] = sp * (.13 + .05 * k) * a; h('hips')[2] = sp * .075 * a * (1 - .4 * k); h('legL')[2] = -.03 * a; h('legR')[2] = .03 * a;
    const st = PARADO * max(0, 1 - a * 2.5); h('legL')[2] += st; h('legR')[2] -= st; h('footL')[2] -= st; h('footR')[2] += st;
    h('spine')[2] = -sp * .035 * a; h('chest')[1] = -sp * (.16 + .08 * k) * a; h('clavL')[1] = h('clavR')[1] = -sp * (.06 + .06 * k) * a; h('spine')[0] = (.07 + .36 * k) * a; h('chest')[0] = .08 * k * a; h('neck')[0] = -(.03 + .2 * k) * a; h('clavL')[1] -= .08 * k * a; h('clavR')[1] += .08 * k * a;
    for (const A of ['L', 'R']) { const sg = A === 'L' ? 1 : -1, lag = max(0, -sin(p - .45) * sg); h('arm' + A)[0] = sp * sg * (.35 + .55 * k) * a - .08 * k * a; h('arm' + A)[2] = sg * (.07 + .06 * k * a); h('fore' + A)[0] = -(.2 + 1.15 * k) * a - (.3 + .2 * k) * lag * a - .20 * (1 - a); if (a < 1) h('arm' + A)[0] += .05 * (1 - a); }
    // --- de costado o hacia atrás la cadera gira hacia donde va y el torso sigue al frente; se inclina al doblar, acelerar y frenar
    h('hips')[1] += tw * a; h('spine')[1] -= tw * .55 * a; h('chest')[1] -= tw * .45 * a; const bk = clamp(this.giro * .055 * Math.min(1, spd / 3), -.24, .24); h('spine')[2] -= bk; h('hips')[2] -= bk * .35; h('neck')[2] += bk * .55; const ac = clamp(this.ac * .032, -.24, .17); h('spine')[0] += ac; h('neck')[0] -= ac * .55;
    // --- respiración (jadea después de correr)
    const id = 1 - a, j = this.jadeo, sb = sin(this.jt), bA = 1 + 2.4 * j; h('chest')[0] += sb * .02 * bA * (.35 + .65 * id); h('spine2')[0] -= sb * .008 * bA * id; h('clavL')[2] += sb * .022 * bA; h('clavR')[2] -= sb * .022 * bA; h('armL')[2] += sb * .01 * id; h('armR')[2] -= sb * .01 * id; if (j > .05) { h('neck')[0] += sb * .025 * j; h('spine')[0] += .06 * j * id; }
    if (s.una) { h('armR')[0] = -.1 - sin(p) * (.18 + .55 * k) * a; h('foreR')[0] = -.18 - (.1 + k) * a; if (s.filo) h('handR')[0] = s.filo * (1 - k * a); }
    // --- agachado: cadera abajo, espalda inclinada, rodillas dobladas y brazos recogidos
    if (cr > .001) {
      const g = s.apu || 0; y -= .3 * cr; h('legL')[0] -= 1.1 * cr; h('legR')[0] -= 1.1 * cr; h('legL')[2] += .08 * cr; h('legR')[2] -= .08 * cr; h('shinL')[0] += 1.65 * cr; h('shinR')[0] += 1.65 * cr; h('footL')[0] -= .55 * cr; h('footR')[0] -= .55 * cr; h('toeL')[0] -= .25 * cr; h('toeR')[0] -= .25 * cr;
      h('spine')[0] += .55 * cr * (1 - .85 * g); h('neck')[0] -= .32 * cr * (1 - .85 * g); h('head')[0] -= .12 * cr * (1 - g); h('clavL')[1] -= .12 * cr; h('clavR')[1] += .12 * cr; h('clavL')[2] += .06 * cr; h('clavR')[2] -= .06 * cr;
      if (!s.dos && g < .5) { const w = sin(p) * .18 * a, L = h('armL'), R = h('armR'); L[0] = lerp(L[0], -.45 + w, cr); L[2] = lerp(L[2], .24, cr); h('foreL')[0] = lerp(h('foreL')[0], -.85, cr); if (!s.una) { R[0] = lerp(R[0], -.45 - w, cr); R[2] = lerp(R[2], -.24, cr); h('foreR')[0] = lerp(h('foreR')[0], -.85, cr); } }
    }
    // --- salto y caída
    if (s.salto != null) { const u = sin(Math.PI * sat(s.salto)); h('legL')[0] -= .6 * u; h('shinL')[0] += u; h('legR')[0] -= .3 * u; h('shinR')[0] += .7 * u; h('armL')[0] -= .5 * u; h('armR')[0] -= .5 * u; }
    if (s.cae > 0) { const u = s.cae; h('armL')[2] = lerp(h('armL')[2], .9, u); h('armR')[2] = lerp(h('armR')[2], -.9, u); h('armL')[0] = lerp(h('armL')[0], -.6, u); h('armR')[0] = lerp(h('armR')[0], -.6, u); h('legL')[0] = -.5 * u; h('shinL')[0] = .7 * u; h('legR')[0] = -.2 * u; h('shinR')[0] = .5 * u; }
    h('fingR')[2] = s.una ? 1.45 : .35; h('fingL')[2] = -.3; const ao = this.sep + .3 * k * a; h('armL')[2] += ao; h('armR')[2] -= ao;
    // --- poses por claves (lanzar, recoger): encima de la marcha, como en el remaster
    if (s.clave) { const L = CLAVES[s.clave[0]], t = s.clave[1]; let i = 1; while (i < L.length - 1 && t > L[i][0]) i++; const A = L[i - 1], C = L[i], u = curva(C[2], sat((t - A[0]) / (C[0] - A[0]))); for (const n of new Set([...Object.keys(A[1]), ...Object.keys(C[1])])) { const va = A[1][n] || Z3, vb = C[1][n] || Z3; if (n === 'hipsY') { y += lerp(va[0], vb[0], u); continue; } const m = n[0] === '+', o = h(m ? n.slice(1) : n); for (let k = 0; k < 3; k++) o[k] = (m ? o[k] : 0) + lerp(va[k], vb[k], u); } }
    h('head')[1] -= (h('hips')[1] + h('spine')[1] + h('chest')[1]) * .6;
    // --- la columna reparte el giro entre sus tramos
    const S = h('spine'), S2 = h('spine2'), C = h('chest'), bx = S[0], by = S[1], bz = S[2], cy = C[1]; S[0] = bx * .5; S2[0] += bx * .5; S[1] = by * .6; S2[1] += by * .4 + cy * .3; C[1] = cy * .7; S[2] = bz * .6; S2[2] += bz * .4; this.yObj = y; this.clip = s.clip || null;
  }
  suavizar(k) { this.y += (this.yObj - this.y) * k; for (let i = 0; i < this.q.length; i++) { _q.setFromEuler(_e.set(this.e[i][0], this.e[i][1], this.e[i][2], 'XYZ')); if (k >= 1) this.q[i].copy(_q); else this.q[i].slerp(_q, k); }
    // salto sobre un mueble: animación grabada (la misma del remaster), entra y sale en el 12 % de su tiempo
    const C = this.clip; if (C) { const t = sat(C.t), w = sm(t / .12) * sm((1 - t) / .12), f = t * (SALTO.n - 1), i = Math.min(SALTO.n - 2, f | 0), r = f - i; for (const n in SALTO.q) { const Q = SALTO.q[n], q = this.q[B[n]]; _q.fromArray(Q, i * 4); _p.fromArray(Q, i * 4 + 4); if (_q.dot(_p) < 0) _p.set(-_p.x, -_p.y, -_p.z, -_p.w); _q.slerp(_p, r); if (!C.q) C.q = {}; const b = C.q[n] || (C.q[n] = q.clone()); if (w < 1 && t < .5) b.copy(this.base(B[n], _r)); q.copy(t < .5 ? b : this.base(B[n], _r)).slerp(_q, w); } this.y = lerp(this.y, .95 + lerp(SALTO.hy[i], SALTO.hy[i + 1], r), w); } }
  base(i, o) { return o.setFromEuler(_e.set(this.e[i][0], this.e[i][1], this.e[i][2], 'XYZ')); }
}
const _q = new T.Quaternion(), _p = new T.Quaternion(), _r = new T.Quaternion(), _e = new T.Euler();
