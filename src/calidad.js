// Calidad: cuatro niveles y resolución que se ajusta sola para sostener los cuadros por segundo
export const NIVEL = {
  baja: { sombra: 24, sombraSuave: 0.040, sombraDin: 384, pasto: .36, pastoLejos: 20, normales: false, sombraHiedra: false, plantas: true, res: 1.0, min: .60 },
  media: { sombra: 32, sombraSuave: 0.039, sombraDin: 640, pasto: .60, pastoLejos: 26, normales: true, sombraHiedra: false, plantas: true, res: 1.6, min: .72 },
  alta: { sombra: 40, sombraSuave: 0.041, sombraDin: 896, pasto: .86, pastoLejos: 33, normales: true, sombraHiedra: true, plantas: true, res: 1.75, min: .85 },
  ultra: { sombra: 46, sombraSuave: 0.036, sombraDin: 1024, pasto: 1, pastoLejos: 38, normales: true, sombraHiedra: true, plantas: true, res: 2.25, min: 1 }
};
export class Ritmo {
  constructor(J) { this.J = J; this.f = 1; this.m = []; this.fps = this.cpu = this.gpu = this.uGpu = this.nGpu = 0; this.fijo = this.pide = false; this.t = 0; this.n = 0; this.al = 1; this.tp = this.acum = 0; this.dd = []; this.hz = 60; this.reloj = this.tf = 0; this.reinicia(); }
  // resolución elegida: líneas de alto de la imagen. La lista llega hasta la de la pantalla (más sería calentar el teléfono al cuete)
  nativa() { return Math.round(Math.min(innerWidth, innerHeight) * (window.devicePixelRatio || 1)); }
  lista() { const n = this.nativa(); return ['auto', ...[360, 480, 540, 720, 900, 1080, 1440].filter((v) => v < n * .97), 'nativa']; }
  lineas() { return Math.round(Math.min(innerWidth, innerHeight) * this.pr); }
  aplicar() { const q = NIVEL[this.J.op.calidad], d = window.devicePixelRatio || 1; const o = this.J.op.res; this.auto = o === 'auto'; this.pr = o === 'nativa' ? d : this.auto ? Math.max(.45, Math.min(d, q.res) * Math.max(q.min / Math.min(d, q.res), this.f)) : Math.min(d, o / Math.min(innerWidth, innerHeight)); this.J.renderer.setPixelRatio(this.pr); this.J.renderer.setSize(innerWidth, innerHeight); this.J.alturaPx = innerHeight * this.pr; if (this.J.mundo) this.J.mundo.pasto.lej = Math.max(8, Math.min(18, Math.min(innerWidth, innerHeight) * this.pr / 46)); }
  // --- cadencia. Un juego que va a 60, 41, 55, 38... se siente trabado aunque el promedio sea alto; a 40 clavados se siente liso. Se
  // prueba con el límite elegido; si la placa no llega, primero se baja un poco la resolución (apenas se nota) y, si no alcanza, se pasa
  // al siguiente divisor parejo de la pantalla (120 Hz: 60, 40, 30. 60 Hz: 60, 30). Cada tanto reintenta subir, cada vez más espaciado
  pantalla(t) { const d = t - this.tp; this.tp = t; if (d < 3 || d > 40) return; this.dd.push(d); if (this.dd.length < 60) return; const s = this.dd.sort((a, b) => a - b)[6]; this.dd.length = 0; const h = [60, 72, 90, 120, 144].reduce((a, b) => (Math.abs(1000 / b - s) < Math.abs(1000 / a - s) ? b : a));
    // con la placa ahogada los avisos de pantalla llegan más espaciados: sólo se cree que la pantalla bajó si el juego venía sobrado
    if (h >= this.hz) { this.hz = h; this.nh = 0; } else if (this.bien > 4 && ++this.nh > 4) { this.hz = h; this.nh = 0; } }
  // períodos parejos posibles (ms), del más rápido al más lento, sin pasar de 33 y pico
  escalones() { const v = 1000 / this.hz, tope = this.J.op.fps ? 1000 / this.J.op.fps : v, L = []; for (let k = 1; k * v < 34.5; k++) if (k * v > tope - .8) L.push(k * v); return L.length ? L : [Math.max(tope, v)]; }
  periodo() { const L = this.escalones(); return L[Math.min(this.div, L.length - 1)]; }
  toca(t) { const p = this.periodo(), v = 1000 / this.hz, d = t - this.acum; if (d < p - v * .5) return false; this.acum = d > p * 1.5 ? t : this.acum + p; return true; }
  // dt real entre cuadros dibujados, en segundos
  medir(dt) {
    this.t += dt; this.n++; this.m.push(dt * 1000); if (this.t < .5) return; this.fps = this.n / this.t; const T = this.t; this.t = this.n = 0; const m = this.m; this.m = []; if (this.fijo) return; if (this.esp > 0) { this.esp -= T; return; } if (m.length < 5) return;
    const p = this.periodo(), L = this.escalones(), ult = this.div >= L.length - 1, q = NIVEL[this.J.op.calidad], piso = Math.min(1, q.min / Math.min(window.devicePixelRatio || 1, q.res)), tarde = m.filter((d) => d > p * 1.22).length / m.length; this.reloj += T;
    if (tarde > .15) { this.mal += tarde > .5 ? 2 : 1; this.bien = 0; } else { this.mal = Math.max(0, this.mal - 1); this.bien++; }
    if (this.mal >= 3) {
      this.mal = 0; if (this.sube) { this.sube = false; this.pausa = Math.min(160, this.pausa * 2); } if (this.reloj < this.tr) { this.pf = Math.min(160, this.pf * 2); this.tr = 0; }
      const suave = ult ? piso : Math.max(piso, .86);
      if (this.auto && this.f > suave + .01) this.res(Math.max(suave, this.f * .92)); else if (!ult) { this.div++; this.prueba = this.reloj + this.pausa; this.res(1); } else if (this.al > .45 && p > 30) { this.al -= .18; this.J.mundo.pasto.alivio(this.al); this.esp = 1; }
      this.tf = this.reloj + this.pf; return;
    }
    if (this.sube && this.bien > 12) { this.sube = false; this.pausa = 10; }
    if (this.bien >= 6) { if (this.f < 1 && this.auto && this.reloj > this.tf) { this.res(Math.min(1, this.f * 1.08)); this.tr = this.reloj + 6; this.tf = this.reloj + 6; this.bien = 0; } else if (this.div > 0 && this.f >= 1 && this.reloj > this.prueba) { this.div--; this.sube = true; this.bien = 0; this.esp = .3; } }
  }
  // con detalle: lo que tardan de verdad la placa (si el navegador deja medirla) y el procesador en cada cuadro
  detalle() { return ` · ${this.lineas()}p · tope ${Math.round(1000 / this.periodo())}${this.gpu ? ` · placa ${this.gpu.toFixed(1)} ms` : ''} · procesador ${this.cpu.toFixed(1)} ms`; }
  antes() { this.c0 = performance.now(); if (this.J.op.verFps !== 'det' && !this.pide) return; const gl = this.J.renderer.getContext(); if (this.ext === undefined) this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); const e = this.ext; if (!e) return; if (this.q && !this.qa) { if (gl.getQueryParameter(this.q, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(e.GPU_DISJOINT_EXT)) { const v = gl.getQueryParameter(this.q, gl.QUERY_RESULT) / 1e6; this.gpu = this.gpu ? this.gpu * .8 + v * .2 : v; this.uGpu = v; this.nGpu++; } gl.deleteQuery(this.q); this.q = null; } } if (!this.q) { this.q = gl.createQuery(); gl.beginQuery(e.TIME_ELAPSED_EXT, this.q); this.qa = true; } }
  despues() { this.cpu += (performance.now() - this.c0 - this.cpu) * .06; if (this.qa) { this.J.renderer.getContext().endQuery(this.ext.TIME_ELAPSED_EXT); this.qa = false; } }
  res(f) { if (Math.abs(f - this.f) < .008) return; this.f = f; const a = this.pr; this.aplicar(); if (Math.abs(a - this.pr) > .001) this.esp = .5; }
  reinicia() { this.f = this.al = 1; this.div = this.mal = this.bien = 0; this.pausa = this.pf = 12; this.prueba = this.tr = this.nh = 0; this.sube = false; this.esp = 1.5; }
}
