// Lo que comparten todos los enemigos: dónde están, cómo ven, cómo caminan esquivando paredes, sus cápsulas de daño y cómo caen
import * as T from 'three';
import { B } from './esqueleto.js';
import { Trapo } from './trapo.js';
import { Cajas } from './combate.js';
import { segSeg } from './fisica.js';
import { angDiff, clamp, damp, lerp, smooth } from './util.js';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), RAD = .27;
let NUM = 0;
export class Enemigo {
  constructor(J, tipo, D, c) {
    this.J = J; this.tipo = tipo; this.D = D; this.c = c; const per = this.per = c.per; this.pos = V(); this.vel = { x: 0, z: 0 }; this.yaw = 0; this.L = Cajas.de(per); this.trapo = new Trapo(J, per); this.on = false; this.usado = false; this.nombre = D.nombre.toLowerCase(); this.clavados = []; this.ult = V(); this.alto = 1.35;
    per.root.visible = false; J.din.add(per.root); J.blancos.push(this); J.esc.cuerpo(per.root, () => this.on && this.usado);
  }
  nacer(x, z, yaw, o = {}) { this.usado = this.on = true; this.n = NUM++; this.pos.set(x, this.J.mundo.fis.piso(x, z, this.J.mundo.alt(x, z) + .2, .1), z); this.yaw = yaw; this.vel.x = this.vel.z = 0; this.te = 0; this.ruta = null; this.tR = Math.random() * .5; this.ve = false; this.tv = 9; this.ata = null; this.esp = 0; this.arde = 0; this.fijo = !!o.fijo; this.trapo.on = false; this.muerto = 0; this.cq = -1; this.hunde = 0; this.ad = 0; this.c.nacer(); this.per.root.visible = true; this.per.root.scale.setScalar(this.per.esc); this.poner(); }
  sacar() { this.usado = this.on = false; this.per.root.visible = false; for (const m of this.clavados) { m.parent && m.parent.remove(m); m.visible = false; } this.clavados.length = 0; }
  // está peleando con vos: la cámara lo tiene en cuenta y nadie se rasca la nuca
  get hostil() { return false; }
  // con quién se puede chocar y a quién se le puede pegar en este momento
  sirve() { return true; }
  // cápsulas de daño, calculadas solo si alguien las pide en este cuadro
  cajas() { const q = this.J.cuadro; if (this.cq !== q) { this.cq = q; this.per.root.updateMatrixWorld(true); this.La = this.L.filter((c) => this.sirve(c)); for (const c of this.La) { c.a.copy(c.la).applyMatrix4(c.h.matrixWorld); c.b.copy(c.lb).applyMatrix4(c.h.matrixWorld); } } return this.La; }
  clavar(m, cap) { (cap ? cap.h : this.per.H[B.chest]).attach(m); this.clavados.push(m); }
  salpica(p, d, n) { this.J.fx.sangre(p, d, n); }
  pon(e) { this.est = e; this.te = 0; this.ruta = null; }
  oir() {} calmar() {} golpear() {}
  // hay línea de vista hasta el jugador (se prueba de a ratos)
  mirar(dt, mx, ab, cada = .2) {
    const J = this.J, j = J.jug; if (j.muerto || J.enem.fantasma) { this.ve = false; this.tv += dt; return; } const dx = j.pos.x - this.pos.x, dz = j.pos.z - this.pos.z, d = Math.hypot(dx, dz); this.tL = (this.tL || 0) - dt;
    if (this.tL <= 0) { this.tL = cada; let v = d < mx && (ab >= 3.2 || Math.abs(angDiff(Math.atan2(dx, dz), this.yaw)) < ab || d < 1.6); if (v && d > .6) { const y0 = this.pos.y + 1.55, y1 = j.pos.y + j.alto * .80, l = Math.hypot(dx, y1 - y0, dz); v = !J.mundo.fis.rayo(_a.set(this.pos.x, y0, this.pos.z), _b.set(dx / l, (y1 - y0) / l, dz / l), l - .3, 0, false, _r).hit; } this.ve = v; }
    if (this.ve) { this.tv = 0; this.ult.copy(j.pos); } else { this.tv += dt; if (this.tv < .7) this.ult.copy(j.pos); }
  }
  // hacia un punto: derecho si se puede; si no, por el camino. Devuelve la dirección, o null si ya llegó
  hacia(dt, p, llega) {
    const E = this.J.enem, dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz); if (d < llega) { this.ruta = null; return null; } this.tR -= dt; if (this.tR <= 0) { this.tR = .28 + Math.random() * .1; const li = E.ruta.recta(this.pos.x, this.pos.z, p.x, p.z); if (li) this.ruta = null; else if (!this.ruta || Math.hypot(this.ruta.fx - p.x, this.ruta.fz - p.z) > .9) { if (E.turno(this)) { const L = E.ruta.buscar(this.pos.x, this.pos.z, p.x, p.z); this.ruta = L ? { L, i: 1, fx: p.x, fz: p.z } : null; this.sinRuta = !L; } else this.tR = .03; } }
    let tx = p.x, tz = p.z; if (this.ruta) { const L = this.ruta.L; while (this.ruta.i < L.length - 1 && Math.hypot(L[this.ruta.i][0] - this.pos.x, L[this.ruta.i][1] - this.pos.z) < .55) this.ruta.i++; [tx, tz] = L[Math.min(this.ruta.i, L.length - 1)]; } const l = Math.hypot(tx - this.pos.x, tz - this.pos.z) || 1; return [(tx - this.pos.x) / l, (tz - this.pos.z) / l, d];
  }
  // velocidad, giro y choque con las paredes. v < 0: la velocidad ya la puso quien llama
  andar(dt, dir, v, ty, giro, ac = 5.5) {
    const J = this.J; if (v >= 0) { const k = 1 - Math.exp(-dt * (dir ? ac : 9)), tx = dir ? dir[0] * v : 0, tz = dir ? dir[1] * v : 0; this.vel.x += (tx - this.vel.x) * k; this.vel.z += (tz - this.vel.z) * k; if (dir && ty === null) ty = Math.atan2(dir[0], dir[1]); }
    if (ty !== null) this.yaw += angDiff(ty, this.yaw) * (1 - Math.exp(-giro * dt)); const px = this.pos.x, pz = this.pos.z; J.mundo.fis.mover(this.pos, this.vel.x * dt, this.vel.z * dt, RAD, 1.65, .30); this.pos.x = clamp(this.pos.x, -19.4, 19.4); this.pos.z = clamp(this.pos.z, -19.4, 19.4); if (dt > 0) { this.vel.x = lerp(this.vel.x, (this.pos.x - px) / dt, .5); this.vel.z = lerp(this.vel.z, (this.pos.z - pz) / dt, .5); }
    if (!this.vuela) this.pos.y = damp(this.pos.y, J.mundo.fis.piso(this.pos.x, this.pos.z, this.pos.y, .30, .10), 16, dt); return Math.hypot(this.vel.x, this.vel.z);
  }
  // barre un tramo (dos puntos con radio) entre el cuadro anterior y este contra las cápsulas del jugador. Devuelve dónde pegó
  barrer(q, k, a, b, r) { const A = q.pa || (q.pa = {}), an = A[k] || (A[k] = { a: a.clone(), b: b.clone() }); let hit = null; for (let i = 1; i <= 4 && !hit; i++) { _d.lerpVectors(an.a, a, i / 4); _e.lerpVectors(an.b, b, i / 4); for (const c of this.J.cajas.L) if (segSeg(_d, _e, c.a, c.b, _o) < (c.r + r) ** 2) { hit = { p: V(_o.x, _o.y, _o.z), z: c.z }; break; } } an.a.copy(a); an.b.copy(b); return hit; }
  // muerto: cae, queda un rato y se hunde
  fin(dt) { const m0 = this.muerto; this.muerto += dt; if (this.trapo.on && this.trapo.update(dt)) this.pos.copy(this.per.root.position); if (this.hunde) { this.per.root.position.y -= dt * .12; this.hunde -= dt; if (this.hunde <= 0) { this.hunde = 0; this.sacar(); } } return m0; }
  poner() { const r = this.per.root; r.position.copy(this.pos); r.rotation.y = this.yaw; }
}
export const alLado = (yaw, s) => [Math.cos(yaw) * s, -Math.sin(yaw) * s];
const _a = V(), _b = V(), _d = V(), _e = V(), _o = {}, _r = {};
void smooth;
