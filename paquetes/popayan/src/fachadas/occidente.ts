import type { Detalle } from '@popatown/core';
import { bajantes, desagues, faroles, maceteros, matas } from './adornos.ts';
import { balconEsquinero } from './balcon-esquinero.ts';
import {
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  franja,
  PIEDRA,
  parejos,
  peldanos,
  portada,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { acertemos, bancoUnion, camaraDeComercio, juanValdez } from './letreros.ts';
import type { Receta } from './receta.ts';

// Costado occidental, de la ficha 07: fotos de Alejandro (29-12-2026), alejo1595 (2016), kaxtillo (2015) y
// MariacamilaT (2011). El puesto exacto de bajantes y desagües es estimado.
// Los puestos se midieron desde el extremo sur de cada casa, con ±0,7 m; en la casa de la calle 5, ±1,5 m
// arriba y ±2 m abajo. El alero de las cuatro casas es corrido: por eso tienen la misma altura.

const ALTURA = 8.5;
const MATA = { ancho: 1.35, caida: 0.55, flores: 0xc23a34 } as const;
const MADERA = 0x33251d;

const enCalle5 = (puestos: readonly number[]) => desdeLaIzquierda(35.9, puestos);
/** Esquina con la calle 5: mucho muro vacío y muchos locales. */
export const esquinaConLaCalle5: Receta = casona(
  ALTURA,
  { muro: 0xf1eee7, techo: 0x7a5545 },
  {
    oriente: [
      franja(),
      ...balcones(enCalle5([2.3, 9.6, 16.9, 24.3, 33.1])),
      desagues(enCalle5([6, 13.2, 20.6, 28.7]), ALTURA),
      puertas(enCalle5([2.5, 8, 16.5, 24, 28])),
      puertas(enCalle5([12.7]), 0.9),
      ventanas(enCalle5([5.5, 20]), 0.7, 2),
      // Vitrina y ventana angosta. Corridas unos centímetros: con las medidas de la ficha se tocan.
      ventanas(enCalle5([10]), 0.6, 2, 1.4),
      ventanas(enCalle5([11.5]), 0.7, 2, 0.6),
      // Portón con reja y jamba de piedra, junto al lindero.
      puertas(enCalle5([34.4]), 1.7),
      rejas(enCalle5([34.4]), 0, 2.7, 1.7),
      {
        tipo: 'relieve',
        en: enCalle5([34.4]),
        ancho: 2.3,
        base: 0,
        alto: 3,
        vuelo: 0.1,
        borde: 0.3,
        color: PIEDRA,
      },
    ],
    // Se ven ocho balcones y una puerta color ladrillo; los puestos y las otras puertas son estimados.
    sur: [
      franja(),
      ...balcones(parejos(28.7, 9).slice(0, 8)),
      ventanas(parejos(28.7, 9).slice(8), 4.4, 2.4),
      puertas(parejos(28.7, 9).filter((_, i) => [0, 2, 6, 8].includes(i))),
      puertas(parejos(28.7, 9).slice(4, 5), 1.4, 0x8a4a35),
    ],
  },
);

const enDosBalcones = (puestos: readonly number[]) => desdeLaIzquierda(14.6, puestos);
/** La casa angosta de cal rugosa: dos balcones y peldaños de piedra. */
export const casaDeDosBalcones: Receta = casona(
  ALTURA,
  { muro: 0xebe7de, techo: 0x6f4c3e },
  {
    oriente: [
      franja(4.03, 0.2, 0.07),
      ...balcones(enDosBalcones([5.5, 12.1])),
      desagues(enDosBalcones([1.6, 8.8]), ALTURA),
      puertas(enDosBalcones([1.9]), 1.3),
      puertas(enDosBalcones([5.5, 12.1])),
      peldanos(enDosBalcones([1.9, 5.5])),
      rejas(enDosBalcones([12.1]), 0, 2.7, 1.2),
      // Nicho pequeño y alto. Su tamaño es estimado.
      { tipo: 'vano', en: enDosBalcones([3.7]), ancho: 0.9, base: 2.1, alto: 0.4, fondo: 0.2 },
      ventanas(enDosBalcones([8.1]), 0.7, 1.9, 1.3),
      faroles(enDosBalcones([14]), 2.4, 0.7),
      ...enDosBalcones([1.65]).flatMap(acertemos),
      ...enDosBalcones([13.2]).flatMap(bancoUnion),
    ],
  },
);

const EJES_CON_FLORES = desdeLaIzquierda(19.4, [1.6, 5.5, 9.2, 12.9, 16.7]);
const [EJE_1 = 0, EJE_2 = 0, EJE_3 = 0, EJE_4 = 0, EJE_5 = 0] = EJES_CON_FLORES;
const FRANJA_BAJA = 3.55;
const BALCON = { piso: 4.4, ancho: 1.9 };
const ARCO = { ancho: 1.7, base: 0.15, alto: 2.8 };
const VENTANA_BAJA = { ancho: 1.3, base: 0.25, alto: 2.45 };
const NEGRO = 0x1d1917;
/** La hoja del arco: tableros negros sobre madera café, en tres filas. Se dibujan los dos batientes cerrados. */
const TABLEROS: readonly Detalle[] = [
  { tipo: 'relieve', en: [0], ancho: 0.14, base: 0.15, alto: 2.5, vuelo: 0.05, color: NEGRO },
  ...[0.95, 1.7].map(
    (base): Detalle => ({
      tipo: 'relieve',
      en: [0],
      ancho: ARCO.ancho,
      base,
      alto: 0.12,
      vuelo: 0.04,
      color: NEGRO,
    }),
  ),
  ...(
    [
      [0.3, 0.55],
      [1.17, 0.43],
      [1.92, 0.6],
    ] as const
  ).map(
    ([base, alto]): Detalle => ({
      tipo: 'relieve',
      en: [-0.45, 0.45],
      ancho: 0.5,
      base,
      alto,
      vuelo: 0.03,
      color: NEGRO,
    }),
  ),
];

/**
 * Reja de óvalos y flores en todos los balcones, y una puerta en arco en el centro. En la foto cada reja
 * tiene unos 11 óvalos: van 6 porque la casa ya está en su tope de triángulos.
 */
export const casaDeLasFlores: Receta = casona(
  ALTURA,
  { muro: 0xfaf9f5, techo: 0x7f5a49 },
  {
    oriente: [
      franja(FRANJA_BAJA, 0.12, 0.07),
      ...balcones(EJES_CON_FLORES, { ...BALCON, ovalos: true, mensula: false, marco: 0.2 }),
      // Su ménsula lleva una moldura más que las otras y se angosta menos.
      ...[0, 1, 2].map(
        (i): Detalle => ({
          tipo: 'relieve',
          en: EJES_CON_FLORES,
          ancho: 1.75 - i * 0.2,
          base: 4.1 - i * 0.14,
          alto: 0.14,
          vuelo: 0.42 - i * 0.13,
        }),
      ),
      // La primera va pegada al balcón, como en la foto.
      bajantes([EJE_1 + 1.15, (EJE_3 + EJE_4) / 2, (EJE_4 + EJE_5) / 2], ALTURA),
      maceteros(EJES_CON_FLORES, BALCON.piso, MATA.flores),
      puertas([EJE_1, EJE_2, EJE_5]),
      {
        tipo: 'vano',
        en: [EJE_3],
        ...ARCO,
        forma: 'rebajado',
        fondo: 0.3,
        marco: { ancho: 0.3 },
        color: 0x46302a,
        dentro: TABLEROS,
      },
      peldanos([EJE_3], 1.7),
      {
        tipo: 'vano',
        en: [EJE_4],
        ...VENTANA_BAJA,
        fondo: 0.3,
        dentro: [
          {
            ...barandas([0], VENTANA_BAJA.ancho, VENTANA_BAJA.base, VENTANA_BAJA.alto, 0),
            material: 'rombos',
            cantidad: 5,
          },
        ],
      },
      faroles([(EJE_4 + EJE_5) / 2], 2.4, 0.7),
      ...juanValdez((EJE_1 + EJE_2) / 2),
      ...camaraDeComercio(EJE_2 + 1.6),
    ],
  },
);

const enCalle4 = (puestos: readonly number[]) => desdeLaIzquierda(25.1, puestos);
const EJES_AL_NORTE = desdeLaIzquierda(29.5, [2.5, 6.2, 9.9, 13.6, 17.3]);
/** Esquina con la calle 4: portada de piedra, y un paño vacío antes del último balcón. */
export const esquinaConLaCalle4: Receta = casona(
  ALTURA,
  { muro: 0xf6f5f1, techo: 0x7a5545 },
  {
    oriente: [
      franja(),
      ...balcones(enCalle4([4.2, 8.6, 13.2, 20.9])),
      bajantes(enCalle4([10.9, 18.6]), ALTURA),
      matas(enCalle4([13.2]), 5.4, MATA),
      // La puerta verde está bajo el primer balcón; su puesto es estimado.
      puertas(enCalle4([4.2]), 1.2, 0x3f6e48),
      ventanas(enCalle4([9, 13.3]), 0.5, 2.1, 1.2),
      rejas(enCalle4([9, 13.3]), 0.5, 2.1, 1.2),
      ventanas(enCalle4([17.2]), 0.8, 1.7),
      rejas(enCalle4([17.2]), 0.8, 1.7),
      faroles(enCalle4([18.4]), 2.8),
      ...portada(enCalle4([20.9])[0] ?? 0, { piedra: 0x8a7d72 }),
    ],
    // Se ven al menos cinco balcones con flores y otra portada junto a la esquina. Puestos estimados.
    norte: [
      franja(),
      ...balcones(EJES_AL_NORTE),
      matas(EJES_AL_NORTE, 5.4, MATA),
      ...portada(EJES_AL_NORTE[0] ?? 0),
      ventanas(EJES_AL_NORTE.slice(1), 0.5, 2.1),
    ],
  },
);

const CHAFLAN = 1.5;
/** La esquina sur de la calle 5, con su balcón de madera que da la vuelta. Más baja: altura estimada. */
export const balconDeMadera: Receta = {
  ...casona(
    7.5,
    { muro: 0xf3f0ea, techo: 0x74503f },
    {
      oriente: [
        franja(3.5, 0.2, 0.07),
        ...balcones(desdeLaIzquierda(14, [2.6, 5.2, 7.6, 10]), { piso: 3.8, ancho: 1.5 }),
        ventanas(desdeLaIzquierda(14, [12.7]), 3.8, 2.3, 1.05),
        // Se ven locales con puertas angostas; los puestos son estimados.
        puertas(desdeLaIzquierda(14, [2.6, 5.2, 7.6, 10, 12.7])),
        balconEsquinero({
          en: 7,
          piso: 3.8,
          frente: 2.6,
          lado: 5,
          vuelo: 0.9,
          chaflan: CHAFLAN,
          losa: 0xf3f0ea,
          baranda: { color: MADERA, grosor: 0.06, cada: 0.28 },
          tejadillo: { alto: 2.45, color: 0x74503f },
          puerta: MADERA,
        }),
      ],
      // Frente de la calle 5: cantidad y puestos estimados.
      norte: [
        franja(3.5, 0.2, 0.07),
        ventanas(desdeLaIzquierda(11.5, [1.4]), 3.8, 2.3, 1.05),
        ...balcones(desdeLaIzquierda(11.5, [5.6, 8.1, 10.4]), { piso: 3.8, ancho: 1.5 }),
        puertas(desdeLaIzquierda(11.5, [1.4, 5.6, 10.4])),
        ventanas(desdeLaIzquierda(11.5, [8.1]), 0.7, 1.9, 1.3),
      ],
    },
  ),
  // En la foto la esquina está cortada; OpenStreetMap la trae entera. El corte es estimado.
  contorno: [
    [-76.6070672, 2.4416116],
    [-76.6069704, 2.4415745],
    [-76.6069627, 2.4415572],
    [-76.6070091, 2.4414387],
    [-76.607104, 2.4414743],
    [-76.6071177, 2.4414799],
  ],
};
