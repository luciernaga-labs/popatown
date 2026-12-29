import type { Detalle } from '@popatown/core';
import { escudos } from './adornos.ts';
import { balconesDelNorte, ventanasDelNorte } from './calle-5-carrera-6.ts';
import { barandas, franja, rejas } from './casona.ts';
import { letreroDeBancolombia } from './letreros.ts';
import type { Receta } from './receta.ts';

// Medidas de la ficha 06, escaladas con el largo de los frentes. Los pilares salen de sus coordenadas;
// lo que dice «estimado», y el ancho y el vuelo de las barandas, no se pudo medir. Los faroles del portal están pendientes.

const MURO = 0xf4f3ef;
const MOLDURA = 0xfaf9f5;
const ZOCALO = 0xe4e2db;
const OSCURO = 0x14171b;
const colores = { muro: MURO, techo: 0x8a5a45, piedra: MOLDURA, carpinteria: 0x2b211c } as const;
/** Metros entre los ejes de dos pilares, en los dos bancos. */
const PASO = 3.35;

const fila = (primero: number, cantidad: number) =>
  Array.from({ length: cantidad }, (_, i) => primero + i * PASO);

const EJES = fila(-10, 7);

/** Metros del filo del andén al muro. Es lo que mide el lado norte antes de su primer quiebre. */
const CORREDOR = 2.5;
const ATRAS = [
  [-76.6057728, 2.441828],
  [-76.6057411, 2.4418175],
  [-76.6056417, 2.4417844],
  [-76.6056974, 2.4416172],
  [-76.6057101, 2.4415791],
  [-76.6057715, 2.4415995],
] as const;

/**
 * Pórtico de doble altura bajo un antepecho ciego. El piso alto vuela sobre el corredor, que empieza
 * contra el costado de la Alcaldía y sigue derecho hasta el portal del Banco de Occidente.
 */
export const bancolombia: Receta = {
  // En OpenStreetMap 14,5 m del frente están 6,2 m atrás. En las fotos el pórtico es recto y corrido.
  contorno: [...ATRAS, [-76.6058417, 2.4416229]],
  altura: 7,
  fachada: {
    techo: 'plano',
    colores,
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          // El ancho de abajo es estimado.
          { tipo: 'vano', en: EJES, ancho: 1.6, base: 0, alto: 2.85, color: OSCURO },
          { tipo: 'vano', en: EJES, ancho: 0.8, base: 3.75, alto: 2.75 },
          barandas(EJES, 1.2, 3.75, 0.9, 0.35),
          // Pilastras planas entre los ejes. Ancho y vuelo estimados.
          { tipo: 'relieve', en: fila(-11.67, 7), ancho: 0.5, base: 0, alto: 7, vuelo: 0.08 },
          pilares(fila(-11.67, 7), 0.7, 0, 7, 1.2, CORREDOR),
        ],
      },
    ],
    cuerpos: [
      {
        contorno: [[-76.6057936, 2.4418364], ...ATRAS, [-76.6058625, 2.4416298]],
        desde: 7,
        altura: 7.8,
        techo: 'plano',
        antepecho: 1.4,
        colores,
        frentes: [
          {
            mira: 'occidente',
            pisos: [],
            detalles: [
              { tipo: 'relieve', base: 7, alto: 0.8, vuelo: 0.25, color: MOLDURA },
              letreroDeBancolombia(0),
              { tipo: 'relieve', base: 9.05, alto: 0.15, vuelo: 0.12, color: MOLDURA },
            ],
          },
        ],
      },
    ],
  },
};

/** Los ocho pilares del portal, desde la esquina norte. */
const PORTAL = fila(-16.18, 8);
const CENTRO_PORTAL = -4.45;
/** Los vanos 1, 2, 6 y 7 del piso alto y el balcón solo del tramo sur. */
const BALCONES = [-14.5, -11.15, 2.25, 5.6, 13.41];

/** Metros del filo del andén al muro del portal. */
const HONDO = 3;
const ALTO_PORTAL = 3.5;
const FONDO_DEL_BANCO = [
  [-76.605796, 2.4415259],
  [-76.6057307, 2.4415041],
  [-76.6057569, 2.4414256],
  [-76.605732, 2.4414173],
  // El muro de la calle 5 va en la línea de la calle ya abierta, 1,4 m más al norte que en OpenStreetMap.
  [-76.6057753, 2.4412872],
  [-76.6059575, 2.4413454],
] as const;

/**
 * Casa de teja con portal en el primer piso y una galería hundida encima. El piso alto vuela sobre el
 * portal, que sigue derecho desde el corredor de Bancolombia: por dentro no hay muro, lo confirma Alejandro.
 */
export const bancoDeOccidente: Receta = {
  // El contorno de OpenStreetMap sin el portal: 24,3 m del frente, desde la esquina norte.
  contorno: [
    [-76.6058369, 2.4416213],
    [-76.6057715, 2.4415995],
    ...FONDO_DEL_BANCO,
    [-76.6059318, 2.4414218],
    [-76.6059062, 2.4414133],
  ],
  altura: ALTO_PORTAL,
  fachada: {
    techo: 'plano',
    colores,
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          // El tamaño de la puerta y de las ventanas es estimado.
          { tipo: 'vano', en: [0], ancho: 1.8, base: 0, alto: 3, forma: 'arco' },
          {
            tipo: 'vano',
            en: [-3, -2, -1, 1, 2, 3].map((vano) => vano * PASO),
            ancho: 1.2,
            base: 0.8,
            alto: 1.8,
          },
          pilares(
            PORTAL.map((en) => en - CENTRO_PORTAL),
            0.73,
            0,
            ALTO_PORTAL,
            0.5,
            HONDO,
          ),
        ],
      },
    ],
    cuerpos: [
      {
        contorno: [[-76.6058625, 2.4416298], [-76.6057715, 2.4415995], ...FONDO_DEL_BANCO],
        desde: ALTO_PORTAL,
        altura: 7,
        techo: 'teja',
        colores,
        frentes: [
          {
            mira: 'occidente',
            pisos: [],
            detalles: [
              // Cornisa gruesa, que se adelanta bajo cada balcón.
              { tipo: 'relieve', base: 3.55, alto: 0.5, vuelo: 0.2, color: MOLDURA },
              barandas(BALCONES, 1.7, 4.1, 1, 0.5),
              // La galería va entre pilares.
              barandas([-7.79], 2.8, 4.1, 1, 0),
              barandas([-4.455], 2.85, 4.1, 1, 0),
              barandas([-1.11], 2.8, 4.1, 1, 0),
              // Escudo de piedra junto a la calle 5. Sin talla.
              escudos([16.02], 2.05, 0.9, 1.1, 0xb9b4aa),
              // Galería abierta sobre los vanos 3, 4 y 5. El fondo es estimado.
              {
                tipo: 'vano',
                en: [CENTRO_PORTAL],
                ancho: 9.5,
                base: 4.1,
                alto: 2.1,
                fondo: 2,
                color: MURO,
              },
              pilares([-6.13, -2.78], 0.5, 4.1, 2.1),
              { tipo: 'vano', en: BALCONES, ancho: 1.1, base: 4.1, alto: 2.1, fondo: 0.3 },
              // Tramo sur, sin portal: el muro de abajo está en el mismo plano. Ventana de reja con marco, en
              // una foto de kaxtillo (29-07-2016). Su puesto es estimado.
              {
                tipo: 'vano',
                en: [13.41],
                ancho: 0.95,
                base: 1.35,
                alto: 1.85,
                fondo: 0.25,
                marco: { ancho: 0.15 },
              },
              rejas([13.41], 1.35, 1.85, 0.95),
              zocalo(7.67, 16.67),
            ],
          },
          {
            // Sobre la calle 5 el muro sigue liso, sin portal. Puestos medidos en fotos de kaxtillo
            // (29-07-2016), con ±1,5 m.
            mira: 'sur',
            pisos: [],
            detalles: [
              franja(3.6, 0.3, 0.1),
              ...balconesDelNorte([-3.7, 0.6, 5.7]),
              ...ventanasDelNorte([-8, -3.7, 0.6, 5.7]),
              { tipo: 'relieve', base: 0, alto: 0.9, vuelo: 0.05, color: ZOCALO },
            ],
          },
        ],
      },
    ],
  },
};

/** Pilares cuadrados con la cara a ras del filo del portal, que está a esos metros del muro. */
function pilares(
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  pedestal?: number,
  filo = 0,
): Detalle {
  return {
    tipo: 'columna',
    forma: 'cuadrada',
    en,
    ancho,
    base,
    alto,
    ...(pedestal && { pedestal }),
    separacion: filo - ancho / 2,
  };
}

function zocalo(desde: number, hasta: number): Detalle {
  return {
    tipo: 'relieve',
    en: [(desde + hasta) / 2],
    ancho: hasta - desde,
    base: 0,
    alto: 1.2,
    vuelo: 0.05,
    color: ZOCALO,
  };
}
