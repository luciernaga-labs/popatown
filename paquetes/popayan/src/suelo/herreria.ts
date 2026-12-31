import type { Coordenada, PuntaDeRevestimiento, Revestimiento, Suelo, Via } from '@popatown/core';
import { crearProyeccion } from '@popatown/core';
import { PIEDRA_BAJA } from '../fachadas/herreria.ts';
import {
  CONTORNO,
  cuadroDe,
  ENTRADA,
  enLaHerreria,
  GARAJE,
  GRUESO,
  HONDO,
  type Metros,
  MUROS,
  NORTE,
  PILARES,
  PISO,
  PORTICO,
  RADIO,
} from '../fachadas/herreria-planta.ts';
import { asomar } from '../fachadas/piezas.ts';
import { ORIGEN } from '../origen.ts';

// El antejardín del Hotel La Herrería Colonial: el muro bajo de piedra de río que dobla en curva la esquina, los pilares,
// las gradas y lo que hay sembrado. Se ve en las fotos que se citan en `fachadas/herreria-planta.ts`; las alturas del
// muro son estimadas.

const CANTO = 0x8d857a;
const DE_CANTO = { color: CANTO, dibujo: { cual: 'canto-de-rio', costados: true } } as const;
const CESPED = { color: 0x74804c, dibujo: { cual: 'cesped-tupido' } } as const;
const BALDOSA = 0x9b6a52;

/** La franja de un muro: su cara de afuera y, de vuelta, la de adentro. */
function franja(eje: readonly Metros[]): Metros[] {
  const adentro = eje.map(([u, v], i): Metros => {
    const [a, b] = [eje[i - 1] ?? [u, v], eje[i + 1] ?? [u, v]];
    const [du, dv] = [b[0] - a[0], b[1] - a[1]];
    const largo = Math.hypot(du, dv) || 1;
    return [u - (dv / largo) * GRUESO, v + (du / largo) * GRUESO];
  });
  return [...eje, ...adentro.toReversed()];
}

const [AL_ORIENTE, AL_NORTE] = [MUROS[0]?.eje[0]?.[0] ?? 0, MUROS[3]?.eje.at(-1)?.[1] ?? 0];
const GRADAS = 3;
const HUELLA = 0.32;
/** La puerta de la calle 2 queda más alta que el andén. */
const PUERTA_NORTE = { desde: 10.35, hasta: 11.75 } as const;

export const suelosDeLaHerreria: readonly Suelo[] = [
  {
    id: 'herreria-jardin-del-sur',
    superficie: 'pasto',
    contorno: enLaHerreria(cuadroDe([AL_ORIENTE + 0.1, 0.1], [2.5, HONDO])),
    ...CESPED,
  },
  {
    id: 'herreria-jardin-de-la-esquina',
    superficie: 'pasto',
    contorno: enLaHerreria([
      [0.1, 0.55],
      [AL_ORIENTE + 0.1, 0.55],
      [AL_ORIENTE + RADIO * 0.35, AL_NORTE + RADIO * 0.35],
      [AL_ORIENTE + RADIO, AL_NORTE + 0.1],
      [PORTICO.ancho - 0.2, AL_NORTE + 0.1],
      [PORTICO.ancho - 0.2, 0.1],
      [0.1, 0.1],
    ]),
    ...CESPED,
  },
  {
    id: 'herreria-camino',
    superficie: 'piedra',
    contorno: enLaHerreria(cuadroDe([AL_ORIENTE - 0.02, 0.1], [0.6, 2.45])),
    color: BALDOSA,
    dibujo: { cual: 'ladrillito' },
  },
  {
    id: 'herreria-entrada-de-carros',
    superficie: 'piedra',
    contorno: enLaHerreria(cuadroDe([AL_ORIENTE - 0.02, GARAJE.desde + 0.1], [HONDO, GARAJE.fin])),
    color: 0x9d968a,
    dibujo: { cual: 'mamposteria' },
  },
  {
    id: 'herreria-basamento',
    superficie: 'piedra',
    // Lleva dentro al hotel, para que se pare a esta altura.
    contorno: asomar(enLaHerreria(CONTORNO), 0.012),
    cota: PISO,
    ...DE_CANTO,
  },
  {
    id: 'herreria-piso-del-portico',
    superficie: 'piedra',
    contorno: enLaHerreria(cuadroDe([0.02, PORTICO.ancho - 0.1], [0.02, PORTICO.hondo - 0.1])),
    cota: PISO + 0.01,
    color: BALDOSA,
    dibujo: { cual: 'ladrillito' },
  },
  // De abajo hacia arriba: la de encima gana.
  ...Array.from({ length: GRADAS }, (_, i): Suelo => {
    const falta = GRADAS - i;
    const medio = ENTRADA.ancho / 2 + 0.2;
    return {
      id: `herreria-grada-${i + 1}`,
      superficie: 'piedra',
      contorno: enLaHerreria(
        cuadroDe([-HUELLA * falta, 0], [ENTRADA.alSur - medio, ENTRADA.alSur + medio]),
      ),
      cota: PISO - falta * 0.11,
      color: BALDOSA,
    };
  }),
  ...[2, 1].map(
    (falta): Suelo => ({
      id: `herreria-grada-de-la-calle-2-${falta}`,
      superficie: 'piedra',
      contorno: enLaHerreria(cuadroDe([PUERTA_NORTE.desde, PUERTA_NORTE.hasta], [-0.3 * falta, 0])),
      cota: PISO - falta * 0.18,
      color: 0x9d968a,
    }),
  ),
  ...MUROS.map(
    ({ eje, cota }, i): Suelo => ({
      id: `herreria-muro-${i + 1}`,
      superficie: 'piedra',
      contorno: enLaHerreria(franja(eje)),
      cota,
      ...DE_CANTO,
    }),
  ),
  ...PILARES.map(
    ({ en: [u, v], cota }, i): Suelo => ({
      id: `herreria-pilar-${i + 1}`,
      superficie: 'piedra',
      contorno: enLaHerreria(cuadroDe([u - 0.26, u + 0.26], [v - 0.24, v + 0.24])),
      cota,
      ...DE_CANTO,
    }),
  ),
];

// --- La piedra de río del primer piso ---

type Hueco = readonly [desde: number, hasta: number, base: number, tope: number];
interface Pared {
  readonly id: string;
  readonly largo: number;
  readonly tope: number;
  readonly huecos: readonly Hueco[];
  /** De izquierda a derecha de quien la mira, en la planta. */
  readonly en: (lado: number) => Metros;
}
/** Metros que sale la piedra del muro. */
const SALE = 0.03;
const PAREDES: readonly Pared[] = [
  {
    id: 'carrera-5',
    ...PIEDRA_BAJA.oriente,
    en: (lado) => [-SALE, PIEDRA_BAJA.oriente.hasta - lado],
  },
  { id: 'calle-2', ...PIEDRA_BAJA.norte, en: (lado) => [NORTE.desde + lado, -SALE] },
];

export const revestimientosDeLaHerreria: readonly Revestimiento[] = PAREDES.flatMap(
  ({ id, largo, tope, huecos, en }) => {
    const cortes = [0, ...huecos.flatMap((hueco) => hueco.slice(0, 2)), largo];
    return cortes.slice(1).flatMap((hasta, i) => {
      const desde = cortes[i] ?? hasta;
      if (hasta - desde < 0.01) return [];
      const hueco = huecos.find(([a, b]) => a <= desde && b >= hasta);
      const alturas: readonly (readonly [number, number])[] = hueco
        ? [
            [0, hueco[2]],
            [hueco[3], tope],
          ]
        : [[0, tope]];
      return alturas
        .filter(([abajo, arriba]) => arriba - abajo > 0.01)
        .map(([abajo, arriba]): Revestimiento => {
          const fila = (alto: number) =>
            [desde, hasta].map((lado): PuntaDeRevestimiento => {
              const [punto] = enLaHerreria([en(lado)]);
              if (!punto) throw new Error('Falta un punto de la piedra de la Herrería.');
              return { en: punto, altura: PISO + alto, enDibujo: [lado, alto] };
            });
          return {
            id: `herreria-piedra-${id}-${i}-${abajo}`,
            filas: [fila(abajo), fila(arriba)],
            color: CANTO,
            dibujo: 'canto-de-rio',
          };
        });
    });
  },
);

// --- La boca de la calle 2 ---

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);
const HACIA_EL_PUENTE = 'via-713170435';
/** Metros de la esquina al quiebre. Menos que media carrera 5: queda dentro del cruce. */
const EN_EL_CRUCE = 2.2;

/**
 * Las dos mitades de la calle 2 no van sobre la misma línea, y al enderezarlas el quiebre queda a 5 m de la esquina: el
 * andén norte se doblaba ahí. Aquí la calle llega derecha hasta dentro del cruce. Va después de enderezar.
 */
export const llegarDerechoAlCruce = (via: Via): Via => {
  if (via.id !== HACIA_EL_PUENTE) return via;
  const [cruce, quiebre, ...resto] = via.trazado;
  const [sigue] = resto;
  if (!cruce || !quiebre || !sigue) return via;
  const [a, b, c] = [aMetros(cruce), aMetros(quiebre), aMetros(sigue)];
  const largo = Math.hypot(b.x - c.x, b.z - c.z);
  const falta = Math.max(0, Math.hypot(a.x - b.x, a.z - b.z) - EN_EL_CRUCE);
  const corrido: Coordenada = aCoordenada({
    x: b.x + ((b.x - c.x) / largo) * falta,
    z: b.z + ((b.z - c.z) / largo) * falta,
  });
  return { ...via, trazado: [cruce, corrido, ...resto] };
};
