import { crearProyeccion, crearTerreno, type Revestimiento, type Suelo } from '@popatown/core';
import { PORTADA } from '../fachadas/convento-planta.ts';
import { LARGO_DEL_MURO } from '../fachadas/portada-del-convento.ts';
import {
  ALTO_DEL_ZOCALO,
  enSanFrancisco,
  lote,
  rectangulo,
} from '../fachadas/san-francisco-planta.ts';
import { ORIGEN } from '../origen.ts';
import { terreno } from '../terreno.ts';

// La plazoleta de San Francisco, el antejardín del convento y la piedra del costado de la iglesia. Lo que hay es lo
// que se ve en un video de Alejandro (31-12-2026); antes se habían mirado fotos de Bernard Gagnon (19-01-2020) y
// Xemenendura (16-07-2025). Los bordes de afuera salen del mapa y las demás medidas son estimadas.

const ARENISCA = 0xaea297;

// --- La plazoleta ---

/** Donde empieza la plataforma, alejándose de la calle 4. */
export const BORDE_SUR = 4.7;
const ALTO_DE_LA_PLATAFORMA = 0.18;
/** Sus esquinas: el lado de la iglesia va un poco sesgado. `n` la encoge por todos los lados. */
const plataforma = (n: number) =>
  lote([
    [BORDE_SUR + n, -8.4 - n],
    [22.4 - n, -10.4 - n],
    [22.4 - n, -29.2 + n],
    [BORDE_SUR + n, -29.2 + n],
  ]);

/** La franja junto al andén: losas rojizas con cuadros de piedra redonda. */
const FRANJA = { ancho: [0.6, 2.7], largo: [0.4, 26.2], cada: 1.62 } as const;
const [ORILLA, FONDO] = FRANJA.ancho;
const MITAD = (ORILLA + FONDO) / 2;
const ejeDeLaFranja = [enSanFrancisco(MITAD, 0), enSanFrancisco(MITAD, -29)];
const CUADROS = Math.floor((FRANJA.largo[1] - FRANJA.largo[0]) / FRANJA.cada);

const plazoleta: readonly Suelo[] = [
  {
    id: 'san-francisco-plazoleta',
    superficie: 'piedra',
    contorno: rectangulo([0.6, 24.5], [0, -29.6]),
    color: 0xa1968a,
    dibujo: { cual: 'losa-grande', eje: [enSanFrancisco(0, -4), enSanFrancisco(24, -4)] },
  },
  {
    id: 'san-francisco-franja',
    superficie: 'piedra',
    contorno: rectangulo(FRANJA.ancho, [-FRANJA.largo[0], -FRANJA.largo[1]]),
    color: 0xa67e6d,
    dibujo: { cual: 'losa', eje: ejeDeLaFranja },
  },
  // La línea de losas grises que la separa de la plaza.
  {
    id: 'san-francisco-orilla-de-la-franja',
    superficie: 'piedra',
    contorno: rectangulo([FONDO, FONDO + 0.22], [0, -29.6]),
    color: 0x918d86,
  },
  ...Array.from({ length: CUADROS }, (_, i): Suelo => {
    const desde = FRANJA.largo[0] + (i + 0.3) * FRANJA.cada;
    return {
      id: `san-francisco-cuadro-${i + 1}`,
      superficie: 'piedra',
      contorno: rectangulo([ORILLA + 0.3, FONDO - 0.42], [-desde, -desde - 0.85]),
      color: 0x74736d,
      dibujo: { cual: 'empedrado', eje: ejeDeLaFranja },
    };
  }),
  {
    id: 'san-francisco-borde-de-la-plataforma',
    superficie: 'piedra',
    contorno: plataforma(0),
    nivel: ALTO_DE_LA_PLATAFORMA,
    color: 0xb0a28a,
  },
  {
    id: 'san-francisco-plataforma',
    superficie: 'piedra',
    contorno: plataforma(0.32),
    nivel: ALTO_DE_LA_PLATAFORMA,
    color: 0x9a9791,
    dibujo: { cual: 'losa-grande', eje: [enSanFrancisco(12, 0), enSanFrancisco(12, -29)] },
  },
];

// --- El convento ---

const antejardin: readonly Suelo[] = [
  {
    id: 'san-francisco-antejardin',
    superficie: 'piedra',
    // Se mete en el corredor del convento.
    contorno: lote([
      [0.4, 56.6],
      [4.8, 56.6],
      [4.8, 58.4],
      [7.8, 61.2],
      [14.4, 61.2],
      [14.4, 100.2],
      [0.4, 100.2],
    ]),
    color: 0x8f6c60,
    dibujo: {
      cual: 'ladrillito',
      eje: [enSanFrancisco(6, 61), enSanFrancisco(6, 100)],
    },
  },
  {
    id: 'san-francisco-entrada',
    superficie: 'piedra',
    contorno: rectangulo([0.4, 13.5], [79.2, 82.2]),
    color: 0xa39d92,
    dibujo: { cual: 'losa', eje: [enSanFrancisco(0, 80.7), enSanFrancisco(11, 80.7)] },
  },
];

/** El andén llega hasta el muro pintado: en el mapa, lo que queda entre los dos es pasto. Va debajo del andén de la calle. */
export const alPieDelMuro: Suelo = {
  id: 'san-francisco-pie-del-muro',
  superficie: 'anden',
  contorno: rectangulo([-4.2, 0.6], [PORTADA.occidente, PORTADA.occidente + LARGO_DEL_MURO]),
};

export const plazoletaDeSanFrancisco: readonly Suelo[] = [...plazoleta, ...antejardin];

// --- La piedra de la calle 4 ---

/** Un paño de bloques contra el muro. `hondo` va de la esquina hacia el occidente. */
const pano = (
  id: string,
  [desde, hasta]: readonly [number, number],
  [abajo, arriba]: readonly [number, number],
  sale: number,
): Revestimiento => ({
  id: `san-francisco-piedra-${id}`,
  filas: [abajo, arriba].map((altura) =>
    [hasta, desde].map((hondo) => ({
      en: enSanFrancisco(-sale, hondo),
      altura: altura + PIE,
      enDibujo: [60 - hondo, altura] as const,
    })),
  ),
  color: ARENISCA,
  dibujo: 'sillar',
});
const proyeccion = crearProyeccion(ORIGEN);
const { terrenoEn } = crearTerreno(terreno, proyeccion);
const enElAnden = (hondo: number) => terrenoEn(proyeccion.aMetros(enSanFrancisco(0, hondo)));
/** Metros sobre el origen a los que se para la iglesia: los de su esquina, que es lo más alto de la calle 4. */
const PIE = enElAnden(0);
/** Las gradas en que sube la piedra hacia la esquina: hasta dónde llega cada una y su altura. */
const GRADAS = [
  [4.6, 1.72],
  [3.9, 2.14],
  [3.1, 2.56],
  [2.3, 2.98],
  [1.2, 3.4],
] as const;
/** El zócalo de la portada de piedra es otro: ahí se corta. */
const TRAMOS = [
  [0, 8.8],
  [14.2, 56.5],
] as const;

/** La calle baja hacia el occidente: la piedra llega hasta donde termina la iglesia, y un poco se entierra. */
const BAJO_EL_ANDEN = enElAnden(TRAMOS[1][1]) - PIE - 0.3;

export const revestimientosDeSanFrancisco: readonly Revestimiento[] = [
  ...TRAMOS.map((tramo, i) =>
    pano(`zocalo-${i + 1}`, tramo, [BAJO_EL_ANDEN, ALTO_DEL_ZOCALO - 0.08], 0.106),
  ),
  ...GRADAS.map(([hasta, alto], i) =>
    pano(
      `esquina-${i + 1}`,
      [0, hasta],
      [i === 0 ? ALTO_DEL_ZOCALO - 0.1 : alto - 0.42, alto],
      0.03,
    ),
  ),
];
