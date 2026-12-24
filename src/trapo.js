// Cuerpo sin vida: 15 puntos unidos por varillas (Verlet) que caen con el envión del golpe, chocan con el piso y las cajas, y al
// quedarse quietos dejan de costar. Los huesos siguen a los puntos. Sirve para cualquier modelo con el esqueleto del juego
import * as T from 'three';
import { B } from './esqueleto.js';
import { smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const PEL = 0, LL = 1, LR = 2, CU = 3, HL = 4, HR = 5, CA = 6, CL = 7, ML = 8, CR = 9, MR = 10, RL = 11, TL = 12, RR = 13, TR = 14;
const HU = [B.hips, B.legL, B.legR, B.neck, B.armL, B.armR, -1, B.foreL, B.handL, B.foreR, B.handR, B.shinL, B.footL, B.shinR, B.footR], RAD = [.095, .085, .085, .065, .07, .07, .10, .042, .040, .042, .040, .058, .055, .058, .055], CAB = V(0, .115, .018), PASO = 1 / 60;
// [a, b, firmeza, clase, factor]: 0 largo fijo · 1 no más cerca que el factor
const VAR = [[LL, LR, 1], [HL, HR, 1], [CU, HL, 1], [CU, HR, 1], [PEL, LL, 1], [PEL, LR, 1], [CU, CA, 1], [HL, CL, 1], [CL, ML, 1], [HR, CR, 1], [CR, MR, 1], [LL, RL, 1], [RL, TL, 1], [LR, RR, 1], [RR, TR, 1], [LL, HL, .8], [LR, HR, .8], [LL, HR, .7], [LR, HL, .7], [PEL, CU, .9],
  [CA, HL, .8, 1, .78], [CA, HR, .8, 1, .78], [CA, PEL, .8, 1, .84], [RL, RR, .7, 1, .55], [TL, TR, .6, 1, .40], [RL, CU, .6, 1, .56], [RR, CU, .6, 1, .56], [LL, TL, .8, 1, .46], [LR, TR, .8, 1, .46], [HL, ML, .8, 1, .40], [HR, MR, .8, 1, .40], [CL, PEL, .6, 1, .55], [CR, PEL, .6, 1, .55], [ML, PEL, .6, 1, .42], [MR, PEL, .6, 1, .42], [ML, CU, .6, 1, .45], [MR, CU, .6, 1, .45], [CL, HR, .6, 1, .55], [CR, HL, .6, 1, .55]];
export class Trapo {
  constructor(J, per) {
    this.J = J; this.per = per; this.p = HU.map(() => V()); this.a = HU.map(() => V()); this.on = false; this.duerme = false; this.t = 0; this.ac = 0; this.q0 = per.H.map(() => Q()); this.po = [V(0, 0, -1), V(0, 0, -1), V(0, 0, 1), V(0, 0, 1)];
    // largos de descanso
    const e = per.esc, R = HU.map(() => V()), D = per.H, w = (i) => { const v = V(); for (let h = D[i]; h && h.isBone; h = h.parent) v.add(h.userData.o || h.position); return v; }; D[0].userData.o = V(0, .95, 0); HU.forEach((h, i) => { R[i].copy(h < 0 ? w(B.head).add(CAB) : w(h)); }); this.med = () => { HU.forEach((h, i) => { R[i].copy(h < 0 ? w(B.head).add(CAB) : w(h)); }); this.var = VAR.map(([a, b, k, c = 0, f = 1]) => [a, b, R[a].distanceTo(R[b]) * e * f, k, c]); }; this.med(); this.rc = R[CA].clone().sub(R[CU]).normalize(); this.oh = V(0, -(D[B.legL].position.y + D[B.legR].position.y) / 2, 0); this.li = [];
  }
  // toma la pose actual. vel: velocidad del cuerpo; g: el golpe que lo mató
  empezar(vel, g) {
    this.med();
    const { H, root } = this.per, p = this.p; root.updateMatrixWorld(true); HU.forEach((h, i) => { if (h < 0) p[i].copy(CAB).applyMatrix4(H[B.head].matrixWorld); else p[i].setFromMatrixPosition(H[h].matrixWorld); }); H.forEach((h, i) => this.q0[i].copy(h.quaternion));
    const d = g && g.dir, f = g ? g.f : 0; for (let i = 0; i < p.length; i++) { let k = .35; if (g && g.p) k = .30 + 1.5 * Math.exp(-p[i].distanceToSquared(g.p) / .10); const al = g && g.sube ? f * .16 : f * .05; const vx = (Math.random() - .5) * al + vel.x * .8 + (d ? d.x * f * k * .62 : 0), vy = (g && g.sube || 0) + (d ? Math.max(-.6, d.y) * f * k * .30 : 0) + .15 + (Math.random() - .5) * al, vz = (Math.random() - .5) * al + vel.z * .8 + (d ? d.z * f * k * .62 : 0); this.a[i].set(p[i].x - vx * PASO, p[i].y - vy * PASO, p[i].z - vz * PASO); }
    // las rodillas se aflojan solas: que no caiga como una tabla
    const s = Math.sin(root.rotation.y), c = Math.cos(root.rotation.y); for (const [i, k] of [[RL, .8 + Math.random() * .6], [RR, .8 + Math.random() * .6]]) { this.a[i].x -= s * k * PASO; this.a[i].z -= c * k * PASO; } this.on = true; this.duerme = false; this.t = 0; this.ac = 0; this.q = 0;
  }
  update(dt) { if (!this.on || this.duerme) return false; this.t += dt; this.ac = Math.min(this.ac + dt, .1); let n = 0; while (this.ac >= PASO) { this.ac -= PASO; this.paso(); n++; } if (n) this.huesos(); return true; }
  // una sacudida en una mano, un pie o el pecho: se despierta un momento y se vuelve a dormir
  temblor(k) { if (!this.on || this.t < .8) return; const i = [ML, MR, TL, TR, CL, CR, RL, RR, CU, HL, HR][(Math.random() * 11) | 0], f = (.6 + Math.random() * 1.7) * k * PASO; this.a[i].y -= f; this.a[i].x -= (Math.random() - .5) * f * 1.6; this.a[i].z -= (Math.random() - .5) * f * 1.6; if (this.duerme) { this.duerme = false; this.t = Math.min(this.t, 5.6); this.q = 0; } }
  empuja(i, r) {
    const F = this.J.mundo.fis, p = this.p[i], a = this.a[i]; for (const b of F.near(p.x - r, p.z - r, p.x + r, p.z + r, this.li)) {
      if (p.y - r > b.y1 || p.y + r < b.y0) continue; const ox = p.x - b.x, oz = p.z - b.z, lx = ox * b.c - oz * b.s, lz = ox * b.s + oz * b.c, ax = b.hx + r - Math.abs(lx), az = b.hz + r - Math.abs(lz); if (ax <= 0 || az <= 0) continue; const ay = b.y1 + r - p.y;
      if (ay < Math.min(ax, az) || ay < .10 && a.y - r >= b.y1 - .06) { p.y = b.y1 + r; a.x += (p.x - a.x) * .4; a.z += (p.z - a.z) * .4; a.y = p.y; } else { let nx = 0, nz = 0; if (ax < az) nx = Math.sign(lx) * ax; else nz = Math.sign(lz) * az; const dx = nx * b.c + nz * b.s, dz = -nx * b.s + nz * b.c; p.x += dx; p.z += dz; a.x += dx * .8; a.z += dz * .8; }
    }
    const g = this.J.mundo.alt(p.x, p.z) + r; if (p.y < g) { const v = p.y - a.y; p.y = g; a.y = g + v * .15; a.x += (p.x - a.x) * .42; a.z += (p.z - a.z) * .42; }
  }
  paso() {
    const p = this.p, a = this.a, e = this.per.esc, g = 9.8 * PASO * PASO; let mov = 0;
    for (let i = 0; i < p.length; i++) { _a.subVectors(p[i], a[i]).multiplyScalar(.991); const l = _a.length(); if (l > .22) _a.multiplyScalar(.22 / l); a[i].copy(p[i]); p[i].add(_a); p[i].y -= g; mov = Math.max(mov, l); }
    for (let it = 0; it < 7; it++) {
      for (const [i, j, L, k, c] of this.var) { _a.subVectors(p[j], p[i]); const d = _a.length() || 1e-5; if (c && d >= L) continue; _a.multiplyScalar((d - L) / d * .5 * k); p[i].add(_a); p[j].sub(_a); }
      // rodillas para adelante, codos para atrás
      this.ejes(); for (const [h, m, f, s] of [[LL, RL, TL, 1], [LR, RR, TR, 1], [HL, CL, ML, -1], [HR, CR, MR, -1]]) { _b.lerpVectors(p[h], p[f], .5); _a.subVectors(p[m], _b); const d = _a.dot(s > 0 ? this.zh : this.zc) * s; if (d < .015) { const q = (.015 - d) * .35 * s, z = s > 0 ? this.zh : this.zc; p[m].addScaledVector(z, q); p[h].addScaledVector(z, -q * .5); p[f].addScaledVector(z, -q * .5); } }
      for (let i = 0; i < p.length; i++) this.empuja(i, RAD[i] * e);
    }
    // quieto un rato: se duerme
    if (this.t > .9 && mov < .0022) { this.q += PASO; if (this.q > .35) this.duerme = true; } else this.q = 0; if (this.t > 7) this.duerme = true;
  }
  xh = V(); yh = V(); zh = V(); xc = V(); zc = V(); yc = V();
  ejes() { const p = this.p; this.yh.lerpVectors(p[LL], p[LR], .5); this.yh.subVectors(p[CU], this.yh).normalize(); this.xh.subVectors(p[LL], p[LR]); this.xh.addScaledVector(this.yh, -this.xh.dot(this.yh)).normalize(); this.zh.crossVectors(this.xh, this.yh); this.xc.subVectors(p[HL], p[HR]); this.xc.addScaledVector(this.yh, -this.xc.dot(this.yh)).normalize(); this.zc.crossVectors(this.xc, this.yh); }
  // de los puntos a los huesos
  huesos() {
    const { H, root, esc } = this.per, p = this.p, w = smooth(0, .14, this.t); this.ejes(); const y0 = this.J.mundo.alt(p[PEL].x, p[PEL].z); root.position.set(p[PEL].x, y0, p[PEL].z); _qr.setFromAxisAngle(_u, root.rotation.y).invert(); const L = (v, o) => o.copy(v).applyQuaternion(_qr);
    const qh = _q1.setFromRotationMatrix(_m.makeBasis(L(this.xh, _a), L(this.yh, _b), L(this.zh, _c))).clone(), qc = _q2.setFromRotationMatrix(_m.makeBasis(L(this.xc, _a), L(this.yh, _b), L(this.zc, _c))).clone(); _a.lerpVectors(p[LL], p[LR], .5).sub(root.position); L(_a, _b).divideScalar(esc).add(_c.copy(this.oh).applyQuaternion(qh)); H[0].position.lerp(_b, w); const pon = (i, q) => H[i].quaternion.copy(this.q0[i]).slerp(q, w);
    pon(0, qh); const rel = qh.clone().invert().multiply(qc), ter = Q().slerp(rel, 1 / 3); for (const b of [B.spine, B.spine2, B.chest]) pon(b, ter); const ic = qc.clone().invert(); _a.subVectors(p[CA], p[CU]).normalize(); L(_a, _b).applyQuaternion(ic); _q1.setFromUnitVectors(this.rc, _b); _q2.identity().slerp(_q1, .5); pon(B.neck, _q2); pon(B.head, _q2); pon(B.clavL, _q3.identity()); pon(B.clavR, _q3);
    let n = 0; for (const [b, h, m, f, par, s] of [[B.armL, HL, CL, ML, qc, -1], [B.armR, HR, CR, MR, qc, -1], [B.legL, LL, RL, TL, qh, 1], [B.legR, LR, RR, TR, qh, 1]]) {
      const po = this.po[n++]; _b.lerpVectors(p[h], p[f], .5); _a.subVectors(p[m], _b); if (_a.length() > .02) po.copy(_a).normalize().multiplyScalar(s); else if (this.t < .05) po.copy(s > 0 ? this.zh : this.zc); L(po, _d);
      const q1 = hacia(L(_a.subVectors(p[h], p[m]), _b), _d, _q1), q2 = hacia(L(_a.subVectors(p[m], p[f]), _b), _d, _q2); pon(b, _q3.copy(par).invert().multiply(q1)); pon(b + 1, _q3.copy(q1).invert().multiply(q2));
    }
    pon(B.handL, _q3.setFromAxisAngle(_z, -.25)); pon(B.handR, _q3.setFromAxisAngle(_z, .25)); pon(B.fingL, _q3.setFromAxisAngle(_z, -.45)); pon(B.fingR, _q3.setFromAxisAngle(_z, .45)); pon(B.footL, _q3.setFromAxisAngle(_x, .50)); pon(B.footR, _q3);
  }
}
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _q1 = Q(), _q2 = Q(), _q3 = Q(), _qr = Q(), _m = new T.Matrix4(), _u = V(0, 1, 0), _x = V(1, 0, 0), _z = V(0, 0, 1);
// giro de un hueso: 'y' va del extremo al inicio y 'z' mira hacia donde dobla
function hacia(y, z, q) { y.normalize(); _c.copy(z).addScaledVector(y, -z.dot(y)); if (_c.lengthSq() < 1e-5) _c.set(0, -y.z, y.y); _c.normalize(); _e.crossVectors(y, _c); return q.setFromRotationMatrix(_m.makeBasis(_e, y, _c)); }
