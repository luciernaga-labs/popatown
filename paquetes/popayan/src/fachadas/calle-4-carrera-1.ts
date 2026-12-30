import { faroles, materas } from './adornos.ts';
import { DOS_PISOS, PIEDRA_GRIS, vecina } from './calle-4-oriente.ts';
import { balcones, puertas, rejas, ventanas } from './casona.ts';
import { FLORES, HIERRO } from './colores.ts';
import { conMarco, deRejaSalida, MADERA, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 4, de la carrera 1 a la 1 Este. Los puestos salen de fotos de Mapillary de augusto_ibarra (07-10-2016) y
// kaxtillo (18-02-2016), en metros desde el eje de la carrera 1, con ±3 m. En la acera sur se ven dos casas, no
// tres: el pilar de piedra es de la esquina del frente.

const CAFE = 0x5b2f22;
const CANAL_ROJO = 0x6e3a30;
const LADRILLO = 0x9a705c;
const GRIS = 0x77767a;

const norte = 'calle-4-norte-k1';
const sur = 'calle-4-sur-k1';
const frenteALa1Este = 'calle-4-norte-k1a';

const esquina = vecina({
  fila: norte,
  numero: 1,
  canal: CANAL_ROJO,
  detalles: (en) => [
    zocalo(0xa09a90),
    faroles(en(6.4), 2.5, 0.7),
    puertas(en(8.6), 1.2, CAFE),
    // De aquí a la carrera 1 Este las tapa un camión: su puesto es estimado.
    ...deRejaSalida(en(12, 15.4, 18.8)),
  ],
});

const tapada = vecina({
  fila: norte,
  numero: 2,
  canal: HIERRO,
  detalles: (en) => [
    ventanas(en(25, 33), 0.9, 2, 1.1),
    rejas(en(25, 33), 0.9, 2, 1.1),
    puertas(en(29), 1.3, MADERA),
  ],
});

const larga = vecina({
  fila: norte,
  numero: 3,
  canal: CANAL_ROJO,
  detalles: (en) => [
    zocalo(0xa08a6c, 0.7),
    ...deRejaSalida(en(39.6, 44, 47.2, 53.2, 57.4)),
    puertas(en(50.2, 61.4), 1.2, CAFE),
    relieve(en(61.4), 1.7, 2.7, 0.14, 0.15, 0x3a2a22),
    faroles(en(42, 59.6), 2.6, 0.7),
    // El portón.
    puertas(en(64), 2.6, CAFE),
    relieve(en(64), 3.2, 2.7, 0.16, 0.15, 0x3a2a22),
  ],
});

const deCanalRojo = vecina({
  fila: norte,
  numero: 4,
  canal: CANAL_ROJO,
  detalles: (en) => [
    zocalo(0x9a9184, 0.6),
    ...deRejaSalida(en(67.8, 70.1, 74.6, 76.7, 78.8, 80.9)),
    conMarco(en(72.3), {
      ancho: 1.4,
      base: 0,
      alto: 2.8,
      marco: 0.28,
      piedra: PIEDRA_GRIS,
      hoja: 0x1f1a18,
    }),
    faroles(en(73.5), 2.6, 0.7),
    puertas(en(83.7), 2.2, 0x7a4428),
    relieve(en(83.7), 2.9, 2.7, 0.16, 0.15, 0x5a4334),
  ],
});

const moderna = vecina({
  fila: frenteALa1Este,
  numero: 1,
  altura: 3.4,
  techo: 'plano',
  detalles: (en) => [
    conMarco(en(3), { ancho: 1, base: 0.9, alto: 1.7, marco: 0.18, piedra: LADRILLO }),
    ventanas(en(5.4), 0.9, 1.9, 1.1),
    rejas(en(3, 5.4), 0.9, 1.8, 1),
    conMarco(en(8.2), {
      ancho: 0.95,
      base: 0,
      alto: 2.4,
      marco: 0.25,
      piedra: LADRILLO,
      hoja: CAFE,
    }),
    // El murito de ladrillo que cierra el antejardín.
    relieve(en(4), 5.6, 0, 0.9, 0.5, LADRILLO),
  ],
});

/** El muro del parqueadero. Falta su techo de lámina, que se ve por encima. */
const parqueadero = vecina({
  fila: frenteALa1Este,
  numero: 2,
  altura: 2.9,
  techo: 'plano',
  detalles: (en) => [ventanas(en(12), 0, 2.6, 4, CAFE), faroles(en(15), 2, 0.6)],
});

const deDosPisos = vecina({
  fila: sur,
  numero: 2,
  altura: DOS_PISOS,
  canal: HIERRO,
  detalles: (en) => {
    const altos = en(33.4, 37, 40.8, 44.4, 48, 51.6, 55.2, 58.8, 62.2, 65.4);
    const bajas = en(33.6, 41, 45, 53.4, 57.6, 61.8, 65.4);
    return [
      zocalo(GRIS),
      relieve([0], 36, 3.7, 0.22, 0.14, 0x6d6964),
      ...balcones(altos, { piso: 4, ancho: 1.4, mensula: false, barrotes: 7 }),
      materas(en(37, 44.4, 51.6, 58.8), 5, FLORES),
      ventanas(bajas, 1, 1.9, 1),
      rejas(bajas, 1, 1.9, 1),
      puertas(en(37, 49), 1.2, 0x3a2f2b),
      faroles(en(42.8, 59.6), 2.6, 0.7),
    ];
  },
});

const deUnPiso = vecina({
  fila: sur,
  numero: 1,
  canal: HIERRO,
  detalles: (en) => [
    zocalo(GRIS),
    ventanas(en(9, 15.6, 22.2), 0.9, 2.1, 1),
    rejas(en(9, 15.6, 22.2), 0.9, 2.1, 1),
    puertas(en(29), 1.4, CAFE),
  ],
});

export const calle4Carrera1: Readonly<Record<string, Receta>> = Object.fromEntries([
  esquina,
  tapada,
  larga,
  deCanalRojo,
  moderna,
  parqueadero,
  deUnPiso,
  deDosPisos,
]);
