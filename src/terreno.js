// Terreno: alturas, máscara (tierra, sombra de contacto, pasto, variación) y el suelo que mezcla texturas
import * as T from 'three';
import { TEX } from './arte.js';
import { U, LADO } from './viento.js';
import { lisa, conSombra } from './sombreado.js';
import { fbm2, noise2, smooth, sat, clamp, lerp } from './util.js';
const N = LADO, HL = LADO / 2, A = new Float32Array((N + 1) * (N + 1));
// piso de tierra apisonada del galpón: [x0, z0, x1, z1]. Ahí el terreno es plano y no crece pasto
export const PISO = [-10.4, -1.0, -6.6, 5.6];
const dPiso = (x, z) => Math.hypot(Math.max(PISO[0] - x, 0, x - PISO[2]), Math.max(PISO[1] - z, 0, z - PISO[3]));
export const tierraPiso = (x, z) => 1 - smooth(.25, 1.5, dPiso(x, z) + .35 * fbm2(x * .9, z * .9, 2));
function forma(x, z) { const h = forma0(x, z), k = 1 - smooth(.5, 3.2, dPiso(x, z)); return k > 0 ? lerp(h, H_PISO, k) : h; }
let H_PISO = 0;
function forma0(x, z) { const d = Math.max(Math.abs(x), Math.abs(z)), r = Math.hypot(x, z); return fbm2(x * .055 + 4, z * .055 + 9, 3) * .62 * (1 - .7 * smooth(4, 0, Math.min(d, 20))) + smooth(26, 60, r) * (1.2 + 1.6 * fbm2(x * .03, z * .03, 3)) + smooth(70, 330, r) * (26 + 60 * Math.abs(fbm2(x * .006 + 2, z * .006 + 5, 4)) + 14 * noise2(x * .02, z * .02)); }
H_PISO = forma0(-8.5, 2.3);
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) A[j * (N + 1) + i] = forma(i - HL, j - HL);
export function alt(x, z) {
  const u = x + HL, v = z + HL; if (u < 0 || v < 0 || u >= N || v >= N) return forma(x, z);
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * (N + 1) + i; return lerp(lerp(A[k], A[k + 1], a), lerp(A[k + N + 1], A[k + N + 2], a), b);
}
export function normalSuelo(x, z, out) { const e = .4; out.set(alt(x - e, z) - alt(x + e, z), 2 * e, alt(x, z - e) - alt(x, z + e)); return out.normalize(); }
const seg = (px, pz, a, b, c, d) => { const ux = c - a, uz = d - b, t = clamp(((px - a) * ux + (pz - b) * uz) / (ux * ux + uz * uz || 1), 0, 1); return Math.hypot(px - a - ux * t, pz - b - uz * t); };
export const SENDA = [[0, 24, 0, 13], [0, 13, -1.5, 6], [-1.5, 6, 0, 0], [0, 0, 5, -7], [5, -7, 6.5, -13], [-1.2, 3.4, -6.8, 2.6]];
let M = null; const R = 512;
export function sup(x, z) { const i = clamp(((x + HL) / LADO * R) | 0, 0, R - 1), j = clamp(((z + HL) / LADO * R) | 0, 0, R - 1); return M && M[(j * R + i) * 4] > 128 ? 'tierra' : 'pasto'; }
// lo más tupido que llega a estar el pasto en un rectángulo (para no mandar a dibujar briznas que miden cero)
export function maxPasto(x0, z0, x1, z1) { const g = (v) => clamp(Math.floor((v + HL) / LADO * R - .5), 0, R - 1); let m = 0; for (let j = g(z0), J = Math.min(R - 1, g(z1) + 1); j <= J; j++) for (let i = g(x0), I = Math.min(R - 1, g(x1) + 1); i <= I; i++) m = Math.max(m, M[(j * R + i) * 4 + 2]); return m / 255; }
export function crearTerreno(scene, muros) {
  M = new Uint8Array(R * R * 4);
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
    const x = (i + .5) / R * LADO - HL, z = (j + .5) / R * LADO - HL; let d = 99; for (const s of SENDA) d = Math.min(d, seg(x, z, ...s));
    const n = fbm2(x * .35, z * .35, 4), n2 = fbm2(x * .11 + 30, z * .11 - 9, 3); let t = 1 - smooth(.5, 1.9, d + n * 1.5); t = Math.max(t, 1 - smooth(3.0, 5.6, Math.hypot(x, z) + n * 3.2)); t = Math.max(t, .8 * smooth(.30, .52, n2 + n * .35));
    let w = 99; for (const m of muros) w = Math.min(w, seg(x, z, m[0], m[1], m[2], m[3]) - m[4]);
    const ao = Math.exp(-Math.max(0, w) / .34) * .85 + Math.exp(-Math.max(0, w) / 1.3) * .15; t = Math.max(Math.min(t, smooth(.0, 1.1, w + n * .5)), tierraPiso(x, z));
    const k = (j * R + i) * 4; M[k] = t * 255; M[k + 1] = ao * 255; M[k + 2] = (1 - smooth(.18, .62, t + n * .3)) * (w > .06 ? 1 : 0) * 255; M[k + 3] = sat(.5 + n2 * .9 + n * .25 + .45 * Math.exp(-Math.max(0, w) / 1.1)) * 255;
  }
  const mt = new T.DataTexture(M, R, R); mt.magFilter = T.LinearFilter; mt.minFilter = T.LinearMipmapLinearFilter; mt.generateMipmaps = true; mt.needsUpdate = true; U.uMasc.value = mt;
  const hf = new Uint16Array((N + 1) * (N + 1)); for (let i = 0; i < hf.length; i++) hf[i] = T.DataUtils.toHalfFloat(A[i]);
  const at = new T.DataTexture(hf, N + 1, N + 1, T.RedFormat, T.HalfFloatType); at.magFilter = at.minFilter = T.LinearFilter; at.needsUpdate = true; U.uAlt.value = at;
  const L = []; for (let i = -HL; i <= HL; i++) L.push(i); let s = 1.4; for (let v = HL; v < 520;) { v += s; s *= 1.28; L.push(v); L.unshift(-v); }
  const n = L.length, pos = new Float32Array(n * n * 3), ix = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 3; pos[k] = L[i]; pos[k + 1] = alt(L[i], L[j]); pos[k + 2] = L[j]; if (i < n - 1 && j < n - 1) { const a = j * n + i; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = lisa(new T.MeshLambertMaterial({ color: 0xffffff })); const un = { tP: { value: TEX.pasto }, tT: { value: TEX.tierra } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, un); conSombra(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vP; uniform sampler2D tP, tT, uMasc, uRuido; uniform vec4 uPie;').replace('#include <map_fragment>', `
      vec2 p = vP.xz; vec4 mk = texture2D( uMasc, p / ${LADO.toFixed(1)} + .5 ); float ls = max( abs( p.x ), abs( p.y ) );
      mk = mix( mk, vec4( 0., 0., 1., .5 ), smoothstep( ${(HL - 4).toFixed(1)}, ${(HL - 1).toFixed(1)}, ls ) );
      float nn = texture2D( uRuido, p * .021 ).b;
      vec3 g1 = texture2D( tP, p * .42 ).rgb, g2 = texture2D( tP, vec2( p.y, -p.x ) * .11 + .3 ).rgb;
      vec3 pa = g1 * vec3( 1.02, .86, .92 ) * mix( vec3( 1. ), g2 * 5.2, .55 ) * mix( vec3( .80, .96, .82 ), vec3( 1.20, 1.06, .74 ), smoothstep( .15, .85, mk.a * .55 + nn * .45 ) );
      vec4 te = texture2D( tT, p * .27 ); vec3 tc = te.rgb * mix( .86, 1.14, nn );
      float k = smoothstep( .40, .60, mk.r + ( te.a - .5 ) * .42 ); vec3 col = mix( pa * ( 1. - .30 * mk.b ), tc, k );
      col *= 1. - .62 * mk.g * mk.g - .12 * mk.g; vec2 dp = p - uPie.xz; col *= 1. - .55 * uPie.w * exp( -dot( dp, dp ) / .055 ); diffuseColor.rgb = col;`);
  };
  const me = new T.Mesh(g, m); me.receiveShadow = true; me.frustumCulled = false; me.renderOrder = 3; scene.add(me);
  return { mesh: me };
}
