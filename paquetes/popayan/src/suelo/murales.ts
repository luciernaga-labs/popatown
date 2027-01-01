import {
  crearAzar,
  crearProyeccion,
  crearTerreno,
  type PuntaDeRevestimiento,
  type Punto,
  type Revestimiento,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { terreno } from '../terreno.ts';
import { coordenada } from './humilladero.ts';
import {
  FRENTE_DEL_LOTE,
  GRUESO_DEL_MURO,
  MURO_DE_ENFRENTE,
  type Pano,
  panosDe,
} from './occidente.ts';

// Los dos muros de ladrillo pintados de la carrera 11, junto a la calle 4. En dos fotos propias de diciembre de 2026
// están llenos de murales. Las obras no se copian: aquí solo hay manchas de sus colores, puestas al azar, sin figuras
// ni letras.

const { terrenoEn } = crearTerreno(terreno, crearProyeccion(ORIGEN));

const LADRILLO = 'ladrillo-a-la-vista';
const MANCHAS = [0x4f7f86, 0x6d9a74, 0x8c82a4, 0x3f5866, 0xb9c4bc, 0xb27a80, 0x5f93a8] as const;
/** Metros de muro por cada mancha. */
const POR_MANCHA = 1.6;
/** De abajo hacia arriba, cuánto se abre una mancha. */
const PERFIL = [0.25, 0.8, 1, 0.75, 0.2] as const;
/** Metros del muro a la pintura, y de una mancha a la otra. */
const CAPA = 0.02;

/** Lo que se ve de un paño desde uno de sus lados: 1 es el derecho de quien va de la primera punta a la segunda. */
function pintar({ id, puntas: [a, b], tope }: Pano, lado: 1 | -1, fondo: number): Revestimiento[] {
  const azar = crearAzar(1, 'mural', id);
  const largo = Math.hypot(b.x - a.x, b.z - a.z);
  const u = { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo };
  const enElMuro = (s: number, capa: number): Punto => {
    const sale = (GRUESO_DEL_MURO / 2 + CAPA * capa) * lado;
    return { x: a.x + u.x * s - u.z * sale, z: a.z + u.z * s + u.x * sale };
  };
  const punta = (s: number, y: number, capa: number): PuntaDeRevestimiento => {
    const en = enElMuro(s, capa);
    return { en: coordenada([en.x, en.z]), altura: y, enDibujo: [s, y] };
  };
  const pisoEn = (s: number) => terrenoEn(enElMuro(s, 1));
  // Quien mira por el lado derecho tiene la primera punta a su izquierda.
  const fila = (desde: number, hasta: number, y: (s: number) => number, capa: number) =>
    (lado === 1 ? [desde, hasta] : [hasta, desde]).map((s) => punta(s, y(s), capa));
  const manchas = Array.from({ length: Math.round(largo / POR_MANCHA) }, (_, i): Revestimiento => {
    const medio = Math.min(0.9 + azar() * 0.7, largo / 2);
    const centro = Math.min(Math.max((i + azar()) * POR_MANCHA, medio), largo - medio);
    const abajo = Math.max(pisoEn(centro - medio), pisoEn(centro + medio)) + 0.05 + azar() * 0.5;
    const alto = Math.min(0.9 + azar() * 1.3, tope - 0.08 - abajo);
    const corre = (azar() - 0.5) * medio;
    return {
      id: `${id}-mancha-${i + 1}`,
      filas: PERFIL.map((abre, j) => {
        const parte = j / (PERFIL.length - 1);
        const eje = centro + corre * (parte - 0.5);
        const y = abajo + alto * parte;
        const [desde, hasta] = [eje - medio * abre, eje + medio * abre];
        return fila(Math.max(desde, 0), Math.min(hasta, largo), () => y, 2 + (i % 3));
      }),
      color: MANCHAS[Math.floor(azar() * MANCHAS.length)] ?? MANCHAS[0],
      dibujo: LADRILLO,
    };
  });
  return [
    {
      id: `${id}-fondo`,
      filas: [fila(0, largo, pisoEn, 1), fila(0, largo, () => tope, 1)],
      color: fondo,
      dibujo: LADRILLO,
    },
    ...manchas,
  ];
}

/** Lo que da a la carrera 11 y el pedazo que llega a la Casa de la Moneda. */
const POR_LA_CARRERA_11 = FRENTE_DEL_LOTE.slice(-3);

export const murales: readonly Revestimiento[] = [
  ...panosDe('mural-del-lote', POR_LA_CARRERA_11).flatMap((pano) => pintar(pano, -1, 0x7c929c)),
  ...panosDe('mural-de-enfrente', MURO_DE_ENFRENTE).flatMap((pano) => pintar(pano, -1, 0x8d9a86)),
];
