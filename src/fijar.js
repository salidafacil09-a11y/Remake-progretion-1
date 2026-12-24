// Fijar a un enemigo. Se prende y se apaga con un botón, cuando el jugador quiere: el juego nunca fija a nadie por su cuenta.
//   fijado          la cámara lo sigue y el personaje camina de frente a él; corriendo se mira para donde se corre
//   apuntar         con un arma de fuego (o al apuntar algo para tirar) se suelta y la mira arranca sobre el enemigo. Para volver a fijar,
//                   el botón otra vez
//   otro blanco     arrastrar la cámara de golpe para un costado pasa al que esté de ese lado
//   se suelta solo  si se muere, si se va lejos o si hace rato que hay una pared en el medio
import * as T from 'three';
import { B } from './esqueleto.js';
import { angDiff, clamp } from './util.js';
const LEJOS = 22, BUSCA = 18, _p = new T.Vector3(), _d = new T.Vector3(), _o = new T.Vector3(), _r = {};
export class Fijar {
  constructor(J) { this.J = J; this.q = null; this.ac = this.esp = this.tap = this.tL = 0; this.e = document.querySelector('#fija'); this.on = false; }
  // a qué parte se le mira: el pecho
  punto(q, out = _p) { const H = q.per && q.per.H; return H ? out.setFromMatrixPosition(H[B.chest].matrixWorld) : out.set(q.pos.x, q.pos.y + (q.alto || 1.35) * .92, q.pos.z); }
  vale(q) { return q.on && q.est !== 'muere' && q.est !== 'despide'; }
  ve(q) { const J = this.J, j = J.jug; _o.set(j.pos.x, j.pos.y + 1.5, j.pos.z); _d.subVectors(this.punto(q), _o); const l = _d.length(); if (l < .8) return true; J.mundo.fis.rayo(_o, _d.multiplyScalar(1 / l), l - .35, 0, false, _r); return !_r.hit || _r.box && _r.box.mat === 'maniqui'; }
  // el que esté más cerca del centro de la pantalla. lado: 1 o -1, solo los que están para ese costado del que ya tiene
  busca(lado = 0) {
    const J = this.J, j = J.jug, y0 = lado && this.q ? Math.atan2(this.q.pos.x - j.pos.x, this.q.pos.z - j.pos.z) : J.cam.yaw; let b = null, m = 1e9; for (const q of J.blancos) { if (q === this.q || !this.vale(q)) continue; const x = q.pos.x - j.pos.x, z = q.pos.z - j.pos.z, d = Math.hypot(x, z); if (d > BUSCA) continue; const a = angDiff(Math.atan2(x, z), y0); if (lado ? a * -lado < .04 : Math.abs(a) > 1.25 && d > 2.5) continue; const s = Math.abs(a) * 5 + d * .45; if (s < m && this.ve(q)) { m = s; b = q; } } return b;
  }
  toca() {
    const J = this.J, j = J.jug; if (this.q) { this.suelta(); return; } if (j.muerto || J.mue.abierto) return; if (j.apu || j.apT) { j.soltarMira(); j.sacada = true; J.ent.E.apuntar = false; } const b = this.busca(); if (b) this.pone(b); else { J.cam.ty = j.yaw; J.cam.tp = -.08; J.son.tocar('ui'); }
  }
  pone(q) { this.q = q; this.ac = this.tap = 0; this.esp = .3; this.J.ui.boton('fijar', true); this.J.son.tocar('equipar'); if (this.J.op.vibra && navigator.vibrate) navigator.vibrate(12); }
  suelta() { if (!this.q) return; this.q = null; this.J.ui.boton('fijar', false); this.J.cam.tMan = 0; }
  arrastre(dx) { this.ac += dx; if (this.esp > 0 || Math.abs(this.ac) < .26) return; const b = this.busca(Math.sign(this.ac)); this.ac = 0; this.esp = .45; if (b) this.pone(b); }
  update(dt) {
    const J = this.J, j = J.jug, q = this.q; this.ac *= Math.exp(-dt * 5); if (this.esp > 0) this.esp -= dt; if (!q) return; if (!this.vale(q) || j.muerto) { this.suelta(); return; } const x = q.pos.x - j.pos.x, z = q.pos.z - j.pos.z, d = Math.hypot(x, z); if (d > LEJOS) { this.suelta(); return; }
    // al levantar el arma se suelta, con la mira ya puesta sobre él
    if (j.apu || j.apT) { const c = J.cam, la = J.op.hombro === 'izq' ? -1 : 1, p = this.punto(q); c.ty = Math.atan2(x, z) + la * Math.asin(clamp(.43 / Math.max(d, .9), 0, .5)); c.tp = clamp(Math.atan2(p.y - j.pos.y - 1.53, Math.max(d, .8)), -.8, .8); this.suelta(); return; }
    this.tL -= dt; if (this.tL <= 0) { this.tL = .25; this.tap = j.cine || this.ve(q) ? 0 : this.tap + .25; if (this.tap > 4) this.suelta(); }
  }
  // la marca sobre el pecho
  marcar() {
    const q = this.q, j = this.J.jug; let on = false; if (q && !j.cine && !(q.c && q.c.vis < .3)) { this.punto(q).project(this.J.camera); if (_p.z < 1) { on = true; this.e.style.transform = `translate3d(${((_p.x * .5 + .5) * innerWidth).toFixed(1)}px,${((-_p.y * .5 + .5) * innerHeight).toFixed(1)}px,0)`; } } if (on !== this.on) { this.on = on; this.e.classList.toggle('on', on); }
  }
}
