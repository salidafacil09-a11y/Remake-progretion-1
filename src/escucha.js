// Modo escucha: mientras se mantiene, la imagen se apaga, el sonido del ambiente baja y lo que hace ruido se ve a través de las
// paredes: siluetas blancas de los cuerpos y ondas donde sonó algo
import * as T from 'three';
import { damp, smooth } from './util.js';
const R = 30, NO = 10;
export class Escucha {
  constructor(J) {
    this.J = J; this.k = 0; this.mat = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { op: { value: 0 }, uT: { value: 0 } }, vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN, vP; void main() {\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n vec4 p = modelViewMatrix * vec4( transformed, 1. ); vP = p.xyz; vN = normalize( normalMatrix * objectNormal ); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float op, uT; varying vec3 vN, vP; void main() { float f = 1. - abs( dot( normalize( vN ), normalize( vP ) ) ); float a = .32 + .84 * pow( f, 1.5 ); a *= .82 + .18 * sin( uT * 5. ); gl_FragColor = vec4( vec3( 1.5 ), a * op ); }' });
    this.sil = []; this.on = new Map(); const g = new T.RingGeometry(.90, 1, 48); g.rotateX(-Math.PI / 2); this.O = Array.from({ length: NO }, () => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide })); m.visible = false; m.renderOrder = 21; J.scene.add(m); return { m, t: 9, d: 1.2, r: 3, r0: 0 }; }); this.i = 0; this.tL = 2; this.filtro = '';
  }
  // cuerpos que se pueden escuchar: { grupo, activo() }
  cuerpo(grupo, activo) { const L = []; grupo.traverse((m) => { if (m.isMesh && !m.noSil) { const s = m.isSkinnedMesh ? new T.SkinnedMesh(m.geometry, this.mat) : new T.Mesh(m.geometry, this.mat); if (m.isSkinnedMesh) s.bind(m.skeleton, m.bindMatrix); s.renderOrder = 20; s.frustumCulled = false; s.visible = false; L.push([m, s]); } }); for (const [m, s] of L) m.add(s); this.sil.push({ grupo, activo, L: L.map((q) => q[1]) }); }
  // algo sonó: guarda la onda (se ve sólo si estás escuchando)
  ruido(p, r) { const o = this.O[this.i++ % NO]; o.m.position.copy(p); o.m.position.y += .05; o.t = 0; o.r = Math.min(9, r * .42); o.d = .9 + r * .03; }
  update(dt, j) {
    const J = this.J, on = j.escucha; this.k = damp(this.k, on ? 1 : 0, on ? 6 : 9, dt); if (!on && this.k < .01) this.k = 0; const k = this.k, u = this.mat.uniforms; u.op.value = k; u.uT.value += dt; J.cam.escK = k; for (const s of this.sil) { const v = k > .02 && s.activo() && Math.hypot(s.grupo.position.x - j.pos.x, s.grupo.position.z - j.pos.z) < R; for (const m of s.L) m.visible = v; if (v && on) { s.t = (s.t || .4) - dt; if (s.t <= 0) { s.t = 1.5; this.ruido(s.grupo.position, 7); } } }
    for (const o of this.O) { o.t += dt; const q = o.t / o.d, v = q < 1 && k > .02; o.m.visible = v; if (v) { const e = 1 - (1 - q) * (1 - q); o.m.scale.setScalar(.15 + o.r * e); o.m.material.opacity = (1 - q) * .75 * k; } }
    // la lata que cuelga del galpón suena con el viento
    this.tL -= dt; if (this.tL <= 0) { this.tL = 3.2 + Math.random() * 4; const L = J.mundo.latas; if (L) { L.golpe(); if (!(J.son.sil > .4)) { J.son.sonar('lata', .55 + .5 * k, 1, L.p, .4); this.ruido(L.p, 9); } } }
    const f = k > .01 ? `grayscale(${Math.round(k * 88)}%) brightness(${Math.round(100 - k * 36)}%)` : ''; if (f !== this.filtro) { this.filtro = f; J.renderer.domElement.style.filter = f; } J.son.apagar(k); document.body.classList.toggle('escucha', on);
  }
}
