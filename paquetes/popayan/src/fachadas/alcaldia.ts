import type { Detalle } from '@popatown/core';
import { banderas, CAUCA, COLOMBIA, faroles } from './adornos.ts';
import type { Receta } from './receta.ts';

// Medidas de la ficha 06: foto de Herazzini (01-02-2013), escalada con el largo de OpenStreetMap.
// Precisión estimada: 0,2 m. Las materas y las placas están pendientes.

/** Metros desde el centro. La portada es el eje 0 y el ritmo se abre a sus lados. */
const VENTANAS = [-15.1, -10.22, -5.34, 5.34, 10.22, 15.1];
const MARCO = { ancho: 0.28 };
/** Lo que se hunde el vidrio. Estimado en la ficha. */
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
/** Centro y ancho de los siete paños calados. */
const PANOS = MACHONES.slice(1).map(([en, ancho], i) => {
  const [antes = 0, anchoAntes = 0] = MACHONES[i] ?? [];
  const [desde, hasta] = [antes + anchoAntes / 2, en - ancho / 2];
  return { en: (desde + hasta) / 2, ancho: hasta - desde };
});

/** Machones de las esquinas, con bola. El izquierdo lo tapa una bandera en la foto. */
const MACHONES_DEL_BALCON: Detalle = {
  tipo: 'adorno',
  en: [-1.36, 1.36],
  base: 5.05,
  separacion: 0.82,
  piezas: [
    { forma: 'caja', centro: [0, 0.55, 0], medidas: [0.2, 1.1, 0.2], color: 0xfaf9f5 },
    {
      forma: 'torno',
      pie: [0, 1.1, 0],
      perfil: [
        [0.05, 0],
        [0.11, 0.12],
        [0, 0.24],
      ],
      lados: 6,
      color: 0xfaf9f5,
    },
  ],
};

/** Altura de la punta, medida en la foto; la salida es estimada. */
const ASTA = { alto: 4.2, sale: 1.3, tela: [0.5, 3.2] } as const;

/** Le faltan sus cruces rojas. Colores a ojo y cortes estimados. */
const POPAYAN = {
  franjas: [0xf2b90c, 0x1f3f94, 0xf2b90c],
  cortes: [
    [0.75, 0.37],
    [0.92, 0.62],
  ],
} as const;

export const alcaldia: Receta = {
  // En OpenStreetMap el frente queda 2,5 m atrás. En la ciudad va a ras de las columnas de Bancolombia,
  // lo confirma Alejandro.
  contorno: [
    [-76.6057936, 2.4418364],
    [-76.6056868, 2.4421567],
    [-76.6048752, 2.4418852],
    [-76.6050166, 2.4414609],
    [-76.6054692, 2.4416115],
    [-76.6054345, 2.4417155],
    [-76.6056417, 2.4417844],
    [-76.6057411, 2.4418175],
    [-76.6057728, 2.441828],
  ],
  altura: 10.2,
  fachada: {
    techo: 'teja',
    // Franja lisa bajo los balaustres. Sus alturas y las del pasamanos las midió Arte en la misma foto.
    antepecho: 0.38,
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
            fondo: FONDO,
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
            fondo: FONDO,
          },
          balaustrada(VENTANAS, 1.45, 0.59),
          balaustrada(VENTANAS, 5.32, 0.66),
          {
            tipo: 'baranda',
            en: [0],
            ancho: 2.85,
            base: 5.05,
            alto: 1.05,
            material: 'balaustres',
            // Estimado.
            vuelo: 0.9,
          },
          // Losa más ancha que la baranda, sobre dos molduras. La forma de abajo es estimada.
          escalon(3.8, 4.76, 0.3, 1),
          escalon(3.4, 4.62, 0.14, 0.65),
          escalon(3, 4.48, 0.14, 0.35),
          MACHONES_DEL_BALCON,
          // El orden del 01-12-2026, en una foto de prensa: Popayán es muy probable; Colombia, probable.
          banderas([-1.1], 5.05, POPAYAN, ASTA),
          banderas([-0.1], 5.05, COLOMBIA, ASTA),
          banderas([0.95], 5.05, CAUCA, ASTA),
          faroles([-17.6, -1.95, 1.95, 17.6], 3.6, 0.7),
          moldura(4.65, 0.37, 0.2),
          // Une los pasamanos de las ventanas altas.
          moldura(5.9, 0.08, 0.04),
          moldura(8.86, 0.1, 0.06),
          // Los dentículos van cada 0,1 m: desde el parque se leen como una línea.
          moldura(9.6, 0.1, 0.2),
          moldura(9.7, 0.5, 0.4),
          ...MACHONES.map(([en, ancho]) => bloque(en, ancho, 10.58, 0.52)),
          // Unos 17 balaustres por paño, contados en el primero, y 20 en el central, que es más ancho.
          ...PANOS.map(
            ({ en, ancho }): Detalle => ({
              tipo: 'baranda',
              en: [en],
              ancho,
              base: 10.58,
              alto: 0.52,
              material: 'balaustres',
              vuelo: 0,
              cantidad: ancho > 4.3 ? 20 : 17,
              sinPasamanos: true,
            }),
          ),
          // Pasamanos corrido sobre los machones: entre ellos se ve el cielo.
          bloque(0, 37.3, 11.1, 0.27),
        ],
      },
    ],
  },
};

function escalon(ancho: number, base: number, alto: number, vuelo: number) {
  return { ...moldura(base, alto, vuelo), en: [0], ancho } as const;
}

/** Baranda blanca al ras de una ventana. */
function balaustrada(en: readonly number[], base: number, alto: number): Detalle {
  return { tipo: 'baranda', en, ancho: 1.1, base, alto, material: 'balaustres', vuelo: 0 };
}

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
