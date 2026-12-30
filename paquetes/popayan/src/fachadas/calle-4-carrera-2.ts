import { faroles } from './adornos.ts';
import { PIEDRA_GRIS, vecina } from './calle-4-oriente.ts';
import { peldanos, puertas, rejas, ventanas } from './casona.ts';
import { HIERRO } from './colores.ts';
import { conMarco, deRejaSalida, MADERA, portadaDeArco, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 4, de la carrera 2 a la 1: todas de un piso. Los puestos salen de una serie de fotos de Mapillary de
// augusto_ibarra (07-10-2016), en metros desde el eje de la carrera 2, con ±3 m.

const CAFE_ROJO = 0x6f3a2a;
const LADRILLO = 0x86655a;

const norte = 'calle-4-norte-k2';
const sur = 'calle-4-sur-k2';

const conReja = (en: readonly number[]) => [ventanas(en, 0.9, 2, 1), rejas(en, 0.9, 2, 1)];

const esquinaNororiental = vecina({
  fila: norte,
  numero: 1,
  canal: HIERRO,
  detalles: (en) => [
    ...conReja(en(8.5, 12, 14.5, 20.8, 27.7)),
    puertas(en(16.8), 1.2, CAFE_ROJO),
    puertas(en(24.4), 1.2, MADERA),
    faroles(en(10.2, 23), 2.4, 0.65),
  ],
});

const dePuertaDePiedra = vecina({
  fila: norte,
  numero: 2,
  canal: 0xd9d6cf,
  detalles: (en) => [
    ventanas(en(32), 0.4, 2.5, 1.6),
    rejas(en(32), 0.4, 2.5, 1.6),
    puertas(en(34.4), 1.1, CAFE_ROJO),
    conMarco(en(36.2), { ancho: 1, base: 0, alto: 2.7, marco: 0.2, piedra: PIEDRA_GRIS }),
    conMarco(en(38.1), {
      ancho: 1.2,
      base: 0,
      alto: 2.6,
      marco: 0.2,
      piedra: PIEDRA_GRIS,
      hoja: 0x8a5430,
    }),
  ],
});

const deReja = vecina({
  fila: norte,
  numero: 3,
  canal: 0xd9d6cf,
  detalles: (en) => [
    conMarco(en(41), { ancho: 1.1, base: 0, alto: 2.7, marco: 0.18, piedra: PIEDRA_GRIS }),
    faroles(en(39.9), 2.5, 0.65),
    ...conReja(en(43.4, 48.4)),
    relieve(en(43.4, 48.4), 1.5, 0.75, 0.12, 0.2),
    puertas(en(46), 1.2, MADERA),
  ],
});

const deCuatroVentanas = vecina({
  fila: norte,
  numero: 4,
  canal: HIERRO,
  detalles: (en) => [...conReja(en(51.6, 54.2, 58, 61.8)), puertas(en(56, 60), 1.1, MADERA)],
});

/** No es una casa: un muro blanco con un portón de garaje. El lote queda abierto detrás. */
const muroConPorton = vecina({
  fila: norte,
  numero: 5,
  altura: 2.9,
  techo: 'plano',
  detalles: (en) => [
    ventanas(en(69.7), 0, 2.5, 2.8, 0x46505f),
    relieve(en(69.7), 3.2, 2.5, 0.15, 0.08, 0x3a302a),
  ],
});

const dePortadaDePiedra = vecina({
  fila: norte,
  numero: 6,
  canal: HIERRO,
  detalles: (en) => [
    faroles(en(72.2, 83.2), 2.5, 0.7),
    puertas(en(73.6, 78.2), 1.2, CAFE_ROJO),
    ...deRejaSalida(en(75.8, 80.2, 82)),
    ...portadaDeArco(en(84.9)[0] ?? 0, {
      ancho: 1.4,
      alto: 2.7,
      marco: 0.2,
      pilastra: 0.4,
      friso: 0.25,
      piedra: PIEDRA_GRIS,
    }),
  ],
});

const esquinaDeLaPrimera = vecina({
  fila: norte,
  numero: 7,
  canal: HIERRO,
  detalles: (en) => [
    zocalo(0x857867, 1),
    ...conReja(en(88.4, 90.6)),
    puertas(en(94), 1.2, 0x2f2622),
    peldanos(en(94)),
    faroles(en(96.2), 2.5, 0.7),
    ventanas(en(98.2), 0.8, 2.4, 1.3),
    rejas(en(98.2), 0.8, 2.4, 1.3),
  ],
});

const esquinaSuroriental = vecina({
  fila: sur,
  numero: 1,
  canal: HIERRO,
  detalles: (en) => [
    faroles(en(9.4), 2.4, 0.65),
    puertas(en(11), 1.2, 0x9a5a30),
    puertas(en(13.5), 1.2, 0x2b2522),
    ...deRejaSalida(en(15.6, 19.8)),
    puertas(en(17.6), 1.1, 0x8a4e2c),
    // Lo que sigue al occidente no se ve.
    ...deRejaSalida(en(7)),
  ],
});

const angosta = vecina({
  fila: sur,
  numero: 2,
  canal: HIERRO,
  detalles: (en) => [
    puertas(en(25.6, 30.8), 1.1, MADERA),
    ...conReja(en(28.3)),
    faroles(en(27), 2.4, 0.6),
  ],
});

const deLaMitad = vecina({
  fila: sur,
  numero: 3,
  canal: HIERRO,
  detalles: (en) => [...conReja(en(33.8, 37.4, 43, 46.2)), puertas(en(35.6, 40.2), 1.2, MADERA)],
});

const deVentanasSeguidas = vecina({
  fila: sur,
  numero: 4,
  canal: HIERRO,
  detalles: (en) => [...conReja(en(50, 54, 58.8)), puertas(en(52, 56.6), 1.1, MADERA)],
});

const deZocaloDeLadrillo = vecina({
  fila: sur,
  numero: 5,
  canal: HIERRO,
  detalles: (en) => [
    zocalo(LADRILLO),
    ...conReja(en(63.4)),
    puertas(en(61.2), 1.1, MADERA),
    puertas(en(67), 1.4, 0x9a5a30),
    faroles(en(65.4), 2.4, 0.7),
  ],
});

const dePuertaDeArco = vecina({
  fila: sur,
  numero: 6,
  canal: HIERRO,
  detalles: (en) => [
    {
      tipo: 'vano',
      en: en(72.6),
      ancho: 1.1,
      base: 0,
      alto: 2.7,
      forma: 'arco',
      fondo: 0.3,
      color: 0x25201e,
    },
    ...deRejaSalida(en(70.4, 76, 79.4, 82.2)),
    relieve(en(76, 79.4, 82.2), 1.5, 0.95, 0.12, 0.2),
  ],
});

const esquinaDelPilar = vecina({
  fila: sur,
  numero: 7,
  canal: HIERRO,
  detalles: (en) => [
    zocalo(LADRILLO, 1.1),
    ...deRejaSalida(en(87, 94)),
    puertas(en(84.9, 97.6), 1.1, CAFE_ROJO),
    faroles(en(91), 2.5, 0.7),
    // El pilar de piedra de la esquina.
    relieve(en(100.2), 1.3, 0, 4, 0.08, 0x7d6656),
  ],
});

export const calle4Carrera2: Readonly<Record<string, Receta>> = Object.fromEntries([
  esquinaNororiental,
  dePuertaDePiedra,
  deReja,
  deCuatroVentanas,
  muroConPorton,
  dePortadaDePiedra,
  esquinaDeLaPrimera,
  esquinaSuroriental,
  angosta,
  deLaMitad,
  deVentanasSeguidas,
  deZocaloDeLadrillo,
  dePuertaDeArco,
  esquinaDelPilar,
]);
