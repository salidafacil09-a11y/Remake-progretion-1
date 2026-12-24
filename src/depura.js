// Modo de hitboxes: dibuja las cajas REALES que usa el juego (no copias). Verde: choque del cuerpo · rojo: donde te pegan ·
// celeste: invulnerable · amarillo: recorrido de la hoja · azul: paredes · blanco: cámara
import * as T from 'three';
import { RADIO } from './jugador.js';
import { Lapiz } from './lapiz.js';
export class Depura {
  constructor(J) { this.J = J; this.on = false; this.L = new Lapiz(J.scene, 9000); this.muro = null; this.b = []; this.pt = []; this.li = []; this.t = 0; }
  poner(on) { this.on = on; this.L.visible(on); if (on && !this.muro) this.paredes(); if (this.muro) this.muro.visible = on; this.b.length = this.pt.length = this.li.length = 0; }
  paredes() { const p = [], c = [], K = { muro: [.25, .55, 1], piedra: [.55, .8, 1], madera: [1, .6, .2], chapa: [.9, .9, .3] }; for (const b of this.J.mundo.fis.boxes) { if (b.mat === 'maniqui') continue; const P = []; for (const y of [b.y0, b.y1]) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = x * b.hx, lz = z * b.hz; P.push([b.x + lx * b.c + lz * b.s, y, b.z - lx * b.s + lz * b.c]); } for (const [i, k] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) { p.push(...P[i], ...P[k]); c.push(...K[b.mat], ...K[b.mat]); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); this.muro = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); this.muro.frustumCulled = false; this.J.scene.add(this.muro); }
  barrido(a, b, r) { if (!this.on) return; this.b.push([a.clone(), b.clone(), this.t]); if (this.b.length > 220) this.b.shift(); }
  punto(p, c) { if (this.on) this.pt.push([p.clone(), c, this.t]); } linea(a, b) { if (this.on) this.li.push([a.clone(), b.clone(), this.t]); }
  update(dt) {
    if (!this.on) return; this.t += dt; const L = this.L, J = this.J, j = J.jug; L.ini(); const e = j.pos, h = j.alto; L.capsula(_a.copy(e).setY(e.y + RADIO), _b.copy(e).setY(e.y + h - RADIO), RADIO, .2, 1, .35, 20);
    const iv = j.invulnerable; for (const c of J.cajas.L) L.capsula(c.a, c.b, c.r, iv ? .3 : 1, iv ? .95 : .22, iv ? 1 : .22, 12); for (const q of J.blancos) if (q.on) for (const c of q.cajas()) L.capsula(c.a, c.b, c.r, 1, c.z === 'cabeza' ? .8 : .3, .2, 14);
    const f = J.hit.filo(j, _h); if (f) L.capsula(f.a, f.b, f.r, 1, .9, .2, 8); while (this.b.length && this.t - this.b[0][2] > 2.2) this.b.shift(); for (const [a, b, t] of this.b) { const k = 1 - (this.t - t) / 2.2; L.seg(a, b, k, .85 * k, .1 * k); } this.pt = this.pt.filter((p) => this.t - p[2] < 3.5); for (const [p, c] of this.pt) { const r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255; for (const k of ['x', 'y', 'z']) { _a.copy(p); _b.copy(p); _a[k] -= .09; _b[k] += .09; L.seg(_a, _b, r, g, b); } } this.li = this.li.filter((p) => this.t - p[2] < 3.5); for (const [a, b] of this.li) L.seg(a, b, 1, .5, .1);
    const c = J.cam; L.seg(c.piv, c.hom, 1, 1, 1); L.fin();
  }
}
const _a = new T.Vector3(), _b = new T.Vector3(), _h = { a: new T.Vector3(), b: new T.Vector3() };
