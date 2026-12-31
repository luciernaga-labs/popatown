import { crearProyeccion, type Medida, type Modelo, type Objeto, type Pieza } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { BORDE_DEL_JARDIN } from '../suelo/humilladero.ts';
import { farol } from './humilladero.ts';
import { LARGO_SETO } from './jardines.ts';

// La terraza del Colegio Mayor y el jardín que baja a la plaza del Humilladero, de fotos propias del proyecto. Las
// formas y los colores son vistos; los sitios y las medidas, estimados.

const { aCoordenada } = crearProyeccion(ORIGEN);
const NEGRO = 0x262729;

const palo = (desde: Medida, hasta: Medida, radio: number, color: number, lados = 4): Pieza => ({
  forma: 'tubo',
  puntos: [
    [desde, radio],
    [hasta, radio],
  ],
  lados,
  color,
});

const SILLAS = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2 + Math.PI / 4);
const mesa = (fina: boolean): Pieza[] => [
  {
    forma: 'torno',
    pie: [0, 0, 0],
    perfil: [
      [0.26, 0],
      [0.04, 0.05],
      [0.04, 0.72],
      [0.42, 0.73],
      [0.42, 0.76],
      [0, 0.76],
    ],
    lados: fina ? 10 : 5,
    color: 0xb9b2a4,
  },
  ...SILLAS.flatMap((giro, i): Pieza[] => {
    const [x, z] = [Math.cos(giro) * 0.85, Math.sin(giro) * 0.85];
    const color = i % 2 ? 0xd6cfbf : 0x8a5a34;
    return [
      { forma: 'caja', centro: [x, 0.44, z], medidas: [0.42, 0.05, 0.42], color },
      {
        forma: 'lamina',
        filas: [0.48, 0.84].map((y): Medida[] =>
          [-0.2, 0.2].map((lado) => [
            Math.cos(giro) * 1.1 - Math.sin(giro) * lado,
            y,
            Math.sin(giro) * 1.1 + Math.cos(giro) * lado,
          ]),
        ),
        color,
      },
      ...(fina
        ? [-0.17, 0.17].map((lado) => palo([x + lado, 0, z], [x + lado, 0.44, z], 0.018, NEGRO, 3))
        : []),
    ];
  }),
];
/** De rayas blancas y negras, que van de borde a borde. */
const RAYAS = 9;
const sombrilla: readonly Pieza[] = [
  palo([0, 0.7, 0], [0, 2.75, 0], 0.03, NEGRO),
  ...Array.from({ length: RAYAS }, (_, i): Pieza => {
    const lado = 1.25;
    const x = (k: number) => -lado + (k / RAYAS) * lado * 2;
    const y = (a: number, b: number) => 2.72 - 0.52 * (Math.max(Math.abs(a), Math.abs(b)) / lado);
    const fila = (z: number): Medida[] => [i, i + 1].map((k) => [x(k), y(x(k), z), z]);
    return {
      forma: 'lamina',
      filas: [-lado, -lado / 2, 0, lado / 2, lado].map(fila),
      color: i % 2 ? 0x1f1f21 : 0xf3f1ea,
    };
  }),
];

/** La caja del farol, con el vidrio amarillento. */
const caja = (en: Medida): Pieza[] => {
  const [base, vidrio, ...tapa] = farol(en).slice(1);
  return base && vidrio ? [base, { ...vidrio, color: 0xb59a55 }, ...tapa] : [];
};
const farolDoble = (): Pieza[] => [
  palo([0, 0, 0], [0, 2.6, 0], 0.045, NEGRO, 6),
  palo([-0.38, 2.55, 0], [0.38, 2.55, 0], 0.025, NEGRO),
  ...caja([-0.38, 2.1, 0]),
  ...caja([0.38, 2.1, 0]),
];

const HOJA = [0x4b6b30, 0x5d7f3a] as const;
/** Un tronco con su copa de hojas que salen de la punta. */
const conPenacho = (
  [x, z]: readonly [number, number],
  alto: number,
  { largo, cae, hojas, ancho }: { largo: number; cae: number; hojas: number; ancho: number },
): Pieza[] => [
  palo([x * 0.3, 0, z * 0.3], [x, alto, z], 0.08, 0x9a8d75, 5),
  ...Array.from({ length: hojas }, (_, i): Pieza => {
    const giro = (i / hojas) * Math.PI * 2 * 2.62;
    const [c, s] = [Math.cos(giro), Math.sin(giro)];
    const sube = i % 3 ? 0.1 : 0.55;
    const fila = (lejos: number, y: number, medio: number): Medida[] =>
      [-medio, medio].map((lado) => [x + c * lejos - s * lado, alto + y, z + s * lejos + c * lado]);
    return {
      forma: 'lamina',
      filas: [
        fila(0, 0, 0.03),
        fila(largo * 0.55, largo * sube, ancho),
        fila(largo, largo * (sube - cae), 0.03),
      ],
      color: HOJA[i % 2] ?? HOJA[0],
    };
  }),
];
const papayo = (hojas: number): Pieza[] => {
  const copa = { largo: 1.25, cae: 0.45, hojas, ancho: 0.34 };
  return [...conPenacho([-0.45, 0.1], 3.1, copa), ...conPenacho([0.5, -0.15], 2.6, copa)];
};
const dracena = (hojas: number): Pieza[] => {
  const copa = { largo: 0.95, cae: 0.9, hojas, ancho: 0.09 };
  return [...conPenacho([0.1, 0], 3.2, copa), ...conPenacho([0.05, 0.05], 2.4, copa)];
};

/** El tronco cortado del jardín, con una mata encima. */
const tronco = (hojas: number): Pieza[] => [
  {
    forma: 'torno',
    pie: [0, 0, 0],
    perfil: [
      [0.36, 0],
      [0.27, 0.25],
      [0.31, 0.8],
      [0, 0.8],
    ],
    lados: 7,
    color: 0x8d7a60,
  },
  ...conPenacho([0, 0], 0.75, { largo: 0.55, cae: 0.5, hojas, ancho: 0.06 }).slice(1),
];

export const modelosDeLaTerraza: Readonly<Record<string, Modelo>> = {
  'mesa-con-sombrilla': {
    piezas: [...mesa(true), ...sombrilla],
    lejos: [{ desde: 30, piezas: [...mesa(false), ...sombrilla] }],
    solidos: [{ en: [0, 0], radio: 1.05 }],
  },
  'mesa-de-la-terraza': {
    piezas: mesa(true),
    lejos: [{ desde: 25, piezas: mesa(false) }],
    solidos: [{ en: [0, 0], radio: 1.05 }],
  },
  'farol-doble': {
    piezas: farolDoble(),
    solidos: [{ en: [0, 0], radio: 0.12 }],
    focos: [-0.38, 0.38].map((x) => ({
      grupo: 'parque',
      en: [x, 0] as const,
      radio: 8,
      fuerza: 0.4,
      lampara: { altura: 2.76, radio: 0.13 },
    })),
  },
  'matera-verde': {
    piezas: [
      { forma: 'caja', centro: [0, 0.22, 0], medidas: [2.2, 0.44, 0.5], color: 0xa9c9b8 },
      ...[-0.7, 0, 0.7].flatMap((x) =>
        conPenacho([0, 0], 0.4, { largo: 0.5, cae: 0.3, hojas: 5, ancho: 0.05 })
          .slice(1)
          .map(
            (pieza): Pieza =>
              pieza.forma === 'lamina'
                ? {
                    ...pieza,
                    filas: pieza.filas.map((fila) =>
                      fila.map(([a, b, c]): Medida => [a + x, b, c]),
                    ),
                  }
                : pieza,
          ),
      ),
    ],
    solidos: [-0.8, 0, 0.8].map((x) => ({ en: [x, 0], radio: 0.35 })),
  },
  tablero: {
    piezas: [-1, 1].map(
      (lado): Pieza => ({
        forma: 'casco',
        cortes: [-0.32, 0.32].map((x) => [
          [x, 0, lado * 0.28],
          [x, 0, lado * 0.25],
          [x, 1.15, 0],
          [x, 1.15, lado * 0.03],
        ]),
        color: 0x232425,
      }),
    ),
    solidos: [{ en: [0, 0], radio: 0.32 }],
  },
  papayo: {
    piezas: papayo(13),
    lejos: [{ desde: 35, piezas: papayo(7) }],
    solidos: [{ en: [0, 0], radio: 0.35 }],
  },
  dracena: {
    piezas: dracena(26),
    lejos: [{ desde: 30, piezas: dracena(12) }],
    solidos: [{ en: [0, 0], radio: 0.2 }],
  },
  'tronco-con-bromelia': { piezas: tronco(12), solidos: [{ en: [0, 0], radio: 0.4 }] },
};

const puestos = (
  [
    ['mesa-con-sombrilla', 79.4, -219, 10],
    ['mesa-con-sombrilla', 81.6, -223.4, 40],
    ['mesa-con-sombrilla', 80.6, -228.6, 75],
    ['mesa-de-la-terraza', 83.4, -219.6, 20],
    ['mesa-de-la-terraza', 78.3, -224.6, 60],
    ['farol-doble', 85.2, -222, 80],
    ['farol-doble', 82.4, -231.9, 40],
    ['matera-verde', 78.6, -216.7, 171],
    ['matera-verde', 80, -231, 135],
    ['tablero', 85.6, -224.6, 80],
    ['papayo', 92.4, -222.8, 0],
    ['papayo', 91.9, -224.6, 130],
    ['caneca', 93.6, -221.4, 0],
    ['dracena', 106.6, -221.6, 0],
    ['dracena', 105.9, -217.6, 70],
    ['banca-de-piedra', 69.2, -235, 17],
    ['tronco-con-bromelia', 69.6, -254, 0],
    // Junto a la carrera 7, detrás del Reloj de Sol.
    ['flores-rojas', 49.8, -264, 0],
    ['flores-rojas', 48.1, -258.6, 110],
    ['poste-de-luz', 91.4, -217.2, 0],
    ['poste-de-luz', 98.6, -228.8, 40],
    ['poste-de-luz', 75.8, -243, 90],
  ] as const
).map(
  ([modelo, x, z, giro], i): Objeto => ({
    id: `terraza-del-colegio-${i + 1}`,
    modelo,
    en: aCoordenada({ x, z }),
    giro,
  }),
);

/** Lo que se repite a lo largo de una línea, corrido a su derecha. */
const alBorde = (
  id: string,
  modelo: string,
  eje: readonly (readonly [number, number])[],
  paso: number,
  lado: number,
): Objeto[] =>
  eje.slice(1).flatMap(([x1, z1], tramo) => {
    const [x0, z0] = eje[tramo] ?? [x1, z1];
    const largo = Math.hypot(x1 - x0, z1 - z0);
    const [dx, dz] = [(x1 - x0) / largo, (z1 - z0) / largo];
    return Array.from({ length: Math.floor(largo / paso) }, (_, i): Objeto => {
      const avance = (i + 0.5) * paso;
      return {
        id: `${id}-${tramo + 1}-${i + 1}`,
        modelo,
        en: aCoordenada({ x: x0 + dx * avance - dz * lado, z: z0 + dz * avance + dx * lado }),
        giro: (Math.atan2(dx, -dz) * 180) / Math.PI + 90 + (modelo === 'mata' ? i * 77 : 0),
      };
    });
  });

export const objetosDeLaTerraza: readonly Objeto[] = [
  ...puestos,
  ...alBorde('seto-del-jardin', 'seto-oscuro', BORDE_DEL_JARDIN, LARGO_SETO * 1.02, -0.6),
  ...alBorde(
    'matas-de-la-bajada',
    'mata',
    [
      [83.1, -241.5],
      [84.8, -257],
      [89.4, -267],
    ],
    0.62,
    0.1,
  ),
];
