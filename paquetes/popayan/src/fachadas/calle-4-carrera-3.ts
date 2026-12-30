import { faroles, materas } from './adornos.ts';
import { DOS_PISOS, NARANJA, OCRE, vecina } from './calle-4-oriente.ts';
import { esquinaDeLaCalle4, ZOCALO } from './carrera-3.ts';
import { balcones, barandas, casona, franja, parejos, puertas, rejas, ventanas } from './casona.ts';
import { FLORES, HIERRO } from './colores.ts';
import {
  conMarco,
  deRejaSalida,
  MADERA,
  PIEDRA_CAFE,
  portadaDeArco,
  relieve,
  zocalo,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 4, de la carrera 3 a la 2. Los puestos salen de una serie de fotos de Mapillary de augusto_ibarra
// (07-10-2016), en metros desde el eje de la carrera 3, con ±3 m. Las casas del sur de la carrera 3 hasta la
// mitad de la cuadra se ven de lejos: sus vanos son estimados.

const VERDE_NEGRO = 0x2b3335;
const AZUL_GRIS = 0x7f898d;

const norte = 'calle-4-norte-k3';
const sur = 'calle-4-sur-k3';

const deBalconesConFlores = vecina({
  fila: norte,
  numero: 1,
  altura: DOS_PISOS,
  colores: { carpinteria: VERDE_NEGRO, hierro: VERDE_NEGRO, piedra: VERDE_NEGRO },
  canal: HIERRO,
  detalles: (en) => {
    const altos = en(55.4, 53, 50.6, 44.2, 41.4);
    const bajas = en(55.4, 53, 50.6, 44.2, 41.4);
    return [
      zocalo(AZUL_GRIS),
      ...balcones(altos, { piso: 4, ancho: 1.7, color: VERDE_NEGRO, mensula: false }),
      relieve(altos, 1.8, 3.68, 0.38, 0.6, VERDE_NEGRO),
      ...balcones(en(47.4), { piso: 4, ancho: 3, color: VERDE_NEGRO, mensula: false }),
      relieve(en(47.4), 3.1, 3.6, 0.46, 0.7, VERDE_NEGRO),
      materas(altos, 5, FLORES),
      relieve(altos, 1.5, 6.4, 0.16, 0.15, VERDE_NEGRO),
      ventanas(bajas, 0.9, 2.1, 1.1),
      rejas(bajas, 0.9, 2.1, 1.1),
      relieve(bajas, 1.5, 3, 0.2, 0.25, VERDE_NEGRO),
      puertas(en(47.4), 1.7),
      faroles(en(49, 45.8), 2.5),
    ];
  },
});

const dePuertasOcres = vecina({
  fila: norte,
  numero: 2,
  canal: 0xd9d6cf,
  detalles: (en) => [
    conMarco(en(58.4, 61.4, 64.4), {
      ancho: 1.2,
      base: 0,
      alto: 2.75,
      marco: 0.3,
      piedra: OCRE,
      hoja: 0x7a4a28,
    }),
    ...deRejaSalida(en(68, 70.6, 73.2, 76.4)),
    // La moldura que corre bajo las ventanas.
    relieve(en(71.9), 12, 0.9, 0.08, 0.08),
    faroles(en(65.8), 2.4, 0.7),
  ],
});

const esquinaNoroccidental = vecina({
  fila: norte,
  numero: 3,
  canal: HIERRO,
  detalles: (en) => [
    ventanas(en(93, 89.4, 80.5), 0.9, 2, 1),
    rejas(en(93, 89.4, 80.5), 0.9, 2, 1),
    puertas(en(85), 1.3, 0x7c2f28),
    faroles(en(91.2), 2.5, 0.65),
  ],
});

/** Un piso: se ve de lado en una foto de augusto_ibarra (07-10-2016). Los puestos son estimados. */
const esquinaDeLaTercera = vecina({
  fila: sur,
  numero: 1,
  canal: HIERRO,
  detalles: (en) => [
    zocalo(ZOCALO, 1.15),
    ventanas(en(10, 15.2), 1.2, 2.2, 0.95),
    rejas(en(10, 15.2), 1.2, 2.2, 0.95),
    ventanas(en(7.4, 12.6), 0, 3.1, 0.85, HIERRO),
    faroles(en(5.9, 16.4), 2.6, 0.75),
  ],
});

/** Con su costado por la carrera 3, donde solo llega hasta la casa que sigue. */
const conLaCarrera3 = ([id, receta]: readonly [string, Receta]): readonly [string, Receta] => [
  id,
  {
    ...receta,
    contorno: [
      [-76.6030539, 2.4413058],
      [-76.6029512, 2.4412727],
      [-76.6030153, 2.4410763],
      [-76.6031182, 2.4411102],
    ],
    fachada: {
      ...receta.fachada,
      frentes: [
        ...receta.fachada.frentes,
        { mira: 'occidente', pisos: [], detalles: esquinaDeLaCalle4 },
      ],
    },
  },
];

/** También de un piso, en la misma foto: el portón de dintel rojizo se ve; lo demás es estimado. */
const delDintelRojizo = vecina({
  fila: sur,
  numero: 2,
  canal: HIERRO,
  detalles: (en) => [
    ventanas(en(20.6), 0, 2.7, 2.4, MADERA),
    relieve(en(20.6), 2.9, 2.7, 0.3, 0.1, 0x8a5140),
    ...deRejaSalida(en(24.6, 28)),
  ],
});

const baja = vecina({
  fila: sur,
  numero: 3,
  canal: HIERRO,
  detalles: (en) => [...deRejaSalida(en(32.4, 38)), puertas(en(35.3), 1.4, MADERA)],
});

const deLaPortadaTallada = vecina({
  fila: sur,
  numero: 4,
  colores: { carpinteria: 0x25292a },
  canal: HIERRO,
  detalles: (en) => [
    zocalo(AZUL_GRIS),
    ...portadaDeArco(en(48.6)[0] ?? 0, { ancho: 1.5, alto: 2.7, marco: 0.22, piedra: PIEDRA_CAFE }),
    ventanas(en(45.6, 51.8), 0.9, 2.1, 1),
    rejas(en(45.6, 51.8), 0.9, 2.1, 1),
    puertas(en(42, 53.8), 1.3),
    faroles(en(50.4), 2.4, 0.65),
  ],
});

const deZocaloDePiedra = vecina({
  fila: sur,
  numero: 5,
  canal: HIERRO,
  detalles: (en) => [
    zocalo(0xa58a66, 1),
    ...deRejaSalida(en(58.2, 62.2, 66.2)),
    puertas(en(56.2, 60.2, 64.2), 1.1, 0x34383a),
  ],
});

const deLaPuertaRoja = vecina({
  fila: sur,
  numero: 6,
  canal: HIERRO,
  detalles: (en) => [
    puertas(en(70.2), 1.2, 0x8a3626),
    conMarco(en(73), {
      ancho: 1.3,
      base: 0,
      alto: 2.7,
      marco: 0.25,
      piedra: 0x9a6a3c,
      hoja: MADERA,
    }),
    ...deRejaSalida(en(77)),
    faroles(en(71.6), 2.4, 0.7),
  ],
});

const deTresBalcones = vecina({
  fila: sur,
  numero: 7,
  altura: DOS_PISOS,
  detalles: (en) => [
    ...balcones(en(80.6, 83, 85.4), { ancho: 1.5 }),
    franja(3.3, 0.18),
    puertas(en(85.2), 1.9, 0x5a3226),
    ventanas(en(82.8), 0.8, 2, 1),
    rejas(en(82.8), 0.8, 2, 1),
    puertas(en(80.5), 1.1, MADERA),
    faroles(en(86.6), 2.3, 0.7),
  ],
});

const esquinaDePuertasNaranja = vecina({
  fila: sur,
  numero: 8,
  canal: HIERRO,
  detalles: (en) => [
    ...en(88.8, 91.8).flatMap((puesto) => [
      conMarco([puesto], {
        ancho: 1.3,
        base: 0,
        alto: 2.75,
        marco: 0.25,
        piedra: NARANJA,
        hoja: 0x3a2a22,
      }),
      relieve([puesto], 2.1, 3, 0.18, 0.2, NARANJA),
    ]),
    // No se ve en las fotos: supone que sigue el ritmo.
    puertas(en(94.4), 1.2, MADERA),
    { ...barandas(en(88.8), 1.2, 0.05, 2.6, 0), cantidad: 6 },
  ],
});

/**
 * El SENA. En las fotos solo se ve de lejos: un muro blanco más alto que sus vecinas, un alero grande de madera
 * y dos faroles. Los vanos son estimados.
 */
const VANOS_DEL_SENA = parejos(34.6, 7);
const sena = casona(
  8,
  { muro: 0xf3f1ec },
  {
    sur: [
      ventanas(VANOS_DEL_SENA, 4.8, 1.8, 1.1),
      ventanas(
        VANOS_DEL_SENA.filter((_, i) => i !== 3),
        1,
        1.9,
        1.1,
      ),
      puertas([0], 1.9, MADERA),
      faroles([-2.2, 2.2], 2.8, 0.7),
    ],
  },
);

export const calle4Carrera3: Readonly<Record<string, Receta>> = Object.fromEntries([
  ['conjunto-19746647', sena] as const,
  deBalconesConFlores,
  dePuertasOcres,
  esquinaNoroccidental,
  conLaCarrera3(esquinaDeLaTercera),
  delDintelRojizo,
  baja,
  deLaPortadaTallada,
  deZocaloDePiedra,
  deLaPuertaRoja,
  deTresBalcones,
  esquinaDePuertasNaranja,
]);
