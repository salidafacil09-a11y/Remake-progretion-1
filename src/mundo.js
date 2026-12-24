// Arma el mapa del modo libre: suelo, muros, vegetación y cielo
import * as T from 'three';
import { crearCielo } from './atmosfera.js';
import { alt, crearTerreno, SENDA, tierraPiso } from './terreno.js';
import { crearMuebles } from './muebles.js';
import { crearPasto } from './pasto.js';
import { crearMuros, segmentos } from './muros.js';
import { crearArboles, crearPlantas } from './arboles.js';
import { ruidoTex, U } from './viento.js';
import { Fisica } from './fisica.js';
import { clamp, fbm2, smooth } from './util.js';
const sg = (px, pz, a, b, c, d) => { const ux = c - a, uz = d - b, t = clamp(((px - a) * ux + (pz - b) * uz) / (ux * ux + uz * uz || 1), 0, 1); return Math.hypot(px - a - ux * t, pz - b - uz * t); };
export function crearMundo(scene, renderer) {
  const fis = new Fisica(alt), S = segmentos(); ruidoTex();
  const atm = crearCielo(scene); atm.update(new T.Vector3(), new T.Vector3());
  const ter = crearTerreno(scene, S), muros = crearMuros(scene, fis), pasto = crearPasto(scene);
  const libre = (x, z) => { let w = 99, d = 99; for (const s of S) w = Math.min(w, sg(x, z, s[0], s[1], s[2], s[3]) - s[4]); for (const s of SENDA) d = Math.min(d, sg(x, z, ...s)); const n = fbm2(x * .35, z * .35, 4); return { muro: w, tierra: Math.max(tierraPiso(x, z), 1 - smooth(.5, 1.9, d + n * 1.5), 1 - smooth(3.0, 5.6, Math.hypot(x, z) + n * 3.2)) }; };
  const arb = crearArboles(scene, renderer, atm), pl = crearPlantas(scene, libre);
  const mue = crearMuebles(scene, fis);
  // lugares que visita la medición automática (la derecha es hacia +x, entrando por el portón)
  const zonas = [['Portón', 0, 17], ['Inicio', 0, 9.5], ['Pasto alto', 11, 12], ['Esquina derecha del portón', 16.5, 16], ['Muro derecho', 17, 4], ['Ruina derecha', 10.2, -1.8], ['Esquina derecha del fondo', 16.5, -16.5], ['Fondo', 2, -16], ['Esquina izquierda del fondo', -16.5, -16.5], ['Ruina izquierda', -8.6, -8.2], ['Centro', 0, -1], ['Frente del galpón', -4.4, 2.3], ['Adentro del galpón', -8.4, 2.2], ['Muro izquierdo', -16.5, 3], ['Esquina izquierda del portón', -16.5, 15.5]];
  return { zonas, lim: 19.4, fis, atm, ter, muros, pasto, arb, pl, alt, muebles: mue, apoyos: mue.apoyos, latas: mue.latas,
    calidad(q) { atm.calidad(q); pasto.calidad(q); muros.calidad(q); pl.grupo.visible = q.plantas; },
    update(dt, cam, foco) { U.uT.value = (U.uT.value + dt) % 3600; atm.update(cam.position, foco); pasto.update(cam.position); arb.update(cam); mue.latas.mover(Math.min(dt, .05), U.uT.value); } };
}
