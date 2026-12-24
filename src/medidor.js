// Medición automática: el personaje recorre solo todo el mapa, el juego anota cuánto tarda cada cuadro y dónde, y al final arma un
// informe: qué lugares rinden mejor y peor, qué es lo que más pesa en el peor, tirones, calentamiento y qué conviene hacer.
//   recorrido   corre de zona en zona (camino buscado sobre las mismas cajas de choque) y en cada una da una vuelta completa
//   barrido     en cada zona mide ocho rumbos esperando a que la placa termine: eso es el costo real, sin el límite de la pantalla
//   acciones    disparar, fuego, explosión, golpes, cambio de armas y escucha
//   piezas      en el peor lugar apaga una cosa por vez para saber cuánto cuesta cada una
//   calidades   y ahí mismo prueba los cuatro niveles, para decir cuál conviene
import { angDiff, clamp } from './util.js';
import { NIVEL } from './calidad.js';
import { Camino } from './camino.js';
const $ = (s) => document.querySelector(s), KEY = 'noneremain.medicion', TAU = Math.PI * 2, RUM = ['el portón', 'el portón y la derecha', 'la derecha', 'el fondo y la derecha', 'el fondo', 'el fondo y la izquierda', 'la izquierda', 'el portón y la izquierda'], mi = (s) => s[0].toLowerCase() + s.slice(1);
const med = (L) => { const s = L.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; }, prom = (L) => (L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0), pct = (L, q) => { const s = L.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; }, n1 = (v) => v.toFixed(1).replace('.', ','), n0 = (v) => String(Math.round(v)), y = (L) => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1]);
export class Medidor {
  constructor(J) { this.J = J; this.on = false; this.R = null; try { this.R = JSON.parse(localStorage.getItem(KEY) || 'null'); if (this.R && this.R.v !== 2) this.R = null; } catch (e) { /* sin guardado */ } const b = $('#medi button'); b.addEventListener('click', (e) => { e.stopPropagation(); this.cortar(); }); b.addEventListener('pointerdown', (e) => e.stopPropagation()); }
  // ---------- arranque y cierre ----------
  empezar() {
    const J = this.J, j = J.jug; this.g0 = { inv: { ...j.inv }, carg: { ...j.carg }, res: { ...j.res }, man: J.man.on }; if (J.man.on) J.man.poner(false); if (J.dep.on) J.dep.poner(false); J.lento = 1; J.ritmo.reinicia(); J.ritmo.fijo = true; J.ritmo.pide = true; J.ritmo.aplicar();
    this.on = true; this.S = []; this.Z = J.mundo.zonas.map(([n, x, z]) => ({ n, x, z, dt: [], sin: [], gpu: [] })); this.A = []; this.T = []; this.zona = this.Z[0]; this.acto = null; this.salta = 40; this.me = 0; this.pend = null; this.E = {}; this.t0 = performance.now(); this.hecho = 0; this.cam = null; this.piezas = null; this.gv = J.ritmo.nGpu; this.cpu = [[], []];
    this.eq = { gpu: this.placa(), w: innerWidth, h: innerHeight, d: window.devicePixelRatio || 1, nuc: navigator.hardwareConcurrency || 0, ram: navigator.deviceMemory || 0, mod: '' }; const u = navigator.userAgentData; if (u && u.getHighEntropyValues) u.getHighEntropyValues(['model', 'platformVersion']).then((v) => { this.eq.mod = [v.model, u.platform, v.platformVersion].filter(Boolean).join(' '); }).catch(() => {}); if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { this.vela = w; if (!this.on) w.release(); }).catch(() => {});
    document.body.classList.add('midiendo'); this.guia = this.guion(); this.guia.next(0);
  }
  placa() { const gl = this.J.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 90); }
  soltar() { const J = this.J, j = J.jug, g = this.g0; this.on = false; this.pend = null; this.prende(); J.ritmo.fijo = J.ritmo.pide = false; J.ritmo.reinicia(); J.ritmo.aplicar(); if (this.vela) { this.vela.release(); this.vela = null; } document.body.classList.remove('midiendo'); j.mud = null; Object.assign(j.inv, g.inv); Object.assign(j.carg, g.carg); Object.assign(j.res, g.res); j.ran = 'manos'; j.prev = 'cuerpo'; j.esp.clave = ''; j.equipar('manos', true); if (g.man) J.man.poner(true, J.man.pos.x, J.man.pos.z); }
  cortar() { if (!this.on) return; this.soltar(); this.J.salir(); this.J.ui.ir('medir'); }
  terminar() { this.cerrar(); this.soltar(); this.J.salir(); this.J.ui.ir('informe'); this.J.son.tocar('ok'); }
  // ---------- cada cuadro ----------
  // antes de simular: qué haría el jugador
  mover(dt) { const E = this.E = { mx: 0, my: 0, cx: 0, cy: 0, apuntar: false, correr: false, atacarM: false, escuchar: false, ran: null }; const r = this.guia.next(dt); if (r.done) this.fin = true; const u = $('#medi b'), v = $('#medi i'), k = clamp(this.hecho, 0, 1); if (this.txt !== this.tv) { this.tv = this.txt; u.textContent = this.txt; } v.style.transform = `scaleX(${k.toFixed(3)})`; this.td = (this.td || 0) - dt; if (this.td <= 0) { this.td = .3; $('#medi small').textContent = `${n0(this.J.ritmo.fps)} FPS${this.J.ritmo.detalle()}`; } return E; }
  // después de dibujar: anota. dt es el tiempo real entre cuadros
  cuadro(dt, paso, dib) {
    if (this.pend) { const f = this.pend; this.pend = null; f(); this.salta = 3; return; } if (this.fin) { this.fin = false; this.terminar(); return; } if (this.salta > 0) { this.salta--; return; } const j = this.J.jug, ms = dt * 1000; if (dt > 1) return;
    let z = this.zona, m = 1e9; for (const q of this.Z) { const d = (q.x - j.pos.x) ** 2 + (q.z - j.pos.z) ** 2; if (d < m) { m = d; z = q; } } this.zona = z; const a = this.acto; (a || z).dt.push(ms); this.cpu[0].push(paso); this.cpu[1].push(dib); if (!a && this.S.length < 9000) this.S.push([+j.pos.x.toFixed(1), +j.pos.z.toFixed(1), +ms.toFixed(1)]);
    if (this.J.ritmo.nGpu !== this.gv) { this.gv = this.J.ritmo.nGpu; (a || z).gpu.push(this.J.ritmo.uGpu); } const me = this.me || ms; this.me = me + (Math.min(ms, me * 2) - me) * .04; if (ms > Math.max(45, this.J.ritmo.periodo() * 2.4, me * 1.9)) this.T.push({ ms: Math.round(ms), d: a ? a.n : z.n, a: !!a, s: Math.round((performance.now() - this.t0) / 1000) });
  }
  // dibuja k cuadros seguidos y espera a que la placa termine el último
  sinc(k) { const gl = this.J.renderer.getContext(), p = this.px || (this.px = new Uint8Array(4)); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); const a = performance.now(); for (let i = 0; i < k; i++) { this.J.dibujar(); gl.flush(); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return performance.now() - a; }
  // lo que cuesta un cuadro trabajando sin parar: se comparan 1 y 1 + n cuadros, así la espera del aviso (unos 10 ms en el TCL) no se cuenta
  costo(n = 2) { const a = this.sinc(1); return Math.max(.1, (this.sinc(1 + n) - a) / n); }
  mira(a) { const J = this.J, c = J.cam; c.ty = c.yaw = a; c.tp = c.pitch = -.06; c.update(.3, J.jug); J.mundo.update(0, J.camera, J.jug.pos); }
  barrido(z, k = 'sin') { const c = this.J.cam, a0 = c.ty; z[k] = []; this.sinc(3); for (let i = 0; i < 8; i++) { this.mira(i * TAU / 8); this.J.dibujar(); z[k].push(this.costo()); } this.mira(a0); this.J.dibujar(); }
  // ---------- guion ----------
  *guion() {
    const J = this.J, j = J.jug; this.txt = 'Preparando…'; this.ca = new Camino(J.mundo.fis, J.mundo.lim); yield* this.quieto(1.6); const N = this.Z.length; let i = 0;
    for (const z of this.Z) { this.txt = `${z.n} · ${i + 1} de ${N}`; yield* this.ir(z); yield* this.vuelta(2.8); this.pend = () => this.barrido(z); yield; yield; this.hecho = ++i / N * .80; }
    this.txt = 'Acciones'; const c = this.Z.find((z) => z.centro) || this.Z[0]; yield* this.ir(c); j.municion();
    const L = [['Disparar', 2.2, (t, k) => { if (k === 0) j.elegir('corta0'); this.E.apuntar = t > .5; this.pulso(t, .22, 'atacar', .9); }], ['Lanzallamas', 2.4, (t, k) => { if (k === 0) j.dar('lanzallamas'); this.E.apuntar = true; if (t > .5) { this.E.atacarM = true; this.pulso(t, .3, 'atacar', .5); } }], ['Explosiones', 2.0, (t, k) => { if (k === 0) { j.elegir('manos'); this.nx = .3; } if (t > this.nx) { this.nx += .8; const a = J.cam.yaw; const p = j.pos.clone(); p.x += Math.sin(a) * 4; p.z += Math.cos(a) * 4; p.y += .3; J.explosion(p); } }], ['Pegar y esquivar', 2.6, (t, k) => { if (k === 0) j.elegir('cuerpo'); this.pulso(t, .45, 'atacar', .6); this.pulso(t, .9, 'esquivar', .8); this.E.my = -1; }], ['Cambiar de arma', 2.8, (t, k) => { if (k === 0) { j.dar('arco'); this.nx = .5; } if (t > this.nx) { this.nx += .55; j.rueda(1); } }], ['Modo escucha', 1.6, (t) => { this.E.escuchar = t < 1.3; }]];
    for (const [n, d, f] of L) { this.txt = 'Acciones · ' + n; const a = { n, dt: [], sin: [], gpu: [] }; this.A.push(a); this.acto = a; let t = 0, k = 0; while (t < d) { f(t, k++); this.E.cx = -.25 * (this.d || 0); this.d = yield; t += this.d; } this.pend = () => { const q = []; this.sinc(2); for (let r = 0; r < 3; r++) q.push(this.costo()); a.sin = [med(q)]; }; yield; yield; this.acto = null; this.hecho += .02; }
    j.elegir('manos'); yield* this.quieto(.8);
    // el peor lugar, mirando a donde más cuesta: se apaga una cosa por vez
    let p = null; for (const z of this.Z) z.sin.forEach((v, r) => { if (!p || v > p.v) p = { z, r, v }; }); this.txt = 'Buscando qué es lo que pesa'; this.planta(p.z.x, p.z.z); J.cam.ty = J.cam.yaw = p.r * TAU / 8; J.cam.ok = false; yield* this.quieto(.5); yield* this.desarma(p); this.hecho = .97;
    this.txt = 'Probando si se calentó'; const z = this.Z[0]; this.planta(z.x, z.z); yield* this.quieto(.6); this.pend = () => this.barrido(z, 'fin'); yield; yield; this.hecho = 1; yield* this.quieto(.2);
  }
  pulso(t, cada, que, desde) { const n = Math.floor((t - desde) / cada); if (t >= desde && n !== this['p' + que]) { this['p' + que] = n; this.E[que] = true; } }
  planta(x, z) { const j = this.J.jug; j.pos.set(x, this.J.mundo.alt(x, z), z); j.vel.x = j.vel.z = j.vy = 0; j.trepa = null; j.an.pie.ok = false; }
  *quieto(s) { let t = 0; while (t < s) t += yield; }
  *vuelta(s) { let t = 0, dt = 0; while (t < s) { this.E.cx = -TAU / s * dt; dt = yield; t += dt; } }
  *ir(z) {
    const J = this.J, j = J.jug, C = this.ca, P = C.buscar(j.pos.x, j.pos.z, z.x, z.z); if (!P) { this.planta(z.x, z.z); return; } let i = 0, dt = 1 / 60, t = 0, tq = 0, ux = j.pos.x, uz = j.pos.z;
    while (t < 14) {
      const d = Math.hypot(z.x - j.pos.x, z.z - j.pos.z); if (d < .75) return; for (let k = 0; k < 4 && i < P.length - 1; k++) { if (Math.hypot(P[i][0] - j.pos.x, P[i][1] - j.pos.z) < .5 || C.recta(j.pos.x, j.pos.z, P[i + 1][0], P[i + 1][1])) i++; else break; }
      const a = angDiff(Math.atan2(P[i][0] - j.pos.x, P[i][1] - j.pos.z), J.cam.ty), m = Math.abs(a); this.E.cx = -a * Math.min(1, dt * 6); this.E.my = m < .7 ? -1 : m < 1.5 ? -.45 : 0; this.E.correr = m < .5 && d > 1.6; dt = yield; t += dt; tq += dt;
      if (tq > 1.4) { if (Math.hypot(j.pos.x - ux, j.pos.z - uz) < .35 && m < .7) break; tq = 0; ux = j.pos.x; uz = j.pos.z; }
    }
    this.planta(z.x, z.z);
  }
  // apaga y prende partes del mapa. Lo que baja el costo al apagarla es lo que cuesta
  partes() { const w = this.J.mundo, v = (o) => [o.visible, (k) => { o.visible = k; }]; return [['Árboles', v(w.arb.grupo)], ['Pasto', v(w.pasto.grupo)], ['Flores y helechos', v(w.pl.grupo)], ['Muros y enredadera', v(w.muros.grupo)], ['Muebles y armas', v(w.muebles.grupo)], ['Suelo', v(w.ter.mesh)], ['Personaje', v(this.J.jug.per.root)], ['Sombra del personaje', [true, (k) => { w.atm.sinDin = !k; }]]]; }
  prende() { if (this.vuelve) this.vuelve(); if (this.apagada) { this.apagada(true); this.apagada = null; } }
  *desarma(p) {
    const J = this.J, R = this.piezas = { z: p.z.n, r: p.r, b: [], L: [], mitad: 0, Q: [] }, mide = () => med([this.costo(3), this.costo(3), this.costo(3)]), listo = () => { this.mira(p.r * TAU / 8); this.sinc(4); };
    // cada pieza se compara con el cuadro completo medido justo antes y justo después: la placa cambia de velocidad sola y si no engaña
    for (const [n, [antes, f]] of this.partes()) { if (!antes) continue; this.pend = () => { listo(); const a = mide(); this.apagada = f; f(false); this.J.dibujar(); const v = mide(); this.prende(); this.J.dibujar(); const b = mide(); R.b.push(a, b); R.L.push([n, Math.max(0, (a + b) / 2 - v)]); }; yield; yield; }
    this.pend = () => { const r = J.renderer, a = r.getPixelRatio(); listo(); r.setPixelRatio(a * Math.SQRT1_2); listo(); R.mitad = mide(); r.setPixelRatio(a); this.J.dibujar(); }; yield; yield; R.b = med(R.b); R.L.sort((x, z) => z[1] - x[1]);
    this.txt = 'Probando las cuatro calidades'; for (const q in NIVEL) { this.pend = () => { const r = J.renderer, a = r.getPixelRatio(), k = Math.min(window.devicePixelRatio || 1, NIVEL[q].res); this.vuelve = () => { J.mundo.calidad(NIVEL[J.op.calidad]); r.setPixelRatio(a); this.vuelve = null; }; J.mundo.calidad(NIVEL[q]); r.setPixelRatio(k); listo(); listo(); R.Q.push([q, Math.round(Math.min(innerWidth, innerHeight) * k), +mide().toFixed(1)]); this.vuelve(); listo(); }; yield; yield; }
  }
  // ---------- resultado ----------
  cerrar() {
    const J = this.J, todo = this.Z.flatMap((z) => z.dt), peor = todo.slice().sort((a, b) => b - a).slice(0, Math.max(1, Math.round(todo.length * .01))), z0 = this.Z[0], fila = (z) => ({ n: z.n, x: z.x, z: z.z, fps: z.dt.length ? 1000 / prom(z.dt) : 0, p95: pct(z.dt, .95), ms: prom(z.sin), sin: z.sin.map((v) => +v.toFixed(1)), max: Math.max(0, ...z.sin), r: z.sin.indexOf(Math.max(...z.sin)), gpu: z.gpu.length ? med(z.gpu) : 0, c: z.dt.length });
    this.R = { v: 2, f: new Date().toLocaleString('es-AR', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }), eq: this.eq, hz: J.ritmo.hz, cal: J.op.calidad, lin: J.ritmo.lineas(), lim: J.op.fps, res: J.op.res, seg: Math.round((performance.now() - this.t0) / 1000), fps: 1000 / prom(todo), bajo: 1000 / prom(peor), paso: med(this.cpu[0]), dib: med(this.cpu[1]), zonas: this.Z.map(fila), acc: this.A.map(fila), T: this.T.sort((a, b) => b.ms - a.ms), P: this.piezas, calor: z0.fin && prom(z0.sin) > 0 ? prom(z0.fin) / prom(z0.sin) - 1 : 0, S: this.S.filter((_, i) => i % Math.ceil(this.S.length / 900) === 0) };
    try { localStorage.setItem(KEY, JSON.stringify(this.R)); } catch (e) { /* nada */ }
  }
  deduce() {
    const R = this.R, Z = R.zonas.slice().sort((a, b) => b.max - a.max), cpu = R.paso + R.dib, placa = prom(R.zonas.map((z) => z.ms)), P = R.P, L = [], conv = [], obj = R.lim === 30 ? 30 : 60, bien = R.zonas.filter((z) => z.fps >= obj * .94).length / R.zonas.length, F = R.zonas.slice().sort((a, b) => a.fps - b.fps), peorms = Z[0].max;
    const tit = bien >= .99 ? `Da ${obj} FPS en todo el mapa${peorms < 750 / obj ? ', y le sobra' : ''}` : bien >= .6 ? `Da ${obj} FPS en casi todo el mapa` : `Anda a unos ${n0(R.fps)} FPS`; if (bien < .99) L.push(`Donde más afloja: ${y(F.slice(0, 3).map((z) => `${mi(z.n)} (${n0(z.fps)})`))}. Donde mejor anda: ${mi(F[F.length - 1].n)} (${n0(F[F.length - 1].fps)}).`);
    const frena = cpu > placa ? 'procesador' : 'placa'; L.push(frena === 'placa' ? `Lo que marca el paso es la placa de video: ${n1(placa)} ms por cuadro contra ${n1(cpu)} del procesador.` : `Lo que marca el paso es el procesador: ${n1(cpu)} ms por cuadro contra ${n1(placa)} de la placa.`);
    if (P && P.L.length) { const g = P.L.filter((q) => q[1] > P.b * .08).slice(0, 2); if (g.length) L.push(`Lo que más pesa en el peor lugar: ${y(g.map((q) => `${mi(q[0])} (${n1(q[1])} ms)`))}.`); }
    const t = R.T.length; L.push(t ? `${t === 1 ? 'Hubo un tirón' : `Hubo ${t} tirones; el peor`}, de ${R.T[0].ms} ms (${mi(R.T[0].d)}).` : 'No hubo tirones.'); if (R.calor > .12) L.push(`Al final rindió ${Math.round(R.calor * 100)} % peor que al principio: el teléfono se está calentando.`);
    // la calidad más alta que entra en 60 en el peor lugar (con la resolución en Auto hay un 10 % de aire); si ninguna, la más alta que entra en 40; si no, baja
    let usar = null; if (P && P.Q && P.Q.length) { const e = (m) => P.Q.filter((q) => q[2] <= m).pop(); const s = e(17.6), c = e(26); usar = (s || c || P.Q[0])[0]; conv.push(s ? `Con ${s[0]} y la resolución en Auto da para 60 FPS hasta en el peor lugar.` : c ? `Para 60 no llega con ninguna en el peor lugar; con ${c[0]} da 40 parejos.` : 'Conviene la calidad baja.'); if (usar === R.cal && R.res === 'auto') { conv.push('Es la que ya tenés puesta.'); usar = null; } }
    if (frena === 'procesador' && bien < .6) conv.push('Bajar la resolución no va a ayudar: el freno está en el procesador.');
    return { tit, L, conv, Z, cpu, placa, usar };
  }
  texto() {
    const R = this.R, q = R.eq, z = (a) => `${a.n}: ${n1(a.ms)} ms (peor ${n1(a.max)}${a.sin.length > 1 ? ' hacia ' + RUM[a.r] : ''})${a.gpu ? ` · reloj ${n1(a.gpu)}` : ''} · ${n0(a.fps)} FPS · p95 ${n0(a.p95)}${a.sin.length > 1 ? ' · [' + a.sin.join(' ') + ']' : ''}`, D = this.deduce(), P = R.P;
    return ['NONE REMAIN · medición', `${R.f} · ${R.seg} s`, `${q.gpu}${q.mod ? ' · ' + q.mod : ''} · ${q.w}x${q.h} x${q.d} · ${R.hz} Hz · ${q.nuc} núcleos${q.ram ? ` · ${q.ram} GB` : ''}`, `Calidad ${R.cal} · ${R.lin}p · límite ${R.lim || 'no'}`, '', D.tit, ...D.L, ...D.conv, '', `FPS ${n1(R.fps)} · peor 1 % ${n1(R.bajo)} · procesador ${n1(R.paso)} + ${n1(R.dib)} ms · calor ${Math.round(R.calor * 100)} %`, '', 'ZONAS (de peor a mejor)', ...D.Z.map(z), '', 'ACCIONES', ...R.acc.map(z), '', P ? `QUÉ PESA en ${P.z} hacia ${RUM[P.r]}: total ${n1(P.b)} · ${P.L.map((l) => `${l[0]} ${n1(l[1])}`).join(' · ')} · con la mitad de píxeles ${n1(P.mitad)}` : '', P && P.Q ? `CALIDADES ahí mismo: ${P.Q.map((l) => `${l[0]} ${l[1]}p ${n1(l[2])}`).join(' · ')}` : '', '', 'TIRONES', R.T.length ? R.T.slice(0, 12).map((t) => `${t.ms} ms ${t.d} (${t.s} s)`).join(' · ') : 'ninguno'].join('\n');
  }
  // página del menú. H y op son los ayudantes de Interfaz
  pinta(m, H, op) {
    const R = this.R, D = this.deduce(), col = (v) => (v <= 13 ? 'b' : v <= 16.4 ? 'r' : v <= 24.6 ? 'm' : 'p'), tope = Math.max(20, ...R.zonas.map((z) => z.max), ...((R.P && R.P.Q) || []).map((q) => q[2])), num = new Map(R.zonas.map((z, i) => [z.n, i + 1])), L = D.Z.slice().sort((a, b) => a.ms - b.ms);
    const barra = (n, v, x, c, k) => `<div class="mb"><span>${n}</span><i><u class="${c}" style="width:${clamp(v / k * 100, 1, 100).toFixed(1)}%"></u></i><b>${x}</b></div>`;
    H(D.tit, 'h2'); H(D.L.concat(D.conv).map((t) => `<span>${t}</span>`).join(' '), 'p').className = 'mt'; const bo = H('', 'div'); bo.className = 'bo'; const e = op('Copiar resultado', () => this.copiar(e)); if (D.usar) bo.append(op(`Usar calidad ${D.usar}`, () => { this.J.poner('calidad', D.usar); this.J.poner('res', 'auto'); this.J.ui.pinta(); this.J.ui.aviso('Listo'); })); bo.append(e, op('Medir de nuevo', () => this.J.medir()), op('Volver', () => this.J.ui.volver())); const f = H('', 'div'); f.className = 'mc'; const a = document.createElement('div'), b = document.createElement('div'); f.append(a, b);
    a.innerHTML = '<h3>El mapa</h3>'; const c = document.createElement('canvas'); a.appendChild(c); this.mapa(c, col, num); a.insertAdjacentHTML('beforeend', `<p class="ml"><u class="b"></u>sobra <u class="r"></u>justo para 60 <u class="m"></u>para 40 <u class="p"></u>menos</p><h3>En general</h3><div class="mg"><div><b>${n0(R.fps)}</b>FPS promedio</div><div><b>${n0(R.bajo)}</b>FPS en los peores momentos</div><div><b>${n1(D.placa)}</b>ms de placa</div><div><b>${n1(D.cpu)}</b>ms de procesador</div></div>`);
    b.innerHTML = `<h3>De mejor a peor, en milisegundos por cuadro</h3>${L.map((z) => barra(`${num.get(z.n)}. ${z.n}`, z.ms, n1(z.ms), col(z.ms), tope)).join('')}<p class="ml">Para 60 FPS hay que estar abajo de 16,6. El peor punto exacto: ${mi(D.Z[0].n)}, mirando hacia ${RUM[D.Z[0].r]} (${n1(D.Z[0].max)} ms).</p>` + (R.P ? `<h3>Qué pesa en el peor lugar (${mi(R.P.z)})</h3>${R.P.L.filter((q) => q[1] > .05).map((q) => barra(q[0], q[1], n1(q[1]), 'n', R.P.b)).join('')}<p class="ml">De ${n1(R.P.b)} ms en total. Con la mitad de los píxeles baja a ${n1(R.P.mitad)}.</p>${R.P.Q && R.P.Q.length ? `<h3>Con cada calidad, en ese mismo lugar</h3>${R.P.Q.map((q) => barra(`${q[0][0].toUpperCase() + q[0].slice(1)} (${q[1]}p)`, q[2], n1(q[2]), col(q[2]), tope)).join('')}` : ''}` : '') + `<h3>Acciones</h3>${R.acc.map((z) => barra(z.n, z.max, n1(z.max), col(z.max), tope)).join('')}` + (R.T.length ? `<h3>Tirones</h3><p>${R.T.slice(0, 6).map((t) => `${t.ms} ms, ${mi(t.d)}`).join(' · ')}</p>` : '');
  }
  copiar(e) { const t = this.texto(), ok = () => { e.textContent = 'Copiado: pegalo en el chat'; }, mano = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); let r = false; try { r = document.execCommand('copy'); } catch (_) { /* nada */ } a.remove(); if (r) ok(); else e.textContent = 'No se pudo copiar: sacá una captura'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, mano); else mano(); }
  mapa(c, col, num) {
    const R = this.R, J = this.J, W = 300, d = 2, l = J.mundo.lim + .8, k = W / (2 * l), C = { b: '#93c66b', r: '#d9cf62', m: '#f0a04b', p: '#e2604a' }; c.width = c.height = W * d; const g = c.getContext('2d'); g.scale(d, d); g.fillStyle = '#26301e'; g.fillRect(0, 0, W, W); const X = (x) => (x + l) * k, Y = (z) => (z + l) * k;
    g.fillStyle = 'rgba(244,236,216,.42)'; for (const b of J.mundo.fis.boxes) { if (b.y1 - J.mundo.alt(b.x, b.z) < .35 || b.y0 - J.mundo.alt(b.x, b.z) > 1.5) continue; g.save(); g.translate(X(b.x), Y(b.z)); g.rotate(-b.a); g.fillRect(-Math.max(.6, b.hx * k), -Math.max(.6, b.hz * k), Math.max(1.2, 2 * b.hx * k), Math.max(1.2, 2 * b.hz * k)); g.restore(); }
    for (const [x, z, ms] of R.S) { g.fillStyle = C[col(ms > 17.6 ? ms : ms > 16.9 ? 16 : 12)]; g.globalAlpha = .75; g.beginPath(); g.arc(X(x), Y(z), 1.7, 0, 7); g.fill(); } g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 12px Jost,sans-serif';
    for (const z of R.zonas) { g.fillStyle = C[col(z.ms)]; g.strokeStyle = '#1b2217'; g.lineWidth = 2; g.beginPath(); g.arc(X(z.x), Y(z.z), 11, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#1b2217'; g.fillText(num.get(z.n), X(z.x), Y(z.z) + .5); }
  }
}
