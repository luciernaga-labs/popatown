import { crearAzar, type Medida, type Modelo, type Pieza, sumar } from '@popatown/core';
import { type Copa, relleno } from './arboleda.ts';
import { vara } from './formas.ts';

/** Metros de largo de un pedazo de seto. Se pasan un poco para que no quede luz entre dos. */
export const LARGO_SETO = 1.2;

const VERDE_MATA = [0x5f7a3e, 0x78924c] as const;

/** Un seto bajo y recortado, con la tapa irregular. */
const bloques = (cuantos: number, { alza, color }: { alza: number; color: number }): Pieza[] => {
  const azar = crearAzar(1, 'seto', '');
  const largo = LARGO_SETO / cuantos;
  return Array.from({ length: cuantos }, (_, i): Pieza => {
    const alto = (0.36 + azar() * 0.05) * alza;
    return {
      forma: 'caja',
      centro: [(i + 0.5) * largo - LARGO_SETO / 2, alto / 2, (azar() - 0.5) * 0.04],
      medidas: [largo, alto, 0.46 * Math.min(alza, 1.4)],
      tapa: [largo, 0.38 * Math.min(alza, 1.4)],
      color,
    };
  });
};

/** Hojas largas que salen del mismo pie y se doblan hacia afuera. */
const hojas = (cuantas: number): Pieza[] => {
  const azar = crearAzar(1, 'mata', '');
  return Array.from({ length: cuantas }, (_, i): Pieza => {
    const angulo = ((i + azar() * 0.6) / cuantas) * Math.PI * 2;
    const [x, z] = [Math.cos(angulo), Math.sin(angulo)];
    const [largo, alto] = [0.34 + azar() * 0.2, 0.4 + azar() * 0.25];
    const fila = (lejos: number, y: number, ancho: number): Medida[] =>
      [-ancho, ancho].map((lado) => [x * lejos - z * lado, y, z * lejos + x * lado]);
    return {
      forma: 'lamina',
      filas: [fila(0.03, 0, 0.03), fila(largo * 0.5, alto, 0.05), fila(largo, alto * 0.62, 0.006)],
      color: VERDE_MATA[i % 2] ?? VERDE_MATA[0],
    };
  });
};

/** Las del video son verdes con el borde claro: cada hoja va en dos mitades. */
const RAYADA = [0x6f8a58, 0xaab98f] as const;
const hojasRayadas = (cuantas: number, enDos: boolean): Pieza[] => {
  const azar = crearAzar(1, 'mata-rayada', '');
  return Array.from({ length: cuantas }, (_, i) => {
    const angulo = ((i + azar() * 0.7) / cuantas) * Math.PI * 2;
    const [x, z] = [Math.cos(angulo), Math.sin(angulo)];
    const [largo, alto] = [0.26 + azar() * 0.16, 0.16 + azar() * 0.14];
    const en = (lejos: number, y: number, lado: number): Medida => [
      x * lejos - z * lado,
      y,
      z * lejos + x * lado,
    ];
    const tira = (desde: number, hasta: number, color: number): Pieza => ({
      forma: 'lamina',
      filas: [
        [en(0.02, 0, desde), en(0.02, 0, hasta)],
        [en(largo * 0.55, alto, desde), en(largo * 0.55, alto, hasta)],
        [en(largo, alto * 0.45, 0), en(largo, alto * 0.45, 0.003)],
      ],
      color,
    });
    return enDos
      ? [tira(-0.015, 0, RAYADA[0]), tira(0, 0.015, RAYADA[1])]
      : [tira(-0.015, 0.015, RAYADA[i % 2] ?? RAYADA[0])];
  }).flat();
};

/** Azaleas sin recortar, vistas en un video del 31-12-2026: más altas que anchas y cada una distinta. */
const VERDE_AZALEA = [0x86a25c, 0x6f8a4b, 0x5c7440, 0x4a6036] as const;
const ADENTRO_DE_AZALEA = 0x46582f;
const COPAS_DE_AZALEA = [
  {
    alto: 1.05,
    bolas: [
      [0, 0.56, 0, 0.44],
      [0.36, 0.36, 0.12, 0.34],
      [-0.32, 0.38, -0.14, 0.36],
    ],
  },
  {
    alto: 0.9,
    bolas: [
      [0.12, 0.5, 0.05, 0.44],
      [-0.42, 0.36, 0.1, 0.36],
      [0.44, 0.34, -0.16, 0.32],
    ],
  },
] as const satisfies readonly Copa[];

/** Ramitas de hojas pequeñas que miran hacia afuera. */
const ramitas = ({ alto, bolas }: Copa, porBola: number, mide: number): Pieza[] =>
  bolas.flatMap(([bx, by, bz, radio], bola) => {
    const azar = crearAzar(1, 'azalea', `${alto}-${bola}`);
    const [cx, cy, cz] = [bx * alto, by * alto, bz * alto];
    return Array.from({ length: porBola }, (_, i): Pieza => {
      const arriba = 1 - ((i + 0.5) / porBola) * 1.7;
      const vuelta = i * 2.4 + azar() * 0.6;
      const plano = Math.sqrt(Math.max(1 - arriba * arriba, 0));
      const [x, z] = [Math.cos(vuelta), Math.sin(vuelta)];
      const lejos = radio * alto * (0.68 + azar() * 0.34);
      const afuera: Medida = [x * plano, arriba, z * plano];
      const pie = sumar([cx, cy, cz], afuera, lejos);
      // Va recostada sobre la mata, con la punta levantada: por eso le basta una cara.
      const deLado: Medida = [-z, 0, x];
      const haciaArriba: Medida = [-x * arriba, plano, -z * arriba];
      const gira = (azar() - 0.5) * 2.6;
      const [cos, sen] = [Math.cos(gira), Math.sin(gira)];
      const largo = mide * (0.8 + azar() * 0.6);
      const eje = sumar(sumar([0, 0, 0], haciaArriba, cos), deLado, sen);
      const traves = sumar(sumar([0, 0, 0], deLado, cos), haciaArriba, -sen);
      const punta = sumar(sumar(pie, eje, largo), afuera, largo * 0.5);
      const medio = (lado: number) =>
        sumar(sumar(sumar(pie, eje, largo * 0.5), afuera, largo * 0.2), traves, lado * mide);
      // Las de arriba son las nuevas, más claras.
      const tono = Math.min(Math.floor((1 - arriba) * 1.5 + azar() * 1.6), VERDE_AZALEA.length - 1);
      return {
        forma: 'lamina',
        filas: [
          [pie, medio(0.3)],
          [medio(-0.3), punta],
        ],
        color: VERDE_AZALEA[tono] ?? VERDE_AZALEA[0],
        desde: [cx, cy, cz],
      };
    });
  });

/** Pocas flores, asomadas entre las hojas. */
export const flores = (
  { alto, bolas }: Copa,
  cuantas: number,
  color: number,
  lado: number,
): Pieza[] => {
  const azar = crearAzar(1, 'flor-de-azalea', String(color));
  return Array.from({ length: cuantas }, (_, i): Pieza => {
    const [bx, by, bz, radio] = bolas[i % bolas.length] ?? [0, 0.5, 0, 0.4];
    const [vuelta, sube] = [i * 2.4 + azar(), 0.1 + azar() * 0.8];
    const [x, z] = [Math.cos(vuelta) * Math.cos(sube), Math.sin(vuelta) * Math.cos(sube)];
    const lejos = radio * alto * 1.12;
    const [cx, cy, cz] = [
      bx * alto + x * lejos,
      by * alto + Math.sin(sube) * lejos,
      bz * alto + z * lejos,
    ];
    return {
      forma: 'lamina',
      filas: [
        [
          [cx, cy + lado, cz],
          [cx - z * lado, cy, cz + x * lado],
        ],
        [
          [cx + z * lado, cy, cz - x * lado],
          [cx, cy - lado, cz],
        ],
      ],
      color,
      desde: [bx * alto, by * alto, bz * alto],
    };
  });
};

const azalea = (copa: Copa, flor?: number): Modelo => {
  const florida = (cuantas: number, lado: number) =>
    flor === undefined ? [] : flores(copa, cuantas, flor, lado);
  return {
    piezas: [
      ...relleno(copa, 6, ADENTRO_DE_AZALEA),
      ...ramitas(copa, 60, 0.17),
      ...florida(11, 0.045),
    ],
    lejos: [
      {
        desde: 12,
        piezas: [
          ...relleno(copa, 4, ADENTRO_DE_AZALEA),
          ...ramitas(copa, 20, 0.28),
          ...florida(6, 0.06),
        ],
      },
      { desde: 30, piezas: relleno({ ...copa, bolas: [[0, 0.5, 0, 0.8]] }, 5, 0x4d6337) },
    ],
  };
};

/** Palma joven de tronco claro y delgado. Va como objeto: un árbol suelto sería otra llamada de dibujo. */
const palmaJoven = (hojasDePalma: number, tramos: number): Pieza[] => {
  const azar = crearAzar(1, 'palma-joven', '');
  const ALTO = 2.5;
  const LARGO = 1.9;
  const verdes = [0x4f6b30, 0x6b8a44] as const;
  return [
    vara(
      [
        [0, 0, 0],
        [0.05, ALTO * 0.5, 0],
        [0, ALTO, 0.02],
      ],
      0.07,
      0xa59f8c,
      6,
    ),
    vara(
      [
        [0, ALTO, 0.02],
        [0, ALTO + 0.45, 0.02],
      ],
      0.06,
      0x7d9a55,
    ),
    ...Array.from({ length: hojasDePalma }, (_, i) => {
      const angulo = i * 2.4 + azar() * 0.3;
      const [x, z] = [Math.cos(angulo), Math.sin(angulo)];
      const sube = 1.25 - (1.1 * i) / hojasDePalma;
      const en = (t: number, lado = 0, cae = 0): Medida => {
        const lejos = LARGO * t * Math.cos(sube * (1 - 0.4 * t));
        const y = ALTO + 0.4 + LARGO * (t * Math.sin(sube) - 0.75 * t * t) - cae;
        return [x * lejos - z * lado, y, z * lejos + x * lado];
      };
      return Array.from({ length: tramos }, (_, k) => {
        const t = 0.14 + (0.86 * k) / tramos;
        const ancho = LARGO * 0.3 * Math.sin(Math.PI * (0.2 + 0.72 * t));
        return [-1, 1].map((signo): Pieza => {
          const punta = en(Math.min(1, t + 1.5 / tramos), signo * ancho, ancho * 0.5);
          return {
            forma: 'lamina',
            filas: [
              [en(t), en(Math.min(1, t + 0.75 / tramos))],
              [punta, [punta[0], punta[1] - 0.004, punta[2]]],
            ],
            color: verdes[(i + k) % 2] ?? verdes[0],
          };
        });
      }).flat();
    }).flat(),
  ];
};

const AMARILLO = { alza: 2.4, color: 0x7b8440 };
const OSCURO = { alza: 3, color: 0x3c4f2a };

export const modelosDeJardin = {
  azalea: azalea(COPAS_DE_AZALEA[0]),
  'azalea-blanca': azalea(COPAS_DE_AZALEA[1], 0xe9e6de),
  'azalea-lila': azalea(COPAS_DE_AZALEA[0], 0xb277b4),
  'mata-rayada': {
    piezas: hojasRayadas(15, true),
    lejos: [{ desde: 12, piezas: hojasRayadas(7, false) }],
  },
  'palma-joven': {
    piezas: palmaJoven(11, 9),
    lejos: [{ desde: 25, piezas: palmaJoven(9, 4) }],
    solidos: [{ en: [0, 0], radio: 0.15 }],
  },
  'seto-amarillo': {
    piezas: bloques(5, AMARILLO),
    lejos: [{ desde: 25, piezas: bloques(1, AMARILLO) }],
    solidos: [-0.35, 0.35].map((x) => ({ en: [x, 0], radio: 0.3 })),
  },
  'seto-oscuro': {
    piezas: bloques(5, OSCURO),
    lejos: [{ desde: 25, piezas: bloques(1, OSCURO) }],
    solidos: [-0.35, 0.35].map((x) => ({ en: [x, 0], radio: 0.3 })),
  },
  mata: { piezas: hojas(11), lejos: [{ desde: 18, piezas: hojas(5) }] },
} as const satisfies Record<string, Modelo>;
