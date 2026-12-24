// Lo que comparten las plantas: ruido de las ráfagas, máscara y altura del terreno, y el parche de material con viento y
// luz que atraviesa la hoja (único shader propio de la vegetación, montado sobre el Lambert de three)
import * as T from 'three';
import { noise2, fbm2 } from './util.js';
import { SOL } from './sol.js';
import { LUZ_V_PARS, luzV, planta, fondo, conSombra } from './sombreado.js';
export const LADO = 72;       // metros que cubre la máscara del suelo
export const U = { uT: { value: 0 }, uRuido: { value: null }, uMasc: { value: null }, uAlt: { value: null }, uPie: { value: new T.Vector4(0, -99, 0, 0) }, uSolV: { value: new T.Vector3() }, uViento: { value: 1 }, uLejos: { value: 32 }, uDens: { value: 1 }, uCorte: { value: 0 } };
// corte: lo que tapa al personaje (más cerca de la cámara que él) se desvanece por trama. Así la cámara puede pasar detrás de una
// pared sin perderlo de vista ni meterse en su cabeza
export const CORTE = `if ( uCorte > 0. ) { vec2 cq = mod( gl_FragCoord.xy, 4. ); float cb = fract( dot( floor( cq ), vec2( .7548777, .5698403 ) ) + .37 ); if ( smoothstep( uCorte - .22, uCorte, 1. / gl_FragCoord.w ) <= cb * .96 + .02 ) discard; }`;
export const cortable = (m) => { m.onBeforeCompile = (sh) => { conSombra(sh); sh.uniforms.uCorte = U.uCorte; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n uniform float uCorte;').replace('#include <map_fragment>', CORTE + '\n#include <map_fragment>'); }; m.customProgramCacheKey = () => 'corte'; return m; };
export function ruidoTex() {
  const N = 128, d = new Uint8Array(N * N * 4), per = (x, y, p, s) => { const w = (a, b) => noise2(a + s, b + s); const u = x / N * p, v = y / N * p, a = x / N, b = y / N; return (w(u, v) * (1 - a) + w(u - p, v) * a) * (1 - b) + (w(u, v - p) * (1 - a) + w(u - p, v - p) * a) * b; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = 127 + 150 * (per(x, y, 4, 3) * .7 + per(x, y, 9, 40) * .35); d[i + 1] = 127 + 130 * per(x, y, 14, 80); d[i + 2] = 127 + 130 * per(x, y, 6, 140); d[i + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.uRuido.value = t; return t;
}
export const V_PARS = `uniform float uT; uniform sampler2D uRuido; uniform vec4 uPie; uniform float uViento;
  vec2 rafaga( vec2 p ) { vec4 r = textureLod( uRuido, p * .017 - vec2( .028, .021 ) * uT, 0. ); vec4 q = textureLod( uRuido, p * .11 - vec2( .16, .10 ) * uT, 0. ); return vec2( r.r, q.g ) ; }`;
// material de láminas: textura con transparencia por prueba, normales redondeadas (no se dan vuelta por atrás) y luz que atraviesa
export function matLamina(tex, o = {}) {
  const m = new T.MeshLambertMaterial({ map: tex, alphaTest: o.corte ?? .42, side: T.DoubleSide, vertexColors: !!o.colores });
  const amp = (o.viento ?? .1).toFixed(3), thru = (o.paso ?? .55).toFixed(3);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); conSombra(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}\n attribute float aV; attribute vec4 aCelda; attribute vec3 aTinte; ${LUZ_V_PARS}`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n vec3 vTinte = vec3( 1. );\n#ifdef USE_INSTANCING\n${o.celdas ? ' vMapUv = aCelda.xy + vMapUv * aCelda.zw;\n' : ''} vTinte = aTinte;\n#endif`)
      .replace('#include <project_vertex>', `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition; vec3 raiz = ( modelMatrix * vec4( instanceMatrix[3].xyz, 1. ) ).xyz;
        #else
          vec3 raiz = modelMatrix[3].xyz;
        #endif
        mvPosition = modelMatrix * mvPosition;
        vec2 rf = rafaga( ${o.arbol ? 'mvPosition.xz * .6 + mvPosition.y * .4' : 'raiz.xz'} ); float fl = sin( uT * ( 2.6 + rf.y ) + dot( mvPosition.xyz, vec3( 1.7, .9, 2.1 ) ) );
        vec2 des = ( vec2( .80, .60 ) * ( rf.x * 1.5 - .25 ) + vec2( fl, -fl * .7 ) * .16 * ( .4 + rf.y ) ) * aV * ${amp} * uViento;
        ${o.pisa ? 'vec2 ap = mvPosition.xz - uPie.xz; float al = length( ap ); des += ap / max( al, .05 ) * ( 1. - smoothstep( .15, .75, al ) ) * aV * .42 * uPie.w;' : ''}
        mvPosition.xz += des; mvPosition.y -= dot( des, des ) * .5;
        vec4 mundoP = mvPosition; mvPosition = viewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;
        ${o.fondo ? '' : luzV('vTinte' + (o.colores ? ' * color' : ''), `vec3( 1.05, 1.1, .55 ) * ( atr * atr * atr * ${thru} )`)}`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = mundoP;');
    sh.fragmentShader = o.fondo ? fondo( CORTE ) : planta({ corta: o.corta ? CORTE : '' });
  };
  m.customProgramCacheKey = () => 'lam' + JSON.stringify(o); m.userData.o = o;
  return m;
}
// sombra de las láminas (respeta la transparencia y el mismo viento sería imperceptible: van quietas)
export function matSombra(tex, celdas) {
  const m = new T.MeshDepthMaterial({ map: tex, alphaTest: .42, side: T.DoubleSide });
  if (celdas) m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n attribute vec4 aCelda;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = aCelda.xy + vMapUv * aCelda.zw;'); };
  m.customProgramCacheKey = () => 'lsom' + !!celdas; return m;
}
// polígono que encierra lo opaco de cada rama (salen de la textura; de -1 a 1)
const pol = (...v) => { const L = []; for (let i = 0; i < v.length; i += 2) L.push([v[i] * 2 - 1, v[i + 1] * 2 - 1]); return L; };
export const CASCO = { A: pol(.991, .299, .874, .854, .578, .967, .001, .866, .001, .571, .148, .186, .478, .009, .684, .009), B: pol(.491, .052, .914, .178, .947, .607, .780, .888, .176, .955, .030, .449, .197, .163), H: pol(.526, 0, .825, .154, .992, .491, .774, .894, .290, .968, .018, .613, .104, .184) };
// muchas láminas en una sola llamada. L: [{ p:[x,y,z], q:Quaternion, s:[ancho,alto], c:celda [u,v,w,h], t:[r,g,b] }]
export function laminas(geo, mat, L) {
  const g = geo.clone(), im = new T.InstancedMesh(g, mat, L.length), C = new Float32Array(L.length * 4), K = new Float32Array(L.length * 3), M = new T.Matrix4(), P = new T.Vector3(), S = new T.Vector3();
  L.forEach((l, i) => { im.setMatrixAt(i, M.compose(P.set(...l.p), l.q, S.set(l.s[0], l.s[1], l.s[0]))); C.set(l.c, i * 4); K.set(l.t || [1, 1, 1], i * 3); });
  g.setAttribute('aCelda', new T.InstancedBufferAttribute(C, 4)); g.setAttribute('aTinte', new T.InstancedBufferAttribute(K, 3)); im.computeBoundingSphere(); return im;
}
// dos planos cruzados con las normales hacia arriba (plantas del suelo). h: hasta dónde llega el dibujo dentro de su celda
export function geoCruz(n = 2, curva = .12, h = 1) {
  const p = [], u = [], nn = [], v = [], ix = [];
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI + .3, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = i - .5, y = j * h; p.push(x * c + s * curva * y, y, x * s - c * curva * y); u.push(i, y); const l = Math.hypot(x * .7, 1); nn.push(x * c * .7 / l, 1 / l, x * s * .7 / l); v.push(y); } const b = k * 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('aV', new T.Float32BufferAttribute(v, 1)); g.setIndex(ix); return g;
}
export { fbm2, SOL };
