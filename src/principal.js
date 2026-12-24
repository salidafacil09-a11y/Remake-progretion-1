// NONE REMAIN — remake. Arranque y bucle principal
import * as T from 'three';
import { cargar, TEX, PERSONAJES } from './arte.js';
import { crearMundo } from './mundo.js';
import { Jugador } from './jugador.js';
import { Objetos } from './objetos.js';
import { buscar } from './trepar.js';
import { sujetar, soltar, derribar } from './sujeto.js';
import { Armario } from './armario.js';
import { Escucha } from './escucha.js';
import { setEnv, ARMAS } from './armas.js';
import { icono } from './iconos.js';
import { MAT } from './modelos.js';
import { Camara } from './camara.js';
import { Entrada } from './entrada.js';
import { Interfaz, OPDEF } from './interfaz.js';
import { Fijar } from './fijar.js';
import { Acomodar } from './acomodar.js';
import { Cajas, Maniqui, Golpes } from './combate.js';
import { Efectos } from './efectos.js';
import { Depura } from './depura.js';
import { Sonido } from './sonido.js';
import { Medidor } from './medidor.js';
import { Enemigos } from './enemigos.js';
import { NIVEL, Ritmo } from './calidad.js';
const KEY = 'noneremain.remake';
const J = { estado: 'carga', op: { ...OPDEF }, TEX, lento: 1, info: [0, 0], alturaPx: 720, tFreno: 0, reloj: 0, accion: null, flechaExp: false, blancos: [], cuadro: 0, nDib: 0, tras: [], inmortal: false };
try { Object.assign(J.op, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* sin guardado */ }
// reserva sin fin: solo existe en el modo libre
Object.defineProperty(J, 'infi', { get: () => J.modo === 'libre' && J.op.infinitas !== false });
const tactil = matchMedia('(pointer: coarse)').matches; if (!NIVEL[J.op.calidad]) J.op.calidad = tactil ? 'media' : 'alta'; if (typeof J.op.res !== 'number' && J.op.res !== 'nativa') J.op.res = 'auto'; delete J.op.resAuto; if (!PERSONAJES[J.op.personaje]) J.op.personaje = 'diarco';
J.freno = (t) => { J.tFreno = Math.max(J.tFreno, t); };
J.poner = (k, v) => { J.op[k] = v; try { localStorage.setItem(KEY, JSON.stringify(J.op)); } catch (e) { /* nada */ } J.aplicar(k); };
J.aplicar = (k) => { const o = J.op; if (!k || k === 'calidad') { J.mundo.calidad(NIVEL[o.calidad]); J.ritmo.reinicia(); } if (k === 'fps' || k === 'res') J.ritmo.reinicia(); if (!k || k === 'calidad' || k === 'res') J.ritmo.aplicar(); if (!k || k === 'volumen') J.son.volumen(o.volumen); if (!k || k === 'opaco') document.documentElement.style.setProperty('--op', o.opaco); if (k === 'personaje') J.jug.personaje(o.personaje); if (J.aco && (!k || k === 'fondoB' || k === 'fondoM' || k === 'opaco')) J.aco.aplicar(); };
// el cuerpo vivo más cercano (con preferencia por el que está hacia donde se mira)
J.blanco = (p, r) => { const e = J.enem.cerca(p, r, J.cam.yaw), m = J.man.on && Math.hypot(J.man.pos.x - p.x, J.man.pos.z - p.z) < r ? J.man : null; if (e && m) return Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < Math.hypot(m.pos.x - p.x, m.pos.z - p.z) ? e.pos : m.pos; return (e || m || {}).pos || null; };
// algo hizo ruido: se ve en el modo escucha y los infectados van a ver qué fue
J.ruido = (p, r) => { J.esc.ruido(p, r); J.enem.oir(p, r); };
// te agarraron: se vuelve al inicio y ellos se calman
J.revivir = () => { J.jug.revivir(); J.reubicar(); J.enem.calmar(); };
J.explosion = (p) => { J.fx.explosion(p); J.son.tocar('explosion'); J.cam.golpe(1); J.ruido(p, 40); J.enem.explosion(p); { const j = J.jug, dx = j.pos.x - p.x, dz = j.pos.z - p.z, d = Math.hypot(dx, dz); if (d < 3.6) j.herir({ d: Math.round(90 * (1 - d / 3.8)), dir: new T.Vector3(dx / (d || 1), .2, dz / (d || 1)), f: 7 * (1 - d / 4), p: new T.Vector3(j.pos.x, j.pos.y + 1, j.pos.z), z: 'explosión' }); } if (J.man.on) { const dx = J.man.pos.x - p.x, dz = J.man.pos.z - p.z, d = Math.hypot(dx, dz); if (d < 4.5) { J.man.pegar(_v.set(dx / (d || 1), 0, dz / (d || 1)), 9 * (1 - d / 5)); J.ui.marca(false); J.hit.log('maniquí', 'explosión', Math.round(180 * (1 - d / 4.6))); } } };
// lo que se puede hacer acá con el botón de usar
J.mirar = () => { const j = J.jug; if (j.muerto || j.ocupado || j.esq || j.golpe || !j.suelo || J.mue.abierto) return null; const o = J.obj.cerca(j); if (o && !(j.inv[o.tipo] >= 4)) return { o, texto: o.tipo === 'piedra' ? 'Piedra' : 'Botella' }; const m = J.mue.cerca(j); return m ? { m, texto: m.baul ? 'Municiones' : m.nombre } : null; };
J.usar = () => { const a = J.accion; if (!a) return; if (a.o) J.jug.recoger(a.o); else J.mue.usar(a.m); J.accion = null; };
J.prueba = (p) => { let on; if (p === 'ene') { J.ui.enem.abrir(); return; } if (p === 'hit') { on = !J.dep.on; J.dep.poner(on); } else if (p === 'man') { on = !J.man.on; if (on) { const j = J.jug, y = J.cam.yaw; let d = 2.6; const r = J.mundo.fis.rayo({ x: j.pos.x, y: j.pos.y + .9, z: j.pos.z }, { x: Math.sin(y), y: 0, z: Math.cos(y) }, d + .5, .3, false); if (r.hit) d = Math.max(.9, r.t - .5); J.man.poner(true, j.pos.x + Math.sin(y) * d, j.pos.z + Math.cos(y) * d); } else J.man.poner(false); } else if (p === 'bal') { on = !J.op.infinitas; J.poner('infinitas', on); J.ui.aviso(on ? 'Balas infinitas: se recarga, pero nunca se acaban' : 'Balas contadas'); } else { on = J.lento === 1; J.lento = on ? .22 : 1; } J.ui.prueba(p, on); J.son.tocar('ui'); };
J.reubicar = () => { const j = J.jug; if (j.muerto) j.revivir(); if (J.mue && J.mue.abierto) J.mue.cerrar(true); j.trepa = j.toma = j.tira = j.suj = j.rem = null; if (j.colgada) j.descolgar(); j.agachado = false; j.pos.set(0, J.mundo.alt(0, 9), 9); j.vel.x = j.vel.z = j.vy = 0; j.suelo = true; if (j.esq) j.finEsquive(); if (J.fij) J.fij.suelta(); j.golpe = null; j.yaw = J.cam.ty = J.cam.yaw = Math.PI; J.cam.tp = J.cam.pitch = -.06; J.cam.ok = false; j.an.pie.ok = false; };
const completa = () => { const el = document.documentElement; if (tactil && el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); };
J.jugar = () => { J.modo = 'libre'; J.ui.prueba('bal', J.infi); J.reubicar(); J.seguir(); J.ui.aviso('Las armas están en el galpón de la izquierda'); completa(); };
J.seguir = () => { J.son.iniciar(); J.son.tocar('ok'); J.ui.cerrar(); J.estado = 'juego'; document.body.classList.add('juego'); if (J.ent.usa === 'teclado' || !tactil) { const p = J.renderer.domElement.requestPointerLock && J.renderer.domElement.requestPointerLock(); p && p.catch && p.catch(() => {}); } };
// medición automática del rendimiento (menú de inicio)
J.medir = () => { J.enem.borrar(); if (J.ui.enem.on) J.ui.enem.abrir(false); J.reubicar(); J.seguir(); completa(); J.med.empezar(); };
J.pausar = () => { if (J.estado !== 'juego') return; if (J.med.on) { J.med.cortar(); return; } if (J.mue.abierto) J.mue.cerrar(true); J.ui.hud.cerrar(); J.estado = 'pausa'; document.exitPointerLock && document.exitPointerLock(); document.body.classList.remove('juego'); document.body.classList.add('pausa'); J.ui.abrir('pausa'); J.son.tocar('ui'); };
J.salir = () => { J.enem.borrar(); if (J.ui.enem.on) J.ui.enem.abrir(false); J.estado = 'menu'; document.body.classList.remove('pausa', 'juego'); J.reubicar(); J.ui.abrir('inicio'); };
// Antes de empezar se dibuja una vez TODO lo que existe, también lo escondido (balas, agujeros, cuerda del arco, rayos X...). Si no, el
// teléfono arma cada shader la primera vez que aparece y el juego se congela justo cuando apuntás o disparás
async function calentar(r) {
  const g = new T.Group(), c = J.camera, p = new T.PlaneGeometry(.02, .02), v = new T.Vector3(0, 0, -1).applyQuaternion(c.quaternion).add(c.position), l = new T.BufferGeometry().setFromPoints([v, v.clone().addScalar(.01)]); g.add(new T.Line(l, MAT('cuerda'))); for (const m of [J.fx.am, MAT('metal'), MAT('madera')]) { const o = new T.Mesh(p, m); o.position.copy(v); o.quaternion.copy(c.quaternion); o.castShadow = o.receiveShadow = true; g.add(o); } J.scene.add(g);
  const V = []; J.scene.traverse((o) => { if (o === g || o.parent === g || !(o.isMesh || o.isLine || o.isPoints || o.isSprite || o.isGroup)) return; V.push([o, o.visible, o.count, o.frustumCulled]); o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh && !o.count) o.count = 1; });
  await r.compileAsync(J.scene, c).catch(() => {}); const s = r.getPixelRatio(); r.setPixelRatio(.1); J.fx.fo.intensity = .01; J.dibujar(); J.fx.fo.intensity = 0;
  // el cuerpo translúcido (cámara pegada a una pared) es otro shader: también se arma ahora
  { const q = J.jug.per.mesh.material; for (const k of [true, false]) { q.alphaHash = k; q.needsUpdate = true; J.dibujar(); } }
  for (const [o, a, n, f] of V) { o.visible = a; o.frustumCulled = f; if (n !== undefined) o.count = n; } J.scene.remove(g); J.calor = g; J.mundo.atm.sun.shadow.needsUpdate = true; r.setPixelRatio(s); J.dibujar();
}
let ant = 0, tm = 0;
// el menú muestra el mapa de fondo con una cámara que pasea despacio
function menuCam(dt) { tm += dt; const a = Math.PI + .42 + Math.sin(tm * .05) * .30, j = J.jug, c = J.camera; c.position.set(j.pos.x + 1.15 + Math.sin(tm * .07) * .25, J.mundo.alt(1, 11.6) + 1.32 + Math.sin(tm * .09) * .10, j.pos.z + 3.1); c.lookAt(c.position.x + Math.sin(a) * 5, c.position.y + .42, c.position.z + Math.cos(a) * 5); if (c.fov !== 52) { c.fov = 52; c.updateProjectionMatrix(); } c.updateMatrixWorld(); J.cam.pos.copy(c.position); J.cam.s.f.set(52); }
const nada = { mx: 0, my: 0, cx: 0, cy: 0 };
J.paso = (dt) => {
  let E = J.ent.leer(dt); const jug = J.jug; if (J.med.on) { if (E.pausa) { J.med.cortar(); return; } E = J.med.mover(dt); } if (E.pausa && !(J.mue && J.mue.abierto)) { if (J.estado === 'juego') J.pausar(); else if (J.estado === 'pausa') J.ui.volver(); }
  if (J.estado === 'juego') {
    if (E.hit) J.prueba('hit'); if (E.ene) J.prueba('ene'); if (J.mue.abierto) { J.mue.entrada(E, dt); Object.assign(E, nada, { atacar: false, atacarM: false, esquivar: false, saltar: false, agachar: false, x2: false, recargar: false, apuntar: false, correr: false, escuchar: false, usar: false, fijar: false }); } else { if (E.fijar) J.fij.toca(); if (E.ran && jug.idDe(E.ran)) jug.elegir(E.ran); if (E.sig || E.ant) jug.rueda(E.sig ? 1 : -1); if (E.usar) J.usar(); }
    J.cam.girar(E.cx, E.cy); let d = dt * J.lento; if (J.tFreno > 0) { J.tFreno -= dt; d *= .06; } J.sim(d, E, dt);
  } else if (J.estado === 'menu') { jug.update(dt, nada, _cm); J.cajas.update(); menuCam(dt); J.fx.update(dt, J.camera); J.mundo.update(dt, J.camera, jug.pos); }
};
J.sim = (d, E, dt) => { const j = J.jug; J.reloj += d; J.cuadro++;
  // el cuerpo y la hoja se calculan siempre a 60 pasos por segundo: a 20 o a 60 FPS un golpe llega igual de lejos
  const n = Math.max(1, Math.min(4, Math.ceil(d * 60 - .25))); for (let i = 0; i < n; i++) { j.update(d / n, i ? { ...E, atacar: false, esquivar: false, saltar: false, agachar: false, x2: false, recargar: false } : E, J.cam); J.man.update(d / n); J.hit.update(d / n); J.obj.update(d / n, j); } J.cajas.update(); J.enem.update(d); J.fij.update(dt ?? d); if (!J.mue.abierto) J.cam.update(dt ?? d, j); J.fij.marcar(); J.mue.update(dt ?? d); J.obj.parabola(j, J.cam); J.tAc = (J.tAc || 0) - (dt ?? d); if (J.tAc <= 0) { J.tAc = .08; J.accion = J.mirar(); } J.esc.update(dt ?? d, j); if (j.apu && j.objArma) { const m = J.hit.puntoMira(J.cam), b = _b.copy(j.A.boca).applyMatrix4(j.objArma.matrixWorld), v = _v.subVectors(m, b), l = v.length(); const r = J.mundo.fis.rayo(b, v.multiplyScalar(1 / l), l, 0, false, J._r || (J._r = {})); J.tapado = r.hit && r.t < l - .25; } J.fx.update(d, J.camera); J.dep.update(d); J.mundo.update(d, J.camera, j.pos); J.ui.update(dt ?? d); J.son.update(d); };
const _b = new T.Vector3(), _v = new T.Vector3(), _cm = { yaw: Math.PI + .3, pitch: 0, pos: new T.Vector3(0, 1, 12), dir: new T.Vector3(0, 0, -1) };
// J.tras: lo que necesita la imagen ya terminada (la distorsión del Purificador)
J.dibujar = () => { const r = J.renderer; r.info.reset(); J.nDib++; r.render(J.scene, J.camera); for (const f of J.tras) f(r, J.camera); J.info[0] = r.info.render.calls; J.info[1] = r.info.render.triangles; };
function bucle(t) { requestAnimationFrame(bucle); if (J.quieto) return; J.ritmo.pantalla(t); if (!J.ritmo.toca(t)) return; let dt = (t - ant) / 1000; ant = t; if (dt <= 0) return; const real = dt; if (dt < .5) J.ritmo.medir(dt); dt = Math.min(dt, .05); J.ritmo.antes(); const a = performance.now(); J.paso(dt); const b = performance.now(); J.dibujar(); J.ritmo.despues(); if (J.med.on) J.med.cuadro(real, b - a, performance.now() - b); }
(async () => {
  const r = J.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: false }); r.info.autoReset = false; document.getElementById('lienzo').appendChild(r.domElement); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.28; J.scene = new T.Scene(); J.din = new T.Group(); J.scene.add(J.din); J.camera = new T.PerspectiveCamera(60, innerWidth / innerHeight, .07, 900); J.ritmo = new Ritmo(J); r.setSize(innerWidth, innerHeight);
  const hilo = document.querySelector('.hilo i'); await cargar(Math.min(tactil ? 4 : 8, r.capabilities.getMaxAnisotropy()), (k) => { hilo.style.width = k * 70 + '%'; }); await new Promise((q) => setTimeout(q, 20));
  J.mundo = crearMundo(J.scene, r); J.mundo.atm.enganchar(r, J.scene, J.din); hilo.style.width = '88%'; await new Promise((q) => setTimeout(q, 20));
  { const pm = new T.PMREMGenerator(r), s = new T.Scene(), d = new T.Mesh(J.mundo.atm.dome.geometry, new T.MeshBasicMaterial({ map: TEX.cielo, side: T.DoubleSide })), g = new T.Mesh(new T.SphereGeometry(600, 24, 8, 0, 6.2832, Math.PI / 2, Math.PI / 2), new T.MeshBasicMaterial({ color: 0x5c6b34, side: T.DoubleSide })); s.add(d, g); setEnv(pm.fromScene(s, 0, .1, 2000).texture); pm.dispose(); }
  J.son = new Sonido(J); J.fx = new Efectos(J); J.cajas = new Cajas(); J.obj = null; J.ui = new Interfaz(J); J.man = new Maniqui(J); J.hit = new Golpes(J); J.fij = new Fijar(J); J.cam = new Camara(J); J.ent = new Entrada(J); J.aco = new Acomodar(J); J.jug = new Jugador(J, J.op.personaje); J.dep = new Depura(J); J.obj = new Objetos(J); J.mue = new Armario(J); J.med = new Medidor(J); J.esc = new Escucha(J); J.esc.cuerpo(J.man.g, () => J.man.on); J.enem = new Enemigos(J); J.mue.sinc(); J.cajas.jugador(J.jug); J.ui.teclas(); J.ui.modo(tactil ? 'tactil' : 'teclado');
  J.aplicar(); const tam = () => { J.camera.aspect = innerWidth / innerHeight; J.camera.updateProjectionMatrix(); J.mundo.arb.update(J.camera); J.ritmo.aplicar(); }; addEventListener('resize', tam); tam(); document.addEventListener('visibilitychange', () => { if (document.hidden) J.pausar(); J.son.dormir(document.hidden); });
  J.salir(); J.paso(.016); await calentar(r); hilo.style.width = '100%'; document.body.classList.remove('cargando'); requestAnimationFrame((t) => { ant = t; bucle(t); }); try { J.son.iniciar(); } catch (e) { /* algunos navegadores esperan el primer toque */ } /* los sonidos se arman durante el menú; empiezan a oírse con el primer toque */ window.J = J; J.T = T; J.buscar = buscar; J.suj = { sujetar, soltar, derribar }; J.icono = icono; J.idsArmas = Object.keys(ARMAS).filter((k) => k !== 'manos');
})().catch((e) => { document.querySelector('#carga').innerHTML = '<p style="max-width:80vw;padding:20px">No se pudo iniciar el juego.<br><br>' + String(e && e.message || e) + '</p>'; console.error(e && e.stack || e); });
