// Carga un personaje (malla del autor, sin cambios) sobre el esqueleto del juego
import * as T from 'three';
import { TEX, PERSONAJES, CUERPOS } from './arte.js';
import { SOMBRA } from './sombreado.js';
import { lerp, smooth } from './util.js';
const PADRE = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20, 9, 13, 5, 24];
export const NOM = ['hips', 'spine', 'spine2', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'toeL', 'legR', 'shinR', 'footR', 'toeR', 'fingL', 'fingR', 'hairA', 'hairB'];
export const B = Object.fromEntries(NOM.map((n, i) => [n, i]));
// geometría de caras planas a partir del binario
function leer(D) {
  const b = D.bin, dv = new DataView(b.buffer, b.byteOffset, b.byteLength), nv = D.nv, ni = D.ni; let o = 0;
  const P = new Float32Array(nv * 3), UV = new Float32Array(nv * 2); for (let i = 0; i < nv * 3; i++, o += 2) P[i] = dv.getInt16(o, true) / 16000; for (let i = 0; i < nv * 2; i++, o += 2) UV[i] = dv.getUint16(o, true) / 65535;
  const SI = b.subarray(o, o + nv * 4); o += nv * 4; const SW = b.subarray(o, o + nv * 4); o += nv * 4; const I = new Uint16Array(ni); for (let i = 0; i < ni; i++, o += 2) I[i] = dv.getUint16(o, true);
  // caras planas (así las hizo el autor): cada triángulo con su normal
  const pos = new Float32Array(ni * 3), nor = new Float32Array(ni * 3), uv = new Float32Array(ni * 2), si = new Uint8Array(ni * 4), sw = new Float32Array(ni * 4);
  for (let t = 0; t < ni; t += 3) { const a = I[t] * 3, c = I[t + 1] * 3, d = I[t + 2] * 3, ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    for (let j = 0; j < 3; j++) { const v = I[t + j], q = t + j; for (let k = 0; k < 3; k++) pos[q * 3 + k] = P[v * 3 + k]; nor[q * 3] = nx / l; nor[q * 3 + 1] = ny / l; nor[q * 3 + 2] = nz / l; uv[q * 2] = UV[v * 2]; uv[q * 2 + 1] = UV[v * 2 + 1]; let s = 0; for (let k = 0; k < 4; k++) s += SW[v * 4 + k]; for (let k = 0; k < 4; k++) { si[q * 4 + k] = SI[v * 4 + k]; sw[q * 4 + k] = SW[v * 4 + k] / s; } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  return { g, P, SI, SW, nv, I };
}
export function crearPersonaje(id) { const D = PERSONAJES[id], L = leer(D), { P, SI, SW, nv, I } = L; return armar(id, D, L.g, new T.MeshLambertMaterial({ map: TEX[D.tex] }), { P, SI, SW, nv, I }, true); }
// los modelos traen un solo hueso para todos los dedos, a mitad del dedo: al cerrar la mano quedaba una garra. Acá se agrega la
// articulación del nudillo (sin tocar la malla): el hueso viejo pasa al nudillo y uno nuevo dobla la mitad de adelante
function articular(H, g, dat) {
  const p = g.attributes.position.array, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, m = new T.Matrix4(), v = new T.Vector3(), F = {};
  for (const [l, h, f] of [['L', B.handL, B.fingL], ['R', B.handR, B.fingR]]) {
    m.copy(H[h].matrixWorld).invert(); const ys = [], xs = []; for (let i = 0; i < dat.nv; i++) { let w = 0; for (let k = 0; k < 4; k++) if (dat.SI[i * 4 + k] === f) w += dat.SW[i * 4 + k]; if (w > 140) { v.fromArray(dat.P, i * 3).applyMatrix4(m); ys.push(v.y); xs.push([v.y, v.x]); } }
    ys.sort((a, b) => b - a); const yk = ys[Math.floor(ys.length * .06)], ce = xs.filter((q) => q[0] > yk - .012), xk = ce.reduce((a, q) => a + q[1], 0) / ce.length, ym = Math.min(H[f].position.y, yk - .014), me = xs.filter((q) => Math.abs(q[0] - ym) < .010), xm = me.length ? me.reduce((a, q) => a + q[1], 0) / me.length : xk;
    H[f].position.set(xk, yk, 0); const n = new T.Bone(), ix = H.length; n.name = 'fing2' + l; n.position.set(xm - xk, ym - yk, 0); H[f].add(n); H.push(n); F[l] = n;
    for (let c = 0; c < p.length / 3; c++) { let k = -1; for (let q = 0; q < 4; q++) if (si[c * 4 + q] === f && sw[c * 4 + q] > 0) k = q; if (k < 0) continue; v.fromArray(p, c * 3).applyMatrix4(m); const u = smooth(ym + .008, ym - .005, v.y); if (u <= 0) continue; const w = sw[c * 4 + k]; if (u >= 1) { si[c * 4 + k] = ix; continue; } let z = 0; for (let q = 1; q < 4; q++) if (sw[c * 4 + q] < sw[c * 4 + z]) z = q; if (z === k) continue; const vi = sw[c * 4 + z]; si[c * 4 + z] = ix; sw[c * 4 + z] = w * u; sw[c * 4 + k] = w * (1 - u) + vi; }
  }
  H[0].updateMatrixWorld(true); return F;
}
// ---------- criaturas ----------
// un enemigo son varias mallas (cuerpo, brazos, cabezas) que comparten esqueleto, textura y puntos: así puede perder una parte y que le
// crezca otra. Van con índice: el mismo aspecto de caras planas, pero la cara la saca el shader y cada punto se calcula una sola vez
function leerCriatura(D) {
  const b = D.bin, dv = new DataView(b.buffer, b.byteOffset, b.byteLength), nv = D.nv, ni = D.ni; let o = 0; const P = new Float32Array(nv * 3), UV = new Float32Array(nv * 2); for (let i = 0; i < nv * 3; i++, o += 2) P[i] = dv.getInt16(o, true) / 16000; for (let i = 0; i < nv * 2; i++, o += 2) UV[i] = dv.getUint16(o, true) / 65535;
  const SI = b.slice(o, o + nv * 4); o += nv * 4; const SW = b.slice(o, o + nv * 4); o += nv * 4; let n8 = null; if (D.nor) { n8 = new Int8Array(b.slice(o, o + nv * 4).buffer); o += nv * 4; } const I = new Uint16Array(ni); for (let i = 0; i < ni; i++, o += 2) I[i] = dv.getUint16(o, true); const Z = b.slice(o, o + nv);
  // que los cuatro pesos sumen justo 255
  for (let i = 0; i < nv; i++) { let s = 0, m = 0; for (let k = 0; k < 4; k++) { s += SW[i * 4 + k]; if (SW[i * 4 + k] > SW[i * 4 + m]) m = k; } SW[i * 4 + m] += 255 - s; }
  // normal suave: solo para correr la sombra y para la silueta (la cara plana la saca el shader)
  if (!n8) {
    const M = new Map(), N = new Float32Array(nv * 3), rep = new Uint16Array(nv); for (let i = 0; i < nv; i++) { const c = P[i * 3] + '|' + P[i * 3 + 1] + '|' + P[i * 3 + 2]; if (!M.has(c)) M.set(c, i); rep[i] = M.get(c); }
    for (let t = 0; t < ni; t += 3) { const a = I[t] * 3, c = I[t + 1] * 3, d = I[t + 2] * 3, ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) N[rep[I[t + j]] * 3 + k] += n[k]; }
    n8 = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) { const r = rep[i] * 3, l = Math.hypot(N[r], N[r + 1], N[r + 2]) || 1; for (let k = 0; k < 3; k++) n8[i * 4 + k] = Math.round(N[r + k] / l * 127); }
  }
  const g = {}, at = { position: new T.BufferAttribute(P, 3), normal: new T.InterleavedBufferAttribute(new T.InterleavedBuffer(n8, 4), 3, 0, true), uv: new T.BufferAttribute(UV, 2), skinIndex: new T.BufferAttribute(SI, 4), skinWeight: new T.BufferAttribute(SW, 4, true) };
  for (const k in D.grupos) { const [a, n] = D.grupos[k]; g[k] = new T.BufferAttribute(I.slice(a, a + n), 1); }
  // para medir las cápsulas de daño alcanza con el cuerpo tal como nace
  const usa = new Uint8Array(nv); for (const k of D.mide || Object.keys(g)) for (const v of g[k].array) usa[v] = 1; const ix = []; for (let i = 0; i < nv; i++) if (usa[i]) ix.push(i); const q = { nv: ix.length, P: new Float32Array(ix.length * 3), SI: new Uint8Array(ix.length * 4), SW: new Uint8Array(ix.length * 4) }; ix.forEach((v, i) => { for (let k = 0; k < 3; k++) q.P[i * 3 + k] = P[v * 3 + k]; for (let k = 0; k < 4; k++) { q.SI[i * 4 + k] = SI[v * 4 + k]; q.SW[i * 4 + k] = SW[v * 4 + k]; } });
  return { at, g, Z, nv, datos: q, col: {} };
}
const CR = {};
// tinte: colores de cada zona (la zona dice también cuánto se comió la luz ese punto: ahí el color se va al blanco)
export function crearCriatura(id, mat, tinte = []) {
  const D = CUERPOS[id], L = CR[id] || (CR[id] = leerCriatura(D)), H = huesos(D), root = new T.Group(), partes = {}, Y = new T.Vector3(0, 1, 0), v = new T.Vector3();
  for (const p of D.pet || []) { const a = new T.Bone(), b = new T.Bone(); a.position.set(p[1], p[2], p[3]); a.quaternion.setFromAxisAngle(Y, p[0]); b.position.copy(v.set(p[4], p[5], p[6]).applyAxisAngle(Y, -p[0])); H[B.head].add(a); a.add(b); H.push(a, b); } if (D.est) for (let i = 0; i < 2; i++) { const e = new T.Bone(); e.position.fromArray(D.est); H[B.head].add(e); H.push(e); }
  const k = tinte.join(); let col = L.col[k]; if (!col && D.tinta) { const C = new Uint8Array(L.nv * 4), q = new T.Color(), R = [[255, 255, 255], ...tinte.map((h) => { q.set(h); return [q.r * 255, q.g * 255, q.b * 255]; })]; for (let i = 0; i < L.nv; i++) { const z = L.Z[i] & 3, bl = z ? (L.Z[i] >> 2) / 63 * (z === 1 ? .5 : 1) : 0; for (let c = 0; c < 3; c++) C[i * 4 + c] = Math.round(lerp(R[z][c], 255, bl)); } col = L.col[k] = new T.InterleavedBufferAttribute(new T.InterleavedBuffer(C, 4), 3, 0, true); }
  root.add(H[0]); root.updateMatrixWorld(true); const sk = new T.Skeleton(H); let sl = sk;
  // el brazo largo tiene los mismos huesos pero más separados: su pose de origen es otra
  if (D.largo) { const G = huesos(D); for (const n in D.largo) for (const s of ['L', 'R']) { const b = B[n.slice(0, -1) + s]; G[b].position.fromArray(D.largo[n]); if (s === 'R') G[b].position.x *= -1; } G[0].updateMatrixWorld(true); sl = new T.Skeleton(H, H.map((h, i) => (i < G.length ? new T.Matrix4().copy(G[i].matrixWorld).invert() : sk.boneInverses[i].clone()))); }
  for (const n in L.g) { if (D.sueltas && D.sueltas.includes(n)) continue; const g = new T.BufferGeometry(); g.setIndex(L.g[n]); for (const a in L.at) g.setAttribute(a, L.at[a]); if (col) g.setAttribute('color', col); g.boundingSphere = new T.Sphere(new T.Vector3(0, .85, 0), 1.7); const m = new T.SkinnedMesh(g, mat); m.bind(n.startsWith('largo') ? sl : sk, new T.Matrix4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = new T.Sphere(new T.Vector3(0, .85, 0), 1.7); m.customDepthMaterial = SOMBRA.piel; root.add(m); partes[n] = m; }
  for (let i = 0; i < NOM.length; i++) H[i].quaternion.identity(); root.scale.setScalar(D.scale); return { id, root, partes, mesh: partes.cuerpo, H, esc: D.scale, datos: L.datos, D, largo: (n) => Math.abs(D.bones[n][1]) };
}
// una pieza suelta de una criatura, sin huesos (plumas, patas): geometría común para instanciar
export function pieza(id, n) { const D = CUERPOS[id], L = CR[id] || (CR[id] = leerCriatura(D)), g = new T.BufferGeometry(), ix = L.g[n].array, mp = new Map(), I = new Uint16Array(ix.length), A = L.at; for (let i = 0; i < ix.length; i++) { if (!mp.has(ix[i])) mp.set(ix[i], mp.size); I[i] = mp.get(ix[i]); } const N = mp.size, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), U = new Float32Array(N * 2); for (const [v, k] of mp) for (let c = 0; c < 3; c++) { P[k * 3 + c] = A.position.getComponent(v, c); Q[k * 3 + c] = A.normal.getComponent(v, c); if (c < 2) U[k * 2 + c] = A.uv.getComponent(v, c); } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1)); return g; }
// el cuerpo de una criatura congelado en la pose en que está: malla común, sin costo de huesos
export function estatua(per, nombres) { per.root.updateMatrixWorld(true); const v = new T.Vector3(), n = new T.Vector3(), P = [], N = [], U = [], C = [], I = [], inv = new T.Matrix4().copy(per.root.matrixWorld).invert(), m = new T.Matrix4(), q = new T.Matrix4(), f = new T.Matrix4(); for (const k of nombres) { const M = per.partes[k], g = M.geometry, sk = M.skeleton, mp = new Map(), A = g.attributes; for (const i of g.index.array) { if (!mp.has(i)) { mp.set(i, P.length / 3); f.elements.fill(0); for (let w = 0; w < 4; w++) { const pe = A.skinWeight.getComponent(i, w); if (!pe) continue; const b = A.skinIndex.getComponent(i, w); q.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]); for (let e = 0; e < 16; e++) f.elements[e] += q.elements[e] * pe; } m.multiplyMatrices(inv, f); v.fromBufferAttribute(A.position, i).applyMatrix4(m); n.fromBufferAttribute(A.normal, i).transformDirection(m); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); U.push(A.uv.getX(i), A.uv.getY(i)); if (A.color) C.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); } I.push(mp.get(i)); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); if (C.length) g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
function huesos(D) { const H = NOM.map((n, i) => { const h = new T.Bone(); h.name = n; if (D.bones[n]) h.position.fromArray(D.bones[n]); else if (n === 'hairA') h.position.set(0, .055, -.118); else h.position.set(0, -.09, -.02); if (D.q[n]) h.quaternion.fromArray(D.q[n]); if (i) H_[PADRE[i]].add(h); H_[i] = h; return h; }); return H; }
function armar(id, D, g, mat, datos, dedos) {
  const H = huesos(D);
  const m = new T.SkinnedMesh(g, mat); m.add(H[0]); H[0].updateMatrixWorld(true); const F2 = dedos ? articular(H, g, datos) : null; m.bind(new T.Skeleton(H)); for (const h of H) h.quaternion.identity();
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.customDepthMaterial = SOMBRA.piel;
  const root = new T.Group(); root.scale.setScalar(D.scale); root.add(m);
  return { id, root, mesh: m, H, F2, esc: D.scale, datos, largo: (n) => Math.abs(D.bones[n][1]) };
}
const H_ = [];
