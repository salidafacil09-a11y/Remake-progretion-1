// Cielo pintado, sol, luz de ambiente y bruma con color según hacia dónde queda el sol
import * as T from 'three';
import { TEX } from './arte.js';
import { SOL, BRU } from './sol.js';
import { DIN } from './sombreado.js';
export { SOL };
export function crearCielo(scene) {
  const N = 72, M = 26, pos = [], uv = [], idx = [], R = 620;
  for (let j = 0; j <= M; j++) { const t = j / M, el = (-4 + 94 * Math.pow(t, 1.35)) * Math.PI / 180; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; pos.push(Math.sin(a) * Math.cos(el) * R, Math.sin(el) * R, Math.cos(a) * Math.cos(el) * R); uv.push(i / N, t); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: TEX.cielo, fog: false, toneMapped: false, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 7; m.frustumCulled = false; scene.add(m);
  scene.fog = new T.Fog(BRU, 9, 165); const fog0 = scene.fog.color.clone();
  // resplandor del sol (una lámina, en vez de un filtro de pantalla que en el celular sale caro)
  const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,248,225,1)'); gr.addColorStop(.09, 'rgba(255,240,205,.85)'); gr.addColorStop(.22, 'rgba(255,225,170,.30)'); gr.addColorStop(1, 'rgba(255,215,150,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, blending: T.AdditiveBlending, fog: false, toneMapped: false, depthWrite: false, transparent: true })); sp.scale.setScalar(250); sp.renderOrder = -9; scene.add(sp);
  const sun = new T.DirectionalLight(0xffdcae, 3.5); sun.castShadow = true; sun.shadow.bias = -.00046; sun.shadow.normalBias = .035; scene.add(sun, sun.target);
  const hemi = new T.HemisphereLight(0xb4cdec, 0x8b8455, 2.25); scene.add(hemi);
  // mapa fijo: abarca todo lo que se ve desde adentro del muro, árboles incluidos. Se rehace sólo si cambia la calidad o el mapa
  sun.shadow.autoUpdate = false; const cam = sun.shadow.camera; cam.near = 1; cam.far = 170; _r.crossVectors(_up, SOL).normalize(); _u.crossVectors(SOL, _r);
  const LAT = 31.5, ALT = 11.5, B = { r: [1e9, -1e9], u: [1e9, -1e9] }; for (const x of [-LAT, LAT]) for (const z of [-LAT, LAT]) for (const h of [-1, ALT]) { const p = _p.set(x, h, z), a = p.dot(_r), b = p.dot(_u); B.r = [Math.min(B.r[0], a), Math.max(B.r[1], a)]; B.u = [Math.min(B.u[0], b), Math.max(B.u[1], b)]; }
  const W = B.r[1] - B.r[0], H = B.u[1] - B.u[0], cr = (B.r[0] + B.r[1]) / 2, cu = (B.u[0] + B.u[1]) / 2; cam.left = -W / 2; cam.right = W / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.updateProjectionMatrix(); sun.target.position.set(0, 0, 0).addScaledVector(_r, cr).addScaledVector(_u, cu); sun.position.copy(sun.target.position).addScaledVector(SOL, 85);
  // mapa del personaje y lo que lleva o tira: 9 m de lado, se dibuja en cada cuadro (unas pocas piezas)
  const LD = 9, din = new T.DirectionalLight(); din.castShadow = true; const cd = din.shadow.camera; cd.near = cam.near; cd.far = cam.far; cd.left = cd.bottom = -LD / 2; cd.right = cd.top = LD / 2; cd.updateProjectionMatrix();
  const A = { dome: m, sun, hemi, sprite: sp, din, sinDin: false,
    // el mundo se apaga alrededor de lo sagrado (0 día, 1 penumbra): baja la exposición, el cielo, la bruma y el sol
    penumbra(r, k, v = 0) { const x = 1.28 * (1 - .60 * k) * (1 + 1.7 * v * v); if (Math.abs(r.toneMappingExposure - x) > .002) r.toneMappingExposure = x; if (Math.abs(k - (A.pk || 0)) < .003 && (k > 0 || !A.pk)) return; A.pk = k; const q = 1 - .60 * k; scene.fog.color.copy(fog0).multiplyScalar(q); scene.fog.color.b *= 1 + .16 * k; m.material.color.setRGB(q * (1 - .06 * k), q, q * (1 + .12 * k)); sp.material.opacity = 1 - .75 * k; },
    // píxeles por metro del mapa fijo; la suavidad se mantiene en metros
    calidad(q) { const mx = A.max || 4096, k = Math.min(q.sombra, mx / W), w = Math.round(W * k), h = Math.round(H * k), S = sun.shadow; if (S.mapSize.x !== w || S.mapSize.y !== h) { S.mapSize.set(w, h); if (S.map) { S.map.depthTexture && S.map.depthTexture.dispose(); S.map.dispose(); S.map = null; } } S.radius = q.sombraSuave * k; S.needsUpdate = true; const D = q.sombraDin; if (din.shadow.mapSize.x !== D) { din.shadow.mapSize.set(D, D); if (din.shadow.map) { din.shadow.map.depthTexture && din.shadow.map.depthTexture.dispose(); din.shadow.map.dispose(); din.shadow.map = null; } } },
    // se engancha al pase de sombras de three: primero el fijo (casi nunca) y después el del personaje. grupo: lo que se mueve
    enganchar(r, scene, grupo) { A.max = r.capabilities.maxTextureSize; const S = r.shadowMap, f = S.render, L = [din]; S.render = (luces, esc, c) => { if (esc !== scene) { f.call(S, luces, esc, c); return; } grupo.visible = false; f.call(S, luces, esc, c); grupo.visible = true; if (A.sinDin) { DIN.uDin.value.set(0, 0, -9, -9); return; } f.call(S, L, grupo, c); DIN.tDin.value = din.shadow.map.depthTexture; DIN.uDin.value.set(W / LD, H / LD, (cr - A.dr) / LD + .5 - W / LD / 2, (cu - A.du) / LD + .5 - H / LD / 2); }; },
    update(camPos, foco) {
      m.position.copy(camPos); sp.position.copy(camPos).addScaledVector(SOL, 560);
      // la sombra sigue al personaje a saltos de un texel (si no, los bordes hormiguean)
      const z = LD / (din.shadow.mapSize.x || 512); A.dr = Math.round(foco.dot(_r) / z) * z; A.du = Math.round((foco.dot(_u) + .6) / z) * z; din.target.position.set(0, 0, 0).addScaledVector(_r, A.dr).addScaledVector(_u, A.du); din.position.copy(din.target.position).addScaledVector(SOL, 85); din.target.updateMatrixWorld(); din.updateMatrixWorld();
    } };
  return A;
}
const _p = new T.Vector3(), _r = new T.Vector3(), _u = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
