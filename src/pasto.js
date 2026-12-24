// Pasto: láminas finitas (cada brizna, 3 triángulos) en baldosas de 4 m que comparten una sola geometría. La cantidad baja con
// la distancia sin saltos: cada mata tiene un umbral y se achica hasta desaparecer
import * as T from 'three';
import { U, V_PARS, LADO } from './viento.js';
import { rng, hash2 } from './util.js';
import { LUZ_V_PARS, luzV, planta, conSombra } from './sombreado.js';
import { alt, maxPasto } from './terreno.js';
const C = 4, HL = LADO / 2, LEJ = 13;
export function crearPasto(scene) {
  const r = rng(77), MAX = 560, B = 6, cer = { pos: [], raiz: [], dat: [], ix: [] }, lej = { pos: [], raiz: [], dat: [], ix: [] };
  const mata = []; for (let i = 0; i < MAX; i++) mata.push([r() * C - C / 2, r() * C - C / 2, (i + .5) / MAX]);
  for (const [x, z, th] of mata) for (let b = 0; b < B; b++) {
    const a = r() * 6.283, q = Math.sqrt(r()) * .15, bx = x + Math.cos(a) * q, bz = z + Math.sin(a) * q, fa = r() * 6.283, cx = Math.cos(fa), cz = Math.sin(fa), h = .62 + r() * .6, w = .0095 + r() * .0085, in_ = .06 + r() * r() * .46, tn = r() * 255, fs = r() * 255;
    // de lejos (a partir de unos 13 m, según la resolución, mide un píxel de ancho) cada brizna es un solo triángulo, más ancho abajo para que tape lo mismo
    for (const [o, L] of [[cer, [[0, 1], [.5, .82], [1, 0]]], [lej, [[0, 1.32], [1, 0]]]]) { const k = o.pos.length / 3; for (const [t, ww] of L) for (const s of ww ? [-1, 1] : [0]) { o.pos.push(bx + cx * w * ww * s - cz * in_ * t * t * h, t * h, bz + cz * w * ww * s + cx * in_ * t * t * h); o.raiz.push(x, z); o.dat.push(t * 255, th * 255, fs, tn); } if (o === cer) o.ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); else o.ix.push(k, k + 1, k + 2); }
  }
  const escala = (o) => { const P = new T.Float32BufferAttribute(o.pos, 3), Rz = new T.Float32BufferAttribute(o.raiz, 2), D = new T.BufferAttribute(new Uint8Array(o.dat), 4, true), IX = new T.BufferAttribute(new Uint16Array(o.ix), 1), per = o.ix.length / MAX;
    return Array.from({ length: 22 }, (_, i) => .86 ** i).map((f) => { const g = new T.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', P); g.setAttribute('aRaiz', Rz); g.setAttribute('aD', D); g.setIndex(IX); g.setDrawRange(0, Math.ceil(MAX * f) * per); g.boundingSphere = new T.Sphere(new T.Vector3(0, .3, 0), C * .85); return { f, g }; }); };
  const niveles = escala(cer), nivelesL = escala(lej);
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); conSombra(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}\n attribute vec2 aRaiz; attribute vec4 aD; uniform sampler2D uMasc, uAlt; uniform float uLejos, uDens; ${LUZ_V_PARS}`)
      .replace('#include <beginnormal_vertex>', `
        vec3 rw = ( modelMatrix * vec4( aRaiz.x, 0., aRaiz.y, 1. ) ).xyz; vec3 pw = ( modelMatrix * vec4( position.x, 0., position.z, 1. ) ).xyz; float t = aD.x;
        vec2 mu = rw.xz / ${LADO.toFixed(1)} + .5; vec4 mk = textureLod( uMasc, mu, 0. ); float dist = distance( rw.xz, cameraPosition.xz );
        float cuanto = mk.b * uDens * mix( 1., .13, smoothstep( 5., uLejos * .8, dist ) ) * ( 1. - smoothstep( uLejos * .72, uLejos, dist ) );
        float viva = clamp( ( cuanto - aD.y ) * 9., 0., 1. );
        vec2 rf = rafaga( rw.xz ); float alto = ( .20 + .42 * mk.a * mk.a ) * viva * ( .85 + .3 * aD.z );
        vec2 lado = ( pw.xz - rw.xz ); float an = 1. + dist * .075;
        vec3 q = vec3( rw.x + lado.x * an, 0., rw.z + lado.y * an ); if ( viva <= 0. ) q.xz = rw.xz;
        float fl = sin( uT * ( 3.2 + aD.z * 2. ) + aD.z * 40. ) * ( .25 + rf.y ); vec2 des = vec2( .80, .60 ) * ( rf.x * rf.x * 1.7 - .10 ) + vec2( fl, -fl ) * .16; des *= uViento;
        vec2 ap = rw.xz - uPie.xz; float al = length( ap ), ps = ( 1. - smoothstep( .12, .62, al ) ) * uPie.w; des += ap / max( al, .04 ) * ps * 1.5;
        float t2 = t * ( .4 + .6 * t ); q.xz += des * alto * t2 * .85; q.y = position.y * alto * ( 1. - .32 * min( dot( des, des ), 1.6 ) * t ) * ( 1. - .55 * ps );
        q.y += textureLod( uAlt, ( ( rw.xz + ${HL.toFixed(1)} ) + .5 ) / ${(LADO + 1).toFixed(1)}, 0. ).r - .02;
        vec3 objectNormal = normalize( vec3( lado.x * 2.2 + des.x * .30 * t, 1., lado.y * 2.2 + des.y * .30 * t ) );
        float tono = smoothstep( .15, .85, mk.a * .55 + textureLod( uRuido, rw.xz * .021, 0. ).b * .45 );
        vec3 tinte = mix( vec3( .80, .96, .82 ), vec3( 1.20, 1.06, .74 ), tono );
        vec3 base = vec3( .080, .140, .030 ) * tinte, punta = mix( vec3( .240, .360, .085 ), vec3( .52, .50, .17 ), aD.w * aD.w * ( .35 + .65 * tono ) ) * tinte;
        vec3 vC = mix( base, punta, t * ( .30 + .70 * t ) ); vC *= ( 1. - .55 * mk.g * ( 1. - t ) ) * ( .88 + .24 * aD.z ); vC += punta * t * t * smoothstep( .45, .95, rf.x ) * .34;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = q;')
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = ( viewMatrix * vec4( objectNormal, 0. ) ).xyz;')
      .replace('#include <project_vertex>', `vec4 mvPosition = viewMatrix * vec4( transformed, 1. ); gl_Position = projectionMatrix * mvPosition;
        ${luzV('vC', 'vec3( 1.1, 1.1, .5 ) * ( atr * atr * atr * atr * t * .75 )')}`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4( transformed, 1. );');
    sh.fragmentShader = planta({});
  };
  const G = new T.Group(); scene.add(G); const cel = []; const n = LADO / C;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -HL + (i + .5) * C, z = -HL + (j + .5) * C; if (Math.max(Math.abs(x), Math.abs(z)) > 30) continue; const me = new T.Mesh(niveles[0].g, m); me.position.set(x, 0, z); me.rotation.y = Math.floor(hash2(i, j) * 4) * Math.PI / 2; me.updateMatrixWorld(); me.matrixAutoUpdate = false; me.receiveShadow = true; me.userData.m = maxPasto(x - C / 2, z - C / 2, x + C / 2, z + C / 2); if (me.userData.m <= 0) continue; me.renderOrder = 2; G.add(me); cel.push(me); }
  return {
    grupo: G, mat: m, tris: 0, lej: LEJ,
    alivio(k) { if (this.q) { U.uDens.value = this.q.pasto * k; U.uLejos.value = this.q.pastoLejos * (.55 + .45 * k); } },
    calidad(q) { this.q = q; U.uLejos.value = q.pastoLejos; U.uDens.value = q.pasto; G.visible = q.pasto > 0; },
    update(cam) {
      const L = U.uLejos.value, D0 = U.uDens.value;
      for (const c of cel) { const d = Math.max(0, Math.hypot(c.position.x - cam.x, c.position.z - cam.z) - C * .71); c.visible = d < L; if (!c.visible) continue; const s = Math.min(1, Math.max(0, (d - 5) / (L * .8 - 5))), k = D0 * c.userData.m * (1 - .87 * s * s * (3 - 2 * s)) + .004; const N = d > this.lej ? nivelesL : niveles; let g = N[0].g; for (const v of N) if (v.f >= k) g = v.g; c.geometry = g; }
    } };
}
