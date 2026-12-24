// Sombreado de bolsillo: las mismas cuentas de luz de three, escritas para que una Mali-G57 haga la mitad de trabajo por píxel.
// Se importa antes de crear cualquier material. Medido con el compilador libre de Mali (Mesa/Panfrost): un píxel de hoja pasó de 505 a 273 instrucciones
import * as T from 'three';
import { SOL, BRU } from './sol.js';
const C = T.ShaderChunk, f4 = (v) => v.toFixed(4), cambia = (k, a, b) => { if (!C[k].includes(a)) throw new Error('sombreado: cambió ' + k); C[k] = C[k].replace(a, b); };
// 'os' es la penumbra: cuando el color de la bruma baja (atm.penumbra), los otros dos tonos bajan con él
// --- Bruma: por distancia y hacia dónde queda el sol. Varía tan despacio que alcanza con calcularla en los vértices
export const BRUMA = `
  vec4 bruma( vec3 v ) {
    float d2 = dot( v, v ), iv = inversesqrt( max( d2, 1e-6 ) ); vec3 n = v * iv;
    float k = 1.0 - exp( - max( d2 * iv - fogNear, 0.0 ) / fogFar ); k *= mix( 1.0, .55, smoothstep( .02, .35, n.y ) );
    float s = max( dot( n, vec3( ${f4(SOL.x)}, ${f4(SOL.y)}, ${f4(SOL.z)} ) ), 0.0 ); float os = fogColor.g * ${f4(1 / new T.Color(BRU).g)}; vec3 c = mix( fogColor, vec3( 1.0, .90, .70 ) * os, s * s * s * .55 );
    return vec4( mix( c, vec3( .69, .80, .84 ) * os, ( 1.0 - s ) * .45 * ( 1.0 - k ) ), k );
  }`;
C.fog_pars_vertex = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogNear, fogFar; varying vec4 vBruma;\n${BRUMA}\n#endif`;
C.fog_vertex = '#ifdef USE_FOG\n vBruma = bruma( ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz );\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\n varying vec4 vBruma;\n#endif';
C.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = mix( gl_FragColor.rgb, vBruma.rgb, vBruma.a );\n#endif';
// --- Sombras: el mismo disco de cinco muestras girado por ruido, pero girando el disco una vez en lugar de sacar cinco senos,
// cinco cosenos y cinco raíces por píxel (y el giro, con dos parábolas). La luz es direccional: tampoco hace falta dividir por w
// Son dos mapas: uno grande con todo lo que no se mueve, que se dibuja UNA vez (medido en un TCL K70 Power, rehacerlo en cada cuadro era
// lo más caro del juego), y otro chico que sigue al personaje. Las dos cámaras miran igual, así que de uno a otro se pasa con una
// escala y un corrimiento (uDin)
export const DIN = { tDin: { value: null }, uDin: { value: new T.Vector4(0, 0, -9, -9) } };
{ const G = 2.399963229728653, d = (m, q, R) => [0, 1, 2, 3, 4].map((i) => { const r = Math.sqrt((i + .5) / 5); return `texture( ${m}, vec3( ${q} + ${R} * vec2( ${(r * Math.cos(i * G)).toFixed(6)}, ${(r * Math.sin(i * G)).toFixed(6)} ), shadowCoord.z ) )`; }).join(' + ');
  let s = C.shadowmap_pars_fragment; const a = s.indexOf('float getShadow('), i = s.indexOf('float shadow = 1.0;', a), j = s.indexOf('return mix( 1.0, shadow, shadowIntensity );', i); if (a < 0 || i < 0 || j < 0) throw new Error('sombreado: cambió shadowmap_pars_fragment');
  C.shadowmap_pars_fragment = s.slice(0, a) + 'uniform highp sampler2DShadow tDin; uniform vec4 uDin;\n' + s.slice(a, i) + `float shadow = 1.0; shadowCoord.z += shadowBias; vec2 fu = abs( shadowCoord.xy - .5 ), dq = shadowCoord.xy * uDin.xy + uDin.zw, dw = abs( dq - .5 );
      float n = interleavedGradientNoise( gl_FragCoord.xy ) * 2. - 1.; vec2 g = vec2( fract( n * .5 + .75 ) * 2. - 1., n ), ra = shadowRadius / shadowMapSize; g *= 4. - 4. * abs( g ); mat2 R = mat2( g.x * ra.x, g.y * ra.y, - g.y * ra.x, g.x * ra.y );
      if ( max( max( fu.x, fu.y ), shadowCoord.z - .5 ) <= .5 ) shadow = ( ${d('shadowMap', 'shadowCoord.xy', 'R')} ) * 0.2;
      if ( max( dw.x, dw.y ) < .49 ) { mat2 D = mat2( R[ 0 ] * uDin.xy, R[ 1 ] * uDin.xy ); shadow = min( shadow, ( ${d('tDin', 'dq', 'D')} ) * 0.2 ); }
      return shadow;` + s.slice(j + 'return mix( 1.0, shadow, shadowIntensity );'.length); }
// todos los materiales reciben esos dos datos; los que ya tienen su propio parche los piden con conSombra
export const conSombra = (sh) => Object.assign(sh.uniforms, DIN);
T.Material.prototype.onBeforeCompile = conSombra;
// --- Luces: la luz puntual (fogonazos, fuego) sólo se calcula cuando está prendida, y la sombra sólo donde el sol pega
cambia('lights_fragment_begin', 'getPointLightInfo( pointLight, geometryPosition, directLight );', 'if ( pointLight.color.r > 0.0 ) {\n getPointLightInfo( pointLight, geometryPosition, directLight );');
{ const s = C.lights_fragment_begin, a = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', i = s.indexOf(a); C.lights_fragment_begin = s.slice(0, i) + a + ' }' + s.slice(i + a.length); }
cambia('lights_fragment_begin', '( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', '( receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap');
// --- Pase a pantalla: raíces en lugar de potencias. Error máximo contra la curva exacta: 0,06 de un nivel sobre 255
cambia('colorspace_pars_fragment', 'pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 )', 'curvaSRGB( value.rgb )');
C.colorspace_pars_fragment = 'vec3 curvaSRGB( vec3 x ) { x = max( x, 1e-7 ); vec3 s = x * inversesqrt( x ), q = s * inversesqrt( s ); return s * ( .95257 - .136823 * q ) + .2558 * q - .071762; }\n' + C.colorspace_pars_fragment;
// --- LUZ_V: superficies lisas (suelo, madera, piedra, troncos). El sol y el cielo se calculan en los vértices, que en una cara plana da
// exactamente lo mismo; la sombra y los fogonazos siguen siendo por píxel. Con mapa de normales, la luz se pasa al espacio de la
// textura en los vértices (atributos aT y aB) y el píxel hace un solo producto
const ESTR = `
  struct DirectionalLight { vec3 direction; vec3 color; }; struct HemisphereLight { vec3 direction; vec3 skyColor; vec3 groundColor; };
  #if NUM_DIR_LIGHTS > 0
    uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
  #endif
  #if NUM_HEMI_LIGHTS > 0
    uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
  #endif
  #if NUM_POINT_LIGHTS > 0
    struct PointLight { vec3 position; vec3 color; float distance; float decay; }; uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
  #endif`;
C.shadowmap_pars_vertex += `
#ifdef LUZ_V
  ${ESTR}
  #ifdef USE_NORMALMAP
    attribute vec3 aT, aB; varying vec3 vSolT, vCieT, vPunT;
  #else
    varying vec3 vSolC, vAmbC;
  #endif
#endif`;
C.shadowmap_vertex += `
#if defined( LUZ_V ) && defined( USE_NORMALMAP )
  { mat3 tb = mat3( normalMatrix * aT, normalMatrix * aB, normalize( transformedNormal ) ); vSolT = directionalLights[ 0 ].direction * tb; vCieT = hemisphereLights[ 0 ].direction * tb;
  #if NUM_POINT_LIGHTS > 0
    vPunT = ( pointLights[ 0 ].position - mvPosition.xyz ) * tb;
  #endif
  }
#elif defined( LUZ_V )
  { vec3 nL = normalize( transformedNormal ); vSolC = directionalLights[ 0 ].color * ( max( dot( nL, directionalLights[ 0 ].direction ), 0. ) * RECIPROCAL_PI ); vAmbC = mix( hemisphereLights[ 0 ].groundColor, hemisphereLights[ 0 ].skyColor, .5 * dot( nL, hemisphereLights[ 0 ].direction ) + .5 ) * RECIPROCAL_PI; }
#endif`;
C.shadowmap_pars_fragment += `
#ifdef LUZ_V
  #ifdef USE_NORMALMAP
    varying vec3 vSolT, vCieT, vPunT;
  #else
    varying vec3 vSolC, vAmbC;
  #endif
#endif`;
C.lights_fragment_begin = `
#ifdef LUZ_V
  #ifdef USE_NORMALMAP
    vec3 nT = texture2D( normalMap, vNormalMapUv ).xyz * 2. - 1.; nT.xy *= normalScale; nT = normalize( nT );
    vec3 solC = directionalLights[ 0 ].color * ( max( dot( nT, vSolT ), 0. ) * RECIPROCAL_PI ), ambC = mix( hemisphereLights[ 0 ].groundColor, hemisphereLights[ 0 ].skyColor, .5 * dot( nT, vCieT ) + .5 ) * RECIPROCAL_PI;
  #else
    vec3 solC = vSolC, ambC = vAmbC;
  #endif
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( receiveShadow && solC.g > 0. ) solC *= getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
  #endif
  #if NUM_POINT_LIGHTS > 0
    if ( pointLights[ 0 ].color.r > 0. ) {
      #ifdef USE_NORMALMAP
        vec3 lv = vPunT, nP = nT;
      #else
        vec3 lv = pointLights[ 0 ].position + vViewPosition, nP = normalize( vNormal );
      #endif
      float ld = length( lv ); solC += pointLights[ 0 ].color * ( getDistanceAttenuation( ld, pointLights[ 0 ].distance, pointLights[ 0 ].decay ) * max( dot( nP, lv ) / ld, 0. ) * RECIPROCAL_PI );
    }
  #endif
  reflectedLight.directDiffuse = ( solC + ambC ) * diffuseColor.rgb;
#else
${C.lights_fragment_begin}
#endif`;
for (const k of ['lights_fragment_maps', 'lights_fragment_end', 'normal_fragment_maps', 'normal_fragment_begin']) C[k] = `#ifndef LUZ_V\n${C[k]}\n#endif`;
// Un material de sombra para cada tipo de malla. three usa uno solo para todas y, al alternar entre piel, instancias y malla común, rearma
// la clave del programa varias veces por cuadro
export const SOMBRA = { piel: new T.MeshDepthMaterial(), varias: new T.MeshDepthMaterial() };
export const lisa = (m) => { m.defines = { ...(m.defines || {}), LUZ_V: '' }; return m; };
// para el mapa de normales: hacia dónde crecen u y v en cada cara (aT, aB), con el mismo largo relativo que usa three
export function tangentes(g) {
  const p = g.attributes.position, u = g.attributes.uv, ix = g.index.array, n = p.count, aT = new Float32Array(n * 3), aB = new Float32Array(n * 3), V = () => new T.Vector3(), a = V(), b = V(), c = V(), N = V(), t = V(), s = V();
  for (let i = 0; i < ix.length; i += 3) { const [A, B, D] = [ix[i], ix[i + 1], ix[i + 2]]; a.fromBufferAttribute(p, A); b.fromBufferAttribute(p, B).sub(a); c.fromBufferAttribute(p, D).sub(a); N.crossVectors(b, c); const du1 = u.getX(B) - u.getX(A), du2 = u.getX(D) - u.getX(A), dv1 = u.getY(B) - u.getY(A), dv2 = u.getY(D) - u.getY(A);
    // gradiente de u y de v sobre la cara: (c x N) du1 + (N x b) du2
    const cp = V().crossVectors(c, N), bp = V().crossVectors(N, b); t.copy(cp).multiplyScalar(du1).addScaledVector(bp, du2); s.copy(cp).multiplyScalar(dv1).addScaledVector(bp, dv2); const m = Math.max(t.length(), s.length()) || 1; t.multiplyScalar(1 / m); s.multiplyScalar(1 / m); for (const k of [A, B, D]) { t.toArray(aT, k * 3); s.toArray(aB, k * 3); } }
  g.setAttribute('aT', new T.BufferAttribute(aT, 3)); g.setAttribute('aB', new T.BufferAttribute(aB, 3)); return g;
}
// --- Plantas: láminas chicas con normales suaves. Toda la luz se calcula en los vértices y el píxel sólo junta textura, sombra y
// tono. `paso` es cuánta luz atraviesa la hoja
export const LUZ_V_PARS = ESTR + `
  varying vec3 vSolC, vAmbC;`;
export const luzV = (tinte, paso) => `
  { vec3 nL = normalize( transformedNormal ), tL = ( ${tinte} ) * RECIPROCAL_PI; vSolC = vAmbC = vec3( 0. );
  #if NUM_HEMI_LIGHTS > 0
    vAmbC = mix( hemisphereLights[ 0 ].groundColor, hemisphereLights[ 0 ].skyColor, .5 * dot( nL, hemisphereLights[ 0 ].direction ) + .5 );
  #endif
  #if NUM_POINT_LIGHTS > 0
    if ( pointLights[ 0 ].color.r > 0. ) { vec3 lv = pointLights[ 0 ].position - mvPosition.xyz; float ld = length( lv ), lf = ld / pointLights[ 0 ].distance; lf *= lf; lf = clamp( 1. - lf * lf, 0., 1. ); vAmbC += pointLights[ 0 ].color * ( clamp( dot( nL, lv ) / ld, 0., 1. ) * lf * lf / max( pow( ld, pointLights[ 0 ].decay ), .01 ) ); }
  #endif
  #if NUM_DIR_LIGHTS > 0
    float atr = clamp( dot( normalize( mvPosition.xyz ), directionalLights[ 0 ].direction ) * .5 + .5, 0., 1. ); vSolC = directionalLights[ 0 ].color * ( clamp( dot( nL, directionalLights[ 0 ].direction ), 0., 1. ) + ${paso} ) * tL;
  #endif
  vAmbC *= tL; }`;
// pasada previa de las copas: sólo profundidad. Las hojas de atrás quedan descartadas antes de iluminarse (en una esquina con árboles
// había cuatro capas de hojas pintadas una encima de otra)
export const fondo = (corte) => `
uniform float uCorte; uniform sampler2D map; varying vec2 vMapUv; uniform float alphaTest;
void main() { ${corte} float a = texture2D( map, vMapUv ).a; a = smoothstep( alphaTest, alphaTest + fwidth( a ), a ); if ( a == 0. ) discard; gl_FragColor = vec4( 0., 0., 0., a ); }`;
export const planta = (o) => `
#include <common>
#ifdef USE_MAP
  uniform sampler2D map; varying vec2 vMapUv; uniform float alphaTest;
#endif
${o.corta ? 'uniform float uCorte;' : ''} varying vec3 vSolC, vAmbC; uniform bool receiveShadow;
#include <fog_pars_fragment>
#include <shadowmap_pars_fragment>
void main() {
  ${o.corta || ''}
  float a = 1.;
  #ifdef USE_MAP
    vec4 tx = texture2D( map, vMapUv ); a = tx.a;
    #ifdef ALPHA_TO_COVERAGE
      a = smoothstep( alphaTest, alphaTest + fwidth( a ), a ); if ( a == 0. ) discard;
    #else
      if ( a < alphaTest ) discard; a = 1.;
    #endif
  #endif
  vec3 c = vSolC;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( receiveShadow ) c *= getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
  #endif
  c += vAmbC;
  #ifdef USE_MAP
    c *= tx.rgb;
  #endif
  gl_FragColor = vec4( c, a );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
