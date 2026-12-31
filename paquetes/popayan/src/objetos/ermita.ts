import type { Medida, Modelo, Objeto, Pieza } from '@popatown/core';
import { faroles } from '../fachadas/adornos.ts';
import { SITIO_DEL_FAROL, SITIOS_DE_LOS_MOJONES } from '../suelo/ermita.ts';

/** Metros. A ojo, comparado con la puerta de la iglesia. */
const POSTE = 2.3;
const CAJA = 0.62;

/** La misma caja de los faroles de pared, sin su brazo. */
const caja = (() => {
  const detalle = faroles([0], 0, CAJA);
  const piezas = detalle.tipo === 'adorno' ? detalle.piezas : [];
  return piezas.flatMap((pieza) =>
    pieza.forma === 'torno' ? [{ ...pieza, pie: [0, POSTE, 0] as const }] : [],
  );
})();

const NEGRO = 0x1d1d1f;
const PIEDRA = 0x8d877c;

/** Cuatro hierros que salen del poste y se enroscan en la punta. Con `alto` negativo abren hacia arriba. */
const volutas = (y: number, alto: number, abierto: number): readonly Pieza[] =>
  [0, 1, 2, 3].map((vuelta): Pieza => {
    const giro = (vuelta * Math.PI) / 2;
    const en = (radio: number, sube: number): Medida => [
      Math.cos(giro) * radio,
      y + alto * sube,
      Math.sin(giro) * radio,
    ];
    return {
      forma: 'tubo',
      puntos: [
        [en(0.03, 1), 0.012],
        [en(abierto * 0.6, 0.55), 0.014],
        [en(abierto, 0.12), 0.014],
        [en(abierto * 0.72, 0), 0.012],
      ],
      lados: 3,
      color: NEGRO,
    };
  });

/**
 * El farol negro de poste que está junto a las gradas de la Ermita.
 */
export const modelosDeLaErmita: Readonly<Record<string, Modelo>> = {
  'farol-de-poste': {
    piezas: [
      {
        forma: 'torno',
        pie: [0, 0, 0],
        perfil: [
          [0.13, 0],
          [0.12, 0.25],
          [0.06, 0.4],
          [0.04, POSTE - 0.1],
          [0.08, POSTE],
          [0, POSTE],
        ],
        lados: 8,
        color: NEGRO,
      },
      { forma: 'caja', centro: [0, 0.07, 0], medidas: [0.42, 0.14, 0.42], color: PIEDRA },
      {
        forma: 'torno',
        pie: [0, POSTE / 2, 0],
        perfil: [
          [0.04, -0.05],
          [0.07, 0],
          [0.04, 0.05],
        ],
        lados: 6,
        color: NEGRO,
      },
      ...volutas(0.14, 0.5, 0.2),
      ...volutas(POSTE - 0.03, -0.32, 0.16),
      {
        forma: 'torno',
        pie: [0, POSTE + CAJA, 0],
        perfil: [
          [0.03, -0.03],
          [0.06, 0.06],
          [0.02, 0.12],
          [0, 0.24],
        ],
        lados: 6,
        color: NEGRO,
      },
      ...caja,
    ],
    focos: [
      {
        grupo: 'calle',
        radio: 8,
        fuerza: 0.7,
        lampara: { altura: POSTE + CAJA * 0.37, radio: CAJA * 0.29 },
      },
    ],
  },
  // Medidas a ojo, contra las gradas.
  'mojon-de-piedra': {
    piezas: [
      {
        forma: 'torno',
        pie: [0, 0, 0],
        perfil: [
          [0.26, 0],
          [0.23, 0.5],
          [0.31, 0.53],
          [0.3, 0.6],
          [0.13, 0.64],
        ],
        lados: 4,
        color: PIEDRA,
      },
      {
        forma: 'torno',
        pie: [0, 0.62, 0],
        perfil: [
          [0.11, 0],
          [0.13, 0.07],
          [0.08, 0.17],
          [0, 0.2],
        ],
        lados: 7,
        color: PIEDRA,
      },
    ],
    solidos: [{ en: [0, 0], radio: 0.2 }],
  },
};

export const objetosDeLaErmita: readonly Objeto[] = [
  { id: 'farol-ermita', modelo: 'farol-de-poste', en: SITIO_DEL_FAROL },
  ...SITIOS_DE_LOS_MOJONES.map((en, i) => ({
    id: `mojon-ermita-${i + 1}`,
    modelo: 'mojon-de-piedra',
    en,
  })),
];
