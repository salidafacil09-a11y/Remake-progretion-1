// Carga del arte (todo va dentro del index: imágenes como data URL y mallas en binario)
import * as T from 'three';
import cielo from '../arte/cielo.webp'; import pasto from '../arte/pasto.webp'; import tierra from '../arte/tierra.webp'; import muro from '../arte/muro.webp'; import muroN from '../arte/muro_n.webp';
import piedra from '../arte/piedra.webp'; import corteza from '../arte/corteza.webp'; import hojas from '../arte/hojas.webp'; import flores from '../arte/flores.webp'; import madera from '../arte/madera.webp'; import chapa from '../arte/chapa.webp';
import diarcoT from '../arte/diarco.jpg'; import veraT from '../arte/vera.jpg'; import eiraT from '../arte/eira.jpg'; import benditoT from '../arte/bendito.jpg'; import purificadorT from '../arte/purificador.jpg';
import diarcoB from '../arte/diarco.bin'; import veraB from '../arte/vera.bin'; import eiraB from '../arte/eira.bin'; import benditoB from '../arte/bendito.bin'; import purificadorB from '../arte/purificador.bin'; import META from '../arte/personajes.json';
export const PERSONAJES = { diarco: { nombre: "Di' Arco", bin: diarcoB, tex: 'diarco', ...META.diarco }, vera: { nombre: 'Vera', bin: veraB, tex: 'vera', ...META.vera }, eira: { nombre: '13', bin: eiraB, tex: 'eira', ...META.eira } };
// cuerpos de los enemigos: mismo esqueleto que los personajes, en partes sueltas. mide: las que cuentan para las cápsulas de daño
export const CUERPOS = { bendito: { bin: benditoB, tex: 'bendito', tinta: true, mide: ['cuerpo', 'brazL', 'brazR', 'cab1'], ...META.bendito }, purificador: { bin: purificadorB, tex: 'purificador', mide: ['cuerpo', 'cabeza'], sueltas: ['pluma', 'femur', 'tibia'], ...META.purificador } };
const SRC = { cielo, pasto, tierra, muro, muroN, piedra, corteza, hojas, flores, madera, chapa, diarco: diarcoT, vera: veraT, eira: eiraT, bendito: benditoT, purificador: purificadorT };
export const TEX = {};
export async function cargar(aniso, paso) {
  let n = 0; const L = Object.keys(SRC);
  await Promise.all(L.map(async (k) => {
    const im = new Image(); im.src = SRC[k]; await im.decode();
    const t = new T.Texture(im); t.colorSpace = k === 'muroN' ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = aniso;
    if (k === 'cielo') { t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.anisotropy = 1; }
    else if (k !== 'hojas' && k !== 'flores' && !PERSONAJES[k] && !CUERPOS[k]) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.needsUpdate = true; TEX[k] = t; paso && paso(++n / L.length);
  }));
}
