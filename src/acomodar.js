// Acomodar la pantalla a gusto (menú de pausa): cada botón, la palanca y el indicador del arma se arrastran a donde uno quiera, se
// agrandan y se hacen más o menos transparentes. El menú de armas que se abre al mantener no se mueve: solo se le cambia el fondo.
// Se guarda la distancia al borde más cercano, así un cambio de pantalla no los desparrama. Hay un juego de lugares para tocar y otro
// para teclado o mando
const $ = (s) => document.querySelector(s), CL = document.body.classList, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const TODO = [['joy', '#joy', 'Palanca'], ['correr', '[data-b=correr]', 'Correr'], ['escuchar', '[data-b=escuchar]', 'Escuchar'], ['atacar', '[data-b=atacar]', 'Atacar'], ['apuntar', '[data-b=apuntar]', 'Apuntar'], ['esquivar', '[data-b=esquivar]', 'Rodar'], ['fijar', '[data-b=fijar]', 'Fijar'], ['saltar', '[data-b=saltar]', 'Saltar'], ['agachar', '[data-b=agachar]', 'Agacharse'], ['usar', '[data-b=usar]', 'Usar'], ['x2', '[data-b=x2]', 'Mira x2'], ['recargar', '[data-b=recargar]', 'Recargar'], ['wpn', '#wpn', 'Arma y vida'], ['flechas', '#flechas', 'Tipo de flecha'], ['pausa', '#bpausa', 'Pausa'], ['pruebas', '#pruebas', 'Botones de prueba']];
const MIN = .6, MAX = 1.8;
export class Acomodar {
  constructor(J) {
    this.J = J; this.on = false; this.sel = null; const e = this.e = document.createElement('div'); e.id = 'aco'; document.body.appendChild(e);
    e.innerHTML = `<div class="ac-pa"><div class="ac-no"><b></b><small></small></div><div class="ac-se"><div class="ac-fi"><span>Tamaño</span><button data-a="k-">−</button><b data-v="k"></b><button data-a="k+">+</button></div><div class="ac-fi"><span>Opacidad</span><button data-a="o-">−</button><b data-v="o"></b><button data-a="o+">+</button></div><button class="ac-uno" data-a="uno">Devolver a su lugar</button></div><div class="ac-ge"><div class="ac-fi"><span>Fondo de los botones</span><button data-a="fb-">−</button><b data-v="fb"></b><button data-a="fb+">+</button></div><div class="ac-fi"><span>Fondo del menú de armas</span><button data-a="fm-">−</button><b data-v="fm"></b><button data-a="fm+">+</button></div></div><div class="ac-pie"><button data-a="todo">Como venía</button><button data-a="listo" class="ac-ok">Listo</button></div></div>`;
    this.pa = e.querySelector('.ac-pa'); e.addEventListener('pointerdown', (v) => this.baja(v)); e.addEventListener('pointermove', (v) => this.mueve(v)); for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, (v) => { if (this.d && v.pointerId === this.d.id) { this.d = null; this.pa.classList.remove('tra'); this.guarda(); } });
    e.addEventListener('touchstart', (v) => { if (!v.target.closest('button')) v.preventDefault(); }, { passive: false }); e.addEventListener('contextmenu', (v) => v.preventDefault());
    for (const b of e.querySelectorAll('button')) b.addEventListener('click', (v) => { v.stopPropagation(); this.hace(b.dataset.a); b.blur(); }); addEventListener('keydown', (v) => { if (this.on && (v.code === 'Escape' || v.code === 'KeyP')) { v.stopImmediatePropagation(); this.salir(); } }, true); addEventListener('resize', () => this.aplicar());
  }
  get modo() { return CL.contains('t-tactil') ? 't' : 'p'; }
  get dat() { const o = this.J.op, h = o.hud && typeof o.hud === 'object' ? o.hud : (o.hud = {}); return h[this.modo] || (h[this.modo] = {}); }
  lista() { return TODO.filter(([id]) => this.modo === 't' || ['wpn', 'flechas', 'pausa', 'pruebas'].includes(id)); }
  // ---------- poner cada cosa donde se la dejó ----------
  aplicar() {
    const D = this.dat, R = document.documentElement.style; for (const [id, q] of TODO) { const e = $(q), s = e.style, c = D[id]; if (id === 'joy') { const p = (n, v) => (v == null ? s.removeProperty(n) : s.setProperty(n, v)); p('--jx', c && c.dx != null ? pos(c.ax === 'r', c.dx) : null); p('--jy', c && c.dy != null ? pos(c.ay === 'b', c.dy) : null); }
      else if (c && c.dx != null) { s.left = pos(c.ax === 'r', c.dx); s.top = pos(c.ay === 'b', c.dy); s.right = s.bottom = 'auto'; s.translate = '-50% -50%'; } else s.left = s.top = s.right = s.bottom = s.translate = '';
      s.scale = c && c.k && c.k !== 1 ? c.k : ''; if (c && c.o != null) s.setProperty('--oe', c.o); else s.removeProperty('--oe'); }
    const j = D.joy; this.J.ent.joyK = j && j.k || 1; this.J.ent.joyDer = !!(j && j.dx != null && (j.ax === 'r') === (j.dx < innerWidth / 2)); const o = this.J.op; R.setProperty('--fb', o.fondoB ?? .34); R.setProperty('--fm', o.fondoM ?? .52);
  }
  guarda() { this.J.poner('hud', this.J.op.hud); }
  // ---------- editor ----------
  entrar() { const J = this.J; this.on = true; J.estado = 'acomoda'; J.ui.cerrar(); CL.add('acomoda'); this.pa.style.cssText = ''; this.elige(null); J.son.tocar('ui'); }
  salir() { const J = this.J; this.on = false; this.d = null; CL.remove('acomoda'); this.elige(null); this.rueda(false); clearTimeout(this.tr); this.guarda(); J.estado = 'pausa'; CL.add('pausa'); J.ui.abrir('pausa'); J.son.tocar('ui'); }
  elige(id) {
    this.sel = id; for (const [k, q] of TODO) $(q).classList.toggle('ac-el', k === id); this.pa.classList.toggle('con', !!id); this.pisa(); const f = TODO.find((t) => t[0] === id); this.pa.querySelector('.ac-no b').textContent = f ? f[2] : 'Acomodá los controles'; this.pa.querySelector('.ac-no small').textContent = f ? 'Arrastralo. Tocá afuera para soltarlo' : 'Tocá uno para moverlo'; this.pinta();
  }
  pinta() { const D = this.dat, c = this.sel && D[this.sel] || {}, o = this.J.op, pc = (v) => Math.round(v * 100) + ' %', v = { k: pc(c.k || 1), o: pc(c.o ?? this.oBase(this.sel)), fb: pc(o.fondoB ?? .34), fm: pc(o.fondoM ?? .52) }; for (const e of this.pa.querySelectorAll('[data-v]')) e.textContent = v[e.dataset.v]; }
  oBase(id) { return id === 'wpn' ? .82 : id === 'pausa' || id === 'flechas' || id === 'pruebas' ? 1 : this.J.op.opaco; }
  caja(id) { const r = $(TODO.find((t) => t[0] === id)[1]).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, l: r.left, t: r.top }; }
  // el que está bajo el dedo; si hay varios, el de centro más cercano. Con un margen para que los chicos se agarren fácil
  bajo(x, y) { let b = null, m = 1e9; for (const [id] of this.lista()) { const c = this.caja(id); if (!c.w) continue; const g = 10; if (x < c.l - g || x > c.l + c.w + g || y < c.t - g || y > c.t + c.h + g) continue; const d = Math.hypot(x - c.x, y - c.y); if (d < m) { m = d; b = id; } } return b; }
  baja(v) {
    // el panel también se corre, agarrándolo del título: puede tapar justo lo que se quiere mover
    if (v.target.closest('.ac-no') && !this.d) { const r = this.pa.getBoundingClientRect(); this.d = { id: v.pointerId, pa: [v.clientX - r.left, v.clientY - r.top] }; try { this.e.setPointerCapture(v.pointerId); } catch (e) { /* nada */ } return; }
    if (v.target.closest('.ac-pa')) return; v.preventDefault(); if (this.d) return; const id = this.bajo(v.clientX, v.clientY); if (id !== this.sel) { this.elige(id); if (id && this.J.op.vibra && navigator.vibrate) navigator.vibrate(8); } if (!id) return; const c = this.caja(id); this.d = { id: v.pointerId, ox: v.clientX - c.x, oy: v.clientY - c.y, x: v.clientX, y: v.clientY, va: false }; try { this.e.setPointerCapture(v.pointerId); } catch (e) { /* nada */ } }
  mueve(v) {
    const d = this.d; if (!d || v.pointerId !== d.id) return; if (d.pa) { const r = this.pa.getBoundingClientRect(), s = this.pa.style; s.transform = 'none'; s.left = cl(v.clientX - d.pa[0], 0, innerWidth - r.width) + 'px'; s.top = cl(v.clientY - d.pa[1], 0, innerHeight - r.height) + 'px'; return; } if (!d.va && Math.hypot(v.clientX - d.x, v.clientY - d.y) < 5) return; d.va = true; this.pa.classList.add('tra'); const c = this.caja(this.sel); this.pon(this.sel, v.clientX - d.ox, v.clientY - d.oy, c); this.aplicar(); this.pisa();
  }
  // nunca queda afuera de la pantalla. El panel del editor se corre si le tapa el lugar
  pon(id, x, y, c) { const W = innerWidth, H = innerHeight, D = this.dat, q = D[id] || (D[id] = {}); x = cl(x, c.w / 2 + 2, W - c.w / 2 - 2); y = cl(y, c.h / 2 + 2, H - c.h / 2 - 2); q.ax = x > W / 2 ? 'r' : 'l'; q.ay = y > H / 2 ? 'b' : 't'; q.dx = Math.round(q.ax === 'r' ? W - x : x); q.dy = Math.round(q.ay === 'b' ? H - y : y); }
  // los que quedaron encimados se marcan en rojo
  pisa() { const L = this.on ? this.lista().filter(([id]) => id !== 'pruebas').map(([id, q]) => [q, this.caja(id)]) : [], M = new Set(); for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) { const a = L[i][1], b = L[k][1]; if (a.w && b.w && Math.abs(a.x - b.x) < (a.w + b.w) * .36 && Math.abs(a.y - b.y) < (a.h + b.h) * .36) { M.add(L[i][0]); M.add(L[k][0]); } } for (const [, q] of TODO) $(q).classList.toggle('ac-mal', M.has(q)); }
  hace(a) {
    const J = this.J, D = this.dat, id = this.sel, c = id && (D[id] || (D[id] = {})), paso = (v, s, a_, b, d) => cl(Math.round((v + s * d) * 100) / 100, a_, b); J.son.tocar('ui');
    if (a === 'listo') { this.salir(); return; } if (a === 'todo') { J.op.hud = { ...J.op.hud, [this.modo]: {} }; J.op.fondoB = .34; J.op.fondoM = .52; J.poner('fondoB', .34); J.poner('fondoM', .52); this.elige(null); } else if (a === 'uno') delete D[id];
    else { const s = a.endsWith('+') ? 1 : -1, k = a.slice(0, -1); if (k === 'k') { const r = this.caja(id), f = (c.k || 1), n = paso(f, s, MIN, MAX, .1); if (c.dx == null && id !== 'joy') this.pon(id, r.x, r.y, r); c.k = n; this.aplicar(); const q = this.caja(id); if (c.dx != null) this.pon(id, q.x, q.y, q); } else if (k === 'o') c.o = paso(c.o ?? this.oBase(id), s, .1, 1, .1); else if (k === 'fb') J.poner('fondoB', paso(J.op.fondoB ?? .34, s, 0, 1, .1)); else if (k === 'fm') { J.poner('fondoM', paso(J.op.fondoM ?? .52, s, 0, 1, .1)); this.rueda(true); } }
    this.aplicar(); this.guarda(); this.pinta(); this.pisa();
  }
  // muestra un momento el menú de armas para ver cómo queda el fondo
  rueda(v) { const h = this.J.ui.hud; clearTimeout(this.tr); if (!v) { if (h.on) h.cerrar(); return; } h.abrir(true); this.tr = setTimeout(() => this.rueda(false), 1800); }
}
const pos = (fin, d) => (fin ? `calc(100% - ${d}px)` : `${d}px`);
