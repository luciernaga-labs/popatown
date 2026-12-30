import type { CuerpoDeAve, Medida, Pieza, Tonos } from '../ciudad/contrato.ts';

/** Las piezas de un ave, cada una desde donde se mueve. Mira hacia +z, con el origen entre los hombros. */
export interface Plumaje {
  readonly cuerpo: readonly Pieza[];
  /** Desde el cuello. */
  readonly cabeza: readonly Pieza[];
  /** Desde donde nace. */
  readonly cola: readonly Pieza[];
  /** Desde el hombro. */
  readonly alaIzquierda: readonly Pieza[];
  readonly alaDerecha: readonly Pieza[];
  /** Las alas recogidas y las patas. En vuelo no se ven. */
  readonly posada: readonly Pieza[];
}

type Corte = readonly [z: number, y: number, radio: number];

/** Radianes de cada franja de la cabeza, de abajo hacia arriba. */
const FRANJAS = [-90, -14, 18, 40, 90].map((grados) => (grados * Math.PI) / 180);

const medir = ({ largo, pico, cabeza, cola, grueso }: CuerpoDeAve) => {
  const tronco = largo - pico.largo - cola.largo - cabeza * 1.6;
  return {
    tronco,
    cuello: [0, grueso * 0.35, tronco * 0.35] as Medida,
    rabadilla: [0, grueso * 0.1, -tronco * 0.6] as Medida,
    hombro: [grueso * 0.75, grueso * 0.35, tronco * 0.12] as Medida,
    /** De donde salen las patas. */
    cadera: [0, -grueso * 0.75, -tronco * 0.12] as Medida,
  };
};

/** Dónde nace cada parte que se mueve. */
export const articulaciones = (cuerpo: CuerpoDeAve) => {
  const { cuello, rabadilla, hombro } = medir(cuerpo);
  return { cuello, rabadilla, hombro };
};

/** Metros del posadero a los hombros, con el cuerpo levantado esos radianes. */
export function alzadaDe(cuerpo: CuerpoDeAve, erguida: number): number {
  const [, y, z] = medir(cuerpo).cadera;
  return cuerpo.patas - y * Math.cos(erguida) - z * Math.sin(erguida);
}

/** Arma un ave con sus medidas. `erguida` son los radianes que se levanta al posarse. */
export function emplumar(cuerpo: CuerpoDeAve, erguida: number, lados: number): Plumaje {
  const { grueso, cabeza, pico, cola, ala, colores, patas } = cuerpo;
  const { tronco, cadera } = medir(cuerpo);
  const { lomo, pecho, vientre = pecho } = colores;

  const franjas = [colores.garganta, colores.antifaz, colores.ceja, colores.gorro];
  const centro: Medida = [0, cabeza * 0.3, cabeza * 0.7];
  const media = (cuerpo.envergadura - grueso * 1.5) / 2;
  const alas = [1, -1].map((cual) => abrirAla(ala, media, colores, cual));
  // Las patas van en el modelo inclinadas al revés: con el cuerpo levantado quedan a plomo.
  const pie = (x: number): Medida => [
    x,
    cadera[1] - patas * Math.cos(erguida),
    cadera[2] - patas * Math.sin(erguida),
  ];
  const punta = -tronco * 0.6 - Math.min(cola.largo * 0.3, tronco * 0.5);
  return {
    cuerpo: [
      tubo(
        [
          [tronco * 0.42, grueso * 0.4, cabeza * 0.75],
          [tronco * 0.18, grueso * 0.05, grueso * 0.95],
          [-tronco * 0.14, 0, grueso * 0.97],
        ],
        lados,
        pecho,
        { arriba: lomo, abajo: pecho },
      ),
      tubo(
        [
          [-tronco * 0.08, 0, grueso * 0.96],
          [-tronco * 0.38, grueso * 0.05, grueso * 0.7],
          [-tronco * 0.68, grueso * 0.12, grueso * 0.22],
        ],
        lados,
        vientre,
        { arriba: lomo, abajo: vientre },
      ),
    ],
    cabeza: [
      ...franjas.map((color, i): Pieza => {
        const [desde = 0, hasta = 0] = [FRANJAS[i], FRANJAS[i + 1]];
        return {
          forma: 'torno',
          pie: centro,
          perfil: [desde, ...(i === 0 || i === 3 ? [(desde + hasta) / 2] : []), hasta].map(
            (angulo) => [Math.cos(angulo) * cabeza, Math.sin(angulo) * cabeza] as const,
          ),
          lados,
          color: color ?? lomo,
        };
      }),
      tubo(
        [
          [cabeza * 1.5, cabeza * 0.28, pico.grueso],
          [cabeza * 1.7 + pico.largo * 0.55, cabeza * 0.25, pico.grueso * 0.75],
          [cabeza * 1.7 + pico.largo, cabeza * 0.12, pico.grueso * 0.15],
        ],
        4,
        colores.pico,
      ),
      ...[1, -1].map(
        (cual): Pieza => ({
          forma: 'caja',
          centro: [cabeza * 0.86 * cual, cabeza * 0.36, cabeza * 1.16],
          medidas: [cabeza * 0.2, cabeza * 0.26, cabeza * 0.26],
          color: 0x17110d,
        }),
      ),
    ],
    cola: tenderCola(cola, colores),
    alaIzquierda: alas[0] ?? [],
    alaDerecha: alas[1] ?? [],
    posada: [1, -1].flatMap((cual): Pieza[] => [
      {
        forma: 'lamina',
        filas: [
          [
            [grueso * 0.55 * cual, grueso * 0.92, tronco * 0.2],
            [grueso * 0.4 * cual, grueso * 0.8, -tronco * 0.35],
            [grueso * 0.08 * cual, grueso * 0.32, punta],
          ],
          [
            [grueso * 1.06 * cual, grueso * 0.3, tronco * 0.22],
            [grueso * 0.9 * cual, grueso * 0.25, -tronco * 0.35],
            [grueso * 0.2 * cual, grueso * 0.2, punta],
          ],
          [
            [grueso * 0.98 * cual, -grueso * 0.25, tronco * 0.12],
            [grueso * 0.75 * cual, -grueso * 0.12, -tronco * 0.35],
            [grueso * 0.2 * cual, grueso * 0.1, punta],
          ],
        ],
        color: colores.alas,
      },
      {
        forma: 'tubo',
        puntos: [
          [[grueso * 0.4 * cual, cadera[1] + grueso * 0.2, cadera[2]], grueso * 0.11],
          [pie(grueso * 0.4 * cual), grueso * 0.09],
        ],
        lados: 3,
        color: colores.patas,
      },
    ]),
  };
}

function tubo(cortes: readonly Corte[], lados: number, color: number, tonos?: Tonos): Pieza {
  const puntos = cortes.map(([z, y, radio]) => [[0, y, z], radio] as const);
  return { forma: 'tubo', puntos, lados, color, ...(tonos ? { tonos } : {}) };
}

/** Una tira plana hacia atrás. Cada fila es a qué distancia va y entre qué lados. */
const tira = (
  filas: readonly (readonly [atras: number, desde: number, hasta: number])[],
  color: number,
): Pieza => ({
  forma: 'lamina',
  filas: filas.map(([atras, desde, hasta]): Medida[] => [
    [desde, 0, -atras],
    [hasta, 0, -atras],
  ]),
  color,
});

function tenderCola(
  { largo, ancho, forma }: CuerpoDeAve['cola'],
  { cola, raquetas = cola }: CuerpoDeAve['colores'],
): Pieza[] {
  const medio = ancho / 2;
  if (forma === 'recta') {
    return [
      tira(
        [
          [0, -medio * 0.5, medio * 0.5],
          [largo, -medio, medio],
        ],
        cola,
      ),
    ];
  }
  if (forma === 'horqueta') {
    return [1, -1].map((cual) =>
      tira(
        [
          [0, 0, medio * 0.4 * cual],
          [largo * 0.45, medio * 0.1 * cual, medio * 0.7 * cual],
          [largo, medio * 0.8 * cual, medio * cual],
        ],
        cola,
      ),
    );
  }
  const [pelada, paleta] = [largo * 0.62, largo * 0.82];
  return [
    tira(
      [
        [0, -medio * 0.6, medio * 0.6],
        [largo * 0.35, -medio * 0.75, medio * 0.75],
        [pelada, -medio * 0.4, medio * 0.4],
      ],
      cola,
    ),
    ...[1, -1].flatMap((cual) => {
      const eje = medio * 0.52 * cual;
      const fino = medio * 0.07;
      return [
        tira(
          [
            [pelada * 0.95, medio * 0.3 * cual - fino, medio * 0.3 * cual + fino],
            [paleta, eje - fino, eje + fino],
          ],
          cola,
        ),
        tira(
          [
            [paleta, eje - fino, eje + fino],
            [largo * 0.89, eje - medio * 0.42, eje + medio * 0.42],
            [largo * 0.96, eje - medio * 0.4, eje + medio * 0.4],
            [largo, eje - medio * 0.12, eje + medio * 0.12],
          ],
          raquetas,
        ),
      ];
    }),
  ];
}

/** Un ala desde el hombro, en dos pedazos. */
function abrirAla(
  { ancho, afilada }: CuerpoDeAve['ala'],
  media: number,
  { alas, puntaDeAlas = alas }: CuerpoDeAve['colores'],
  cual: number,
): Pieza[] {
  const enPunta = (0.3 - 0.95 * afilada) * ancho;
  const cortes = {
    hombro: [0, 0, 0.46 * ancho, -0.54 * ancho],
    medio: [media * 0.5, media * 0.03, 0.54 * ancho, -0.46 * ancho],
    punta: [media, 0, enPunta, enPunta - (0.55 - 0.3 * afilada) * ancho],
  } as const;
  const pedazo = (color: number, ...filas: (keyof typeof cortes)[]): Pieza => ({
    forma: 'lamina',
    filas: filas.map((fila): Medida[] => {
      const [lado, sube, adelante, atras] = cortes[fila];
      return [
        [lado * cual, sube, adelante],
        [lado * cual, sube, atras],
      ];
    }),
    color,
  });
  return [pedazo(alas, 'hombro', 'medio'), pedazo(puntaDeAlas, 'medio', 'punta')];
}
