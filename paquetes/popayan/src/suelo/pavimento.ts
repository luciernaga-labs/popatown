import {
  crearProyeccion,
  type DibujoPuesto,
  type Punto,
  type Suelo,
  type Via,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import type { dibujos } from './dibujos.ts';
import { AL_BORDILLO, EN_LA_CALZADA, franja, RAYA_DE_PARE } from './pintura.ts';

// De qué es cada calle y qué lleva pintado, fuera de la avenida de la calle 1. El material sale de OpenStreetMap
// (31-dic-2026) y de fotos; las señales, solo de fotos: propias del proyecto (29-dic-2026) y de Mapillary (2016). Los
// sitios y las medidas son estimados. Lo que se vio y no se pinta: unas letras en la carrera 4 que no se alcanzan a leer.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

/** Lo demás es asfalto. En OpenStreetMap también son de concreto la calle 7 y la calle 8 del norte, que no están aquí. */
export const viasDeConcreto: Readonly<Record<string, Partial<Via>>> = {
  'via-1598011866': { pavimento: 'concreto' },
  'via-566815060': { pavimento: 'concreto' },
};

const CALLE_4_DEL_PARQUE_A_LA_8 = 'via-673991252';
const CALLE_5_DE_LA_9_A_LA_8 = 'via-32405482/8';
const CALLE_5_DE_LA_5_A_LA_4 = 'via-172705872';
const CARRERA_5_DE_LA_6_A_LA_5 = 'via-65583233/2';
const CARRERA_8_DE_LA_5_AL_RIO = 'via-39649708';
const CARRERA_11_DE_LA_6_A_LA_5 = 'via-556761233';

/** Metros a lo largo de la calle y metros a la derecha de su eje. */
type EnLaCalle = readonly [avance: number, lado: number];

interface Calle {
  readonly largo: number;
  readonly ancho: number;
  en(donde: EnLaCalle): Punto;
  /** Metros del comienzo a la punta del trazado más cercana. */
  avanceDe(punto: Punto): number;
}

/** Una calle vista por quien la recorre en el sentido del tránsito: así ninguna flecha queda en contravía. */
function calleDe(vias: readonly Via[], id: string): Calle {
  const via = vias.find((una) => una.id === id);
  if (!via?.transito) throw new Error(`No pasan carros por ${id}`);
  const directa = via.trazado.map(aMetros);
  const puntos = via.transito.sentido === 'vuelta' ? directa.toReversed() : directa;
  let recorrido = 0;
  const lados = puntos.slice(1).flatMap((b, i) => {
    const a = puntos[i] ?? b;
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    const desde = recorrido;
    recorrido += largo;
    return [{ a, desde, u: { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo } }];
  });
  return {
    largo: recorrido,
    ancho: via.ancho,
    avanceDe({ x, z }) {
      const lejos = ({ a }: (typeof lados)[number]) => Math.hypot(a.x - x, a.z - z);
      return lados.toSorted((a, b) => lejos(a) - lejos(b))[0]?.desde ?? 0;
    },
    en([avance, lado]) {
      const tramo = lados.findLast(({ desde }) => desde <= avance) ?? lados[0];
      if (!tramo) throw new Error(`${id} no tiene largo`);
      const { a, desde, u } = tramo;
      const t = avance - desde;
      return { x: a.x + u.x * t - u.z * lado, z: a.z + u.z * t + u.x * lado };
    },
  };
}

const gastada = (cual: keyof typeof dibujos, linea: readonly Punto[]): DibujoPuesto => ({
  cual,
  eje: linea.map(aCoordenada),
});

/** Varias figuras de la misma señal comparten el dibujo: así se unen al repartir el piso. */
const figuras = (
  id: string,
  calle: Calle,
  cuales: readonly (readonly EnLaCalle[])[],
  eje: readonly [desde: number, hasta: number],
): Suelo[] => {
  const dibujo = gastada('pintura-blanca', [calle.en([eje[0], 0]), calle.en([eje[1], 0])]);
  return cuales.map((puntas, i) => ({
    id: `${id}-${i + 1}`,
    ...EN_LA_CALZADA,
    contorno: puntas.map((punta) => aCoordenada(calle.en(punta))),
    dibujo,
  }));
};

interface Flecha {
  /** Metros del comienzo de la calle a la punta. */
  readonly punta: number;
  readonly lado: number;
  readonly largo: number;
  /** Suma un brazo hacia la derecha. */
  readonly dobla?: true;
}

function flecha(id: string, calle: Calle, { punta, lado, largo, dobla }: Flecha): Suelo[] {
  const [medioAsta, medioCabeza, cabeza] = [0.13, 0.55, 1.7];
  const cuello = punta - cabeza;
  const derecha: readonly EnLaCalle[] = [
    [punta, lado],
    [cuello, lado + medioCabeza],
    [cuello, lado + medioAsta],
    [punta - largo, lado + medioAsta],
    [punta - largo, lado - medioAsta],
    [cuello, lado - medioAsta],
    [cuello, lado - medioCabeza],
  ];
  const brazo = punta - largo * 0.62;
  const codo: readonly EnLaCalle[] = [
    [brazo - 0.15, lado],
    [brazo + 0.15, lado],
    [brazo + 0.15, lado + 0.55],
    [brazo + 0.75, lado + 0.55],
    [brazo, lado + 1.15],
    [brazo - 0.75, lado + 0.55],
    [brazo - 0.15, lado + 0.55],
  ];
  return figuras(id, calle, dobla ? [derecha, codo] : [derecha], [punta - largo, punta]);
}

/** Trazos de cada letra en un cuadro de uno por uno: de izquierda a derecha y de abajo hacia arriba. */
type Trazo = readonly [x0: number, y0: number, x1: number, y1: number];
const G = { x: 0.26, y: 0.13 };
const IZQUIERDA: Trazo = [0, 0, G.x, 1];
const ARRIBA: Trazo = [0, 1 - G.y, 1, 1];
const MEDIO: Trazo = [0, 0.46, 1, 0.46 + G.y];
const LETRAS: Readonly<Record<'P' | 'A' | 'R' | 'E', readonly Trazo[]>> = {
  P: [IZQUIERDA, ARRIBA, MEDIO, [1 - G.x, 0.46, 1, 1]],
  A: [IZQUIERDA, ARRIBA, MEDIO, [1 - G.x, 0, 1, 1]],
  R: [IZQUIERDA, ARRIBA, MEDIO, [1 - G.x, 0.46, 1, 1], [0.56, 0, 0.56 + G.x, 0.5]],
  E: [IZQUIERDA, ARRIBA, [0, 0.46, 0.8, 0.46 + G.y], [0, 0, 1, G.y]],
};

/** La palabra PARE, estirada a lo largo para que se lea desde el carro. */
function pare(id: string, calle: Calle, avance: number): Suelo[] {
  const [alto, ancho, entre] = [2.2, 0.55, 0.22];
  const letras = [LETRAS.P, LETRAS.A, LETRAS.R, LETRAS.E];
  const total = letras.length * ancho + (letras.length - 1) * entre;
  const trazos = letras.flatMap((letra, i) =>
    letra.map(([x0, y0, x1, y1]): readonly EnLaCalle[] => {
      const desde = i * (ancho + entre) - total / 2;
      const [a, b] = [desde + x0 * ancho, desde + x1 * ancho];
      const [c, d] = [avance + y0 * alto, avance + y1 * alto];
      return [
        [c, a],
        [d, a],
        [d, b],
        [c, b],
      ];
    }),
  );
  return figuras(id, calle, trazos, [avance, avance + alto]);
}

/** De un bordillo al otro, en ese punto de la calle. */
const atravesada = (calle: Calle, avance: number): readonly Punto[] => {
  const medio = calle.ancho / 2 - AL_BORDILLO;
  return [calle.en([avance, -medio]), calle.en([avance, medio])];
};

/** El recuadro amarillo donde no se puede parar, con sus dos diagonales. */
function recuadro(id: string, centro: Punto, hacia: Punto, medio: readonly [number, number]) {
  const punta = (a: number, b: number): Punto => ({
    x: centro.x + hacia.x * a * medio[0] - hacia.z * b * medio[1],
    z: centro.z + hacia.z * a * medio[0] + hacia.x * b * medio[1],
  });
  const [p, q, r, s] = [punta(-1, -1), punta(1, -1), punta(1, 1), punta(-1, 1)];
  const dibujo = gastada('pintura-amarilla', [p, q]);
  return [
    [p, q],
    [q, r],
    [r, s],
    [s, p],
    [p, r],
    [q, s],
  ].flatMap((linea, i) => franja(`${id}-${i + 1}`, linea, 0.15, { dibujo }));
}

export function senalesDeLasCalles(vias: readonly Via[]): Suelo[] {
  const calle = (id: string) => calleDe(vias, id);
  const calle4 = calle(CALLE_4_DEL_PARQUE_A_LA_8);
  const calle5 = calle(CALLE_5_DE_LA_5_A_LA_4);
  const antesDeLa8 = calle(CALLE_5_DE_LA_9_A_LA_8);
  const carrera5 = calle(CARRERA_5_DE_LA_6_A_LA_5);
  const carrera8 = calle(CARRERA_8_DE_LA_5_AL_RIO);
  const carrera11 = calle(CARRERA_11_DE_LA_6_A_LA_5);
  const enElCruce = calle4.en([calle4.largo, 0]);
  const alCruce = calle4.en([calle4.largo - 1, 0]);
  const lineaDeCebra = atravesada(carrera8, carrera8.avanceDe(enElCruce) - 6.6);
  const alPare = atravesada(carrera5, carrera5.largo - 5.6);
  // La parte derecha que llega a la calle 5: ahí se ven las rayas.
  const rayas = [carrera11.largo - 120, carrera11.largo - 42].map((avance) =>
    carrera11.en([avance, 0]),
  );
  return [
    // Foto propia 19.
    ...flecha('flecha-calle-4', calle4, { punta: 30, lado: 0.2, largo: 6.5 }),
    // Foto propia 03: la esquina de La Cosecha.
    ...recuadro(
      'recuadro-calle-4-carrera-8',
      enElCruce,
      { x: enElCruce.x - alCruce.x, z: enElCruce.z - alCruce.z },
      [2.1, 2.8],
    ),
    ...franja('cebra-pintada-carrera-8', lineaDeCebra, 2.6, {
      dibujo: gastada('cebra', lineaDeCebra),
    }),
    // Mapillary 325403738975184: antes de la carrera 4, que baja hacia la derecha.
    ...flecha('flecha-calle-5-de-frente', calle5, {
      punta: calle5.largo - 10,
      lado: -1.6,
      largo: 4.5,
    }),
    ...flecha('flecha-calle-5-que-dobla', calle5, {
      punta: calle5.largo - 10,
      lado: 1.2,
      largo: 4.5,
      dobla: true,
    }),
    // Mapillary 776760306313736.
    ...pare('pare-calle-5', antesDeLa8, antesDeLa8.largo - 11),
    // Mapillary 246151467303741.
    ...franja('pare-carrera-5', alPare, RAYA_DE_PARE, {
      dibujo: gastada('pintura-blanca', alPare),
    }),
    // Mapillary 844090376183501.
    ...franja('rayas-carrera-11', rayas, 0.5, { dibujo: gastada('raya-de-carril', rayas) }),
  ];
}
