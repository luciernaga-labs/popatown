import type { Modelo, Objeto } from '@popatown/core';
import { faroles } from '../fachadas/adornos.ts';
import { SITIO_DEL_FAROL } from '../suelo/ermita.ts';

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

/**
 * El farol negro de poste que está junto a las gradas de la Ermita. Va apagado, como los de las calles
 * 4 y 5: queda fuera del mapa de luz.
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
        color: 0x1d1d1f,
      },
      ...caja,
    ],
  },
};

export const objetosDeLaErmita: readonly Objeto[] = [
  { id: 'farol-ermita', modelo: 'farol-de-poste', en: SITIO_DEL_FAROL },
];
