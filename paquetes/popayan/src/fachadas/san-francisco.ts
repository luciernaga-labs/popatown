import type { Receta } from './receta.ts';
import { cuerposDelCostado } from './san-francisco-costado.ts';
import { frenteAlto, portada } from './san-francisco-frente.ts';
import {
  ALTO_BAJO,
  ALTO_DE_LA_NAVE,
  CONTORNO,
  CREMA,
  EJE,
  FONDO_DEL_REMATE,
  GRUESO,
  MEDIA_NAVE,
  MEDIO_FRENTE,
  PIEDRA,
  PIEDRA_GRIS,
  rectangulo,
} from './san-francisco-planta.ts';
import { torre } from './san-francisco-torre.ts';

// Iglesia de San Francisco. Se miró en fotos de Wikimedia Commons: el frente, en las de Xemenendura (16-07-2025),
// Bernard Gagnon (19-01-2020), Aliman5040 (27-01-2014), Natalia Egas (2012) y MariacamilaT (2010 y 2011); la calle
// 4, el ábside y el patio, en las de Bernard Gagnon.

export const sanFrancisco: Receta = {
  contorno: CONTORNO,
  // Lo que queda detrás de la torre y de la nave no se ve desde la calle: su altura es estimada.
  altura: 6.6,
  fachada: {
    techo: 'teja',
    colores: { muro: CREMA },
    frentes: [],
    ciegos: ['norte', 'sur', 'oriente', 'occidente'],
    cuerpos: [
      {
        contorno: rectangulo([0, MEDIO_FRENTE * 2], [0, GRUESO]),
        altura: ALTO_BAJO,
        techo: 'plano',
        colores: { muro: PIEDRA, techo: PIEDRA_GRIS, piedra: PIEDRA },
        frentes: [{ mira: 'oriente', pisos: [], detalles: portada }],
      },
      {
        contorno: rectangulo([EJE - MEDIA_NAVE, EJE + MEDIA_NAVE], [0, FONDO_DEL_REMATE]),
        desde: ALTO_BAJO,
        altura: ALTO_DE_LA_NAVE,
        techo: 'plano',
        colores: { muro: CREMA, techo: PIEDRA_GRIS, piedra: PIEDRA },
        frentes: [{ mira: 'oriente', pisos: [], detalles: frenteAlto }],
      },
      ...torre,
      ...cuerposDelCostado,
    ],
  },
};
