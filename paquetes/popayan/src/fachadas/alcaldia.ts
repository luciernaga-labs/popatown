import type { Detalle } from '@popatown/core';
import type { Receta } from './receta.ts';

// Medidas de la ficha 06: foto de Herazzini (01-02-2013), escalada con el largo de OpenStreetMap.
// Precisión estimada: 0,2 m. Los balaustres, los faroles y el balcón están pendientes.

/** Metros desde el centro. La portada es el eje 0 y el ritmo se abre a sus lados. */
const VENTANAS = [-15.1, -10.22, -5.34, 5.34, 10.22, 15.1];
const MARCO = { ancho: 0.28 };
/** Lo que se hunde el vidrio del primer piso. Estimado en la ficha. Arriba, desde el parque no se nota. */
const FONDO = 0.35;
/** Centro y ancho de los pilares lisos que separan los siete paños calados del antepecho. */
const MACHONES = [
  [-17.95, 1.5],
  [-12.8, 0.9],
  [-7.75, 0.8],
  [-2.85, 1.2],
  [2.8, 1.1],
  [7.75, 0.8],
  [12.75, 1.2],
  [17.95, 1.4],
] as const;

export const alcaldia: Receta = {
  altura: 10.2,
  fachada: {
    techo: 'teja',
    antepecho: 0.1,
    colores: { muro: 0xf4f3ef, piedra: 0xfaf9f5, carpinteria: 0x2b211c },
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          { tipo: 'relieve', base: 0, alto: 1.26, vuelo: 0.08, color: 0xe4e2db },
          {
            tipo: 'vano',
            en: VENTANAS,
            ancho: 1.1,
            base: 1.45,
            alto: 2.39,
            forma: 'rebajado',
            marco: MARCO,
            fondo: FONDO,
          },
          {
            tipo: 'vano',
            en: VENTANAS,
            ancho: 1.1,
            base: 5.32,
            alto: 2.37,
            forma: 'arco',
            marco: MARCO,
          },
          // Portada: arco de medio punto entre dos pilastras.
          { tipo: 'vano', en: [0], ancho: 1.9, base: 0, alto: 3.95, forma: 'arco', fondo: FONDO },
          {
            tipo: 'relieve',
            en: [-1.18, 1.18],
            ancho: 0.44,
            base: 0,
            alto: 4.65,
            vuelo: 0.15,
            color: 0xfaf9f5,
          },
          // Puerta del balcón. Su medida es estimada.
          {
            tipo: 'vano',
            en: [0],
            ancho: 1.3,
            base: 5.05,
            alto: 2.64,
            forma: 'arco',
            marco: MARCO,
          },
          moldura(4.65, 0.37, 0.2),
          // Une los pasamanos de las ventanas altas.
          moldura(5.9, 0.08, 0.04),
          moldura(8.86, 0.1, 0.06),
          { ...moldura(9.7, 0.5, 0.4), denticulos: true },
          ...MACHONES.map(([en, ancho]) => bloque(en, ancho, 10.3, 0.92)),
          // Pasamanos corrido sobre los machones: entre ellos se ve el cielo.
          bloque(0, 37.3, 11.22, 0.15),
        ],
      },
    ],
  },
};

function moldura(base: number, alto: number, vuelo: number) {
  return { tipo: 'relieve', base, alto, vuelo, color: 0xfaf9f5 } as const;
}

/** Un bloque recto que se sostiene solo encima del muro. */
function bloque(en: number, ancho: number, base: number, alto: number): Detalle {
  const mitad = ancho / 2;
  return {
    tipo: 'silueta',
    en: [en],
    base,
    puntos: [
      [-mitad, 0],
      [-mitad, alto],
      [mitad, alto],
      [mitad, 0],
    ],
    vuelo: 0.05,
    color: 0xfaf9f5,
  };
}
