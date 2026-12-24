// Tacto: qué se siente con cada arma. Acá vive todo lo que no es daño: la patada, el temblor, la luz, el humo, el casquillo, la pausa
// al pegar, lo que empuja y la vibración del teléfono. Si dos armas se sienten iguales, se arregla en esta tabla
//   DE FUEGO   sube y lado: cuánto se levanta y se corre la mira (rad) · emp: la cámara retrocede (m) · fov: golpe de campo visual (°)
//              tr: temblor 0-1 · rol: ladeo (rad) · cul: patada del arma en las manos · vuelve: qué tan lento se acomoda (s)
//              luz: tamaño del fogonazo · humo: volutas · cas: casquillo (b bronce, r rojo) · casT: cuándo salta (s)
//              emj: empujón al cuerpo que recibe · para: pausa al impactar (s) · retro: te empuja para atrás (m/s) · vib: vibración (ms)
//              estela: la bala se ve pasar · cer: a esta distancia o menos pega con todo (m)
export const FUEGO = {
  pistola:     { sube: .038, lado: .012, emp: .022, fov: .9, tr: .16, rol: .006, cul: 24, vuelve: .17, luz: .62, humo: 1, cas: 'b', casT: .02, emj: 1.6, para: .018, retro: 0, vib: 14, estela: .45, cer: 9 },
  revolver:    { sube: .105, lado: .020, emp: .060, fov: 2.4, tr: .40, rol: .016, cul: 46, vuelve: .30, luz: 1.15, humo: 2, cas: null, emj: 3.6, para: .045, retro: .25, vib: 34, estela: .7, cer: 10 },
  escopeta:    { sube: .150, lado: .018, emp: .150, fov: 6.0, tr: .82, rol: .022, cul: 74, vuelve: .40, luz: 1.75, humo: 5, cas: 'r', casT: .30, emj: 9.5, para: .080, retro: 1.0, vib: 70, estela: 0, cer: 4.5 },
  doble:       { sube: .200, lado: .026, emp: .185, fov: 7.2, tr: 1.0, rol: .034, cul: 92, vuelve: .46, luz: 2.1, humo: 7, cas: null, emj: 11.5, para: .095, retro: 1.5, vib: 90, estela: 0, cer: 4.0 },
  rifle:       { sube: .112, lado: .014, emp: .105, fov: 4.2, tr: .56, rol: .012, cul: 60, vuelve: .34, luz: 1.3, humo: 2, cas: 'b', casT: .46, emj: 5.2, para: .060, retro: .55, vib: 48, estela: 1, cer: 60 },
  carabina:    { sube: .082, lado: .016, emp: .070, fov: 3.0, tr: .42, rol: .012, cul: 48, vuelve: .27, luz: 1.05, humo: 2, cas: 'b', casT: .20, emj: 4.0, para: .045, retro: .35, vib: 36, estela: .8, cer: 25 },
  fusil:       { sube: .0215, lado: .017, emp: .030, fov: 1.3, tr: .23, rol: .010, cul: 17, vuelve: .15, luz: .85, humo: 1, cas: 'b', casT: .01, emj: 1.5, para: 0, retro: .10, vib: 12, estela: .8, cer: 20 },
  subfusil:    { sube: .0090, lado: .0075, emp: .009, fov: .3, tr: .07, rol: .003, cul: 9, vuelve: .11, luz: .18, humo: 0, cas: 'b', casT: .01, emj: .7, para: 0, retro: 0, vib: 6, estela: .35, cer: 9 },
  lanzallamas: { sube: .0012, lado: .003, emp: .006, fov: .10, tr: .035, rol: .001, cul: 1.5, vuelve: .1, luz: 0, humo: 0, cas: null, emj: .35, para: 0, retro: .05, vib: 5, estela: 0, cer: 7 },
  arco:        { sube: .012, lado: .004, emp: -.020, fov: -1.4, tr: .05, rol: .004, cul: 4, vuelve: .2, luz: 0, humo: 0, cas: null, emj: 2.2, para: .030, retro: 0, vib: 10, estela: 0, cer: 40 },
  ballesta:    { sube: .034, lado: .006, emp: .030, fov: 1.2, tr: .22, rol: .006, cul: 20, vuelve: .24, luz: 0, humo: 0, cas: null, emj: 4.2, para: .045, retro: .1, vib: 22, estela: 0, cer: 40 }
};
//   CUERPO A CUERPO   para: pausa al pegar · emj: empujón · cam: cuánto acompaña la cámara · fov · tr · rol · vib
//                     corte / hueso / seco: qué suena además del golpe · grave: tono del golpe (menos es más pesado)
//                     salp: cuánta sangre y cómo ('arco' sigue el filo, 'chorro' sale derecho, 'poca')
const FAM = {
  punos:    { para: .036, emj: 1.5, cam: .55, fov: .9, tr: .13, rol: .010, vib: 14, seco: .7, grave: 1.05, salp: 'poca' },
  hachar:   { para: .052, emj: 1.7, cam: .85, fov: 1.4, tr: .22, rol: .018, vib: 22, corte: .8, grave: 1, salp: 'arco' },
  maza:     { para: .056, emj: 2.5, cam: .95, fov: 1.7, tr: .28, rol: .016, vib: 26, hueso: .8, grave: .95, salp: 'poca' },
  bate:     { para: .062, emj: 3.6, cam: 1.15, fov: 2.0, tr: .32, rol: .024, vib: 30, hueso: .6, grave: .86, salp: 'poca' },
  pesada:   { para: .100, emj: 6.2, cam: 1.9, fov: 3.6, tr: .62, rol: .034, vib: 55, hueso: 1, grave: .66, salp: 'chorro' },
  katana:   { para: .044, emj: .9, cam: .80, fov: 1.2, tr: .14, rol: .022, vib: 18, corte: 1.1, grave: 1.18, salp: 'arco' },
  lanza:    { para: .048, emj: 2.6, cam: .80, fov: 2.0, tr: .20, rol: .004, vib: 22, corte: .7, grave: 1.05, salp: 'chorro' },
  cuchillo: { para: .028, emj: .6, cam: .45, fov: .7, tr: .09, rol: .010, vib: 10, corte: .9, grave: 1.25, salp: 'chorro' },
  punzon:   { para: .026, emj: .5, cam: .42, fov: .8, tr: .08, rol: .006, vib: 10, corte: .55, grave: 1.3, salp: 'chorro' },
  guadana:  { para: .066, emj: 2.4, cam: 1.25, fov: 1.9, tr: .30, rol: .030, vib: 34, corte: 1.1, grave: .88, salp: 'arco' },
  alabarda: { para: .066, emj: 3.6, cam: 1.25, fov: 2.4, tr: .36, rol: .020, vib: 36, corte: .9, grave: .84, salp: 'arco' }
};
// lo que cambia de cada arma respecto de su familia
const PROPIO = {
  bate_clavos: { corte: .6, salp: 'arco' }, golf: { para: .046, grave: 1.3, emj: 2.0, cam: .8 }, pala: { para: .070, grave: .80, emj: 4.2 }, tabla: { grave: .95, emj: 2.8 }, tabla_clavos: { corte: .6, salp: 'arco' },
  martillo: { para: .060, grave: 1.05, hueso: 1.1, emj: 1.6 }, llave: { grave: 1.08 }, sarten: { para: .066, grave: .9, emj: 3.0, fov: 2.2 }, tubo: { para: .064, grave: .86 }, rodillo: { grave: 1.1, para: .044 }, porra: { para: .040, grave: 1.15, emj: 1.8 },
  hacha_bombero: { corte: 1, salp: 'arco', para: .105 }, hacha_grimes: { para: .078, emj: 3.0, grave: .82, cam: 1.3, tr: .36 }, hacha_mano: { para: .050 }, pico: { corte: .8, para: .110, emj: 5.0 }, cuchilla: { para: .042, grave: .95, emj: 1.2 }, facon: { para: .036, emj: .9 }, navaja: { para: .022 }
};
const NADA = FAM.maza;
export const tactoGolpe = (A) => A.tac || (A.tac = { ...(FAM[A.fam] || NADA), ...(PROPIO[A.id] || {}) });
export const vibra = (J, ms) => { if (ms > 0 && J.op.vibra && navigator.vibrate) navigator.vibrate(ms); };
