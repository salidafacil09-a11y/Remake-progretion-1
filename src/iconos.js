// Iconos blancos de las armas: la silueta de su propio modelo. Vienen horneados en arte/iconos.json (herramientas/hornear/iconos.py);
// si falta alguno se dibuja en el momento, que en el celular es un tirón de 20 a 40 ms por arma
import * as T from 'three';
import { fundido, ARMAS } from './armas.js';
import { modelo } from './modelos.js';
import HORNO from '../arte/iconos.json';
const W = 132, H = 92, mem = {}; let rt = null, sc, cam, mat, buf;
export function icono(r, id) {
  if (mem[id]) return mem[id]; if (HORNO[id]) return mem[id] = 'data:image/webp;base64,' + HORNO[id]; if (!rt) { rt = new T.WebGLRenderTarget(W * 2, H * 2, { samples: 4, colorSpace: T.NoColorSpace }); sc = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 20); mat = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, toneMapped: false, fog: false }); buf = new Uint8Array(W * H * 16); }
  const g = new T.Group(); if (ARMAS[id].clase === 'tira') { modelo(id).traverse((m) => m.isMesh && g.add(new T.Mesh(m.geometry, mat))); } else { const f = fundido(id); for (const k in f) if (f[k]) g.add(new T.Mesh(f[k], mat)); } sc.add(g); g.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), deY = s.x > s.y * 1.3 && id !== 'ballesta', alto = deY ? s.x : s.y; let gi = 0; const flaco = alto / s.z < .24; if (flaco) gi = .42; else if (alto > s.z * 1.5) gi = Math.PI / 2; const ca = Math.cos(gi), sa = Math.sin(gi), an = s.z * ca + alto * sa, al = s.z * sa + alto * ca, e = Math.max(an / W, al / H) * 1.10; cam.left = -e * W / 2; cam.right = e * W / 2; cam.top = e * H / 2; cam.bottom = -cam.top; cam.updateProjectionMatrix();
  if (deY) { cam.up.set(1, 0, 0); cam.position.set(c.x, c.y + 8, c.z); } else { cam.up.set(0, 1, 0); cam.position.set(c.x - 8, c.y, c.z); } cam.lookAt(c); cam.rotateZ(-gi); cam.updateMatrixWorld();
  const cl = r.getClearColor(new T.Color()), ca2 = r.getClearAlpha(), tm = r.toneMapping, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, W * 2, H * 2, buf); r.setRenderTarget(null); r.setClearColor(cl, ca2); r.toneMapping = tm; r.shadowMap.autoUpdate = sh; sc.remove(g);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), I = x.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let a = 0; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) a += buf[(((H * 2 - 1 - (j * 2 + v)) * W * 2 + i * 2 + u) * 4) + 3]; const k = (j * W + i) * 4; I.data[k] = 244; I.data[k + 1] = 241; I.data[k + 2] = 232; I.data[k + 3] = a / 4; } x.putImageData(I, 0, 0); return mem[id] = cv.toDataURL();
}
