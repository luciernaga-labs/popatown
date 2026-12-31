import { crearProyeccion, type Modelo, type Objeto, type Pieza } from '@popatown/core';
import { POR_LA_CARRERA, PUESTOS_DE_BALCON } from '../fachadas/casa-mosquera.ts';
import { HIERRO } from '../fachadas/colores.ts';
import { cuadro } from '../fachadas/piezas.ts';
import { ORIGEN } from '../origen.ts';
import { caja } from './formas.ts';

// El sótano de la Casa Mosquera, que asoma donde la carrera 5 baja: una moldura a la altura del piso y tres ventanitas
// enrejadas debajo de los balcones, como en las fotos de Mapillary de kaxtillo (6-02-2017). Los puestos son estimados.

const { aCoordenada } = crearProyeccion(ORIGEN);
/** La esquina de la calle 3 y hacia dónde sigue el muro, en metros desde el parque. */
const ESQUINA = { x: 197.3, z: -104.8 };
const HACIA_LA_CALLE_2 = { x: 0.3288, z: -0.9444 };
const enElMuro = (metros: number, sale: number) =>
  aCoordenada({
    x: ESQUINA.x + HACIA_LA_CALLE_2.x * metros - HACIA_LA_CALLE_2.z * sale,
    z: ESQUINA.z + HACIA_LA_CALLE_2.z * metros + HACIA_LA_CALLE_2.x * sale,
  });

/** Desde dónde se asoma el sótano, contado desde la calle 3, y dónde se para el modelo. */
const [DESDE, PIE] = [36, 48];
/** Metros del andén al piso de la casa, ahí donde se para el modelo. */
export const HASTA_EL_PISO = 3.46;
const MOLDURA = 0xe9e6dd;
const VENTANITA = { ancho: 0.95, alto: 0.75, bajoElPiso: 1.75 } as const;

const correr = (pieza: Pieza, sale: number): Pieza =>
  pieza.forma === 'lamina'
    ? { ...pieza, filas: pieza.filas.map((fila) => fila.map(([x, y]) => [x, y, sale])) }
    : pieza;
const sotano: Modelo = {
  piezas: [
    caja(
      [(DESDE + POR_LA_CARRERA) / 2 - PIE, HASTA_EL_PISO - 0.2, 0.03],
      [POR_LA_CARRERA - DESDE, 0.2, 0.12],
      MOLDURA,
    ),
    ...PUESTOS_DE_BALCON.flatMap((puesto) => {
      const [x, y] = [puesto - PIE, HASTA_EL_PISO - VENTANITA.bajoElPiso];
      const { ancho, alto } = VENTANITA;
      return [
        caja([x, y + alto / 2, 0.01], [ancho + 0.2, alto + 0.2, 0.06], MOLDURA),
        correr(cuadro(x, y, ancho, alto, 0x2b1d19), 0.05),
        ...[-0.36, -0.18, 0, 0.18, 0.36].map((lado) =>
          correr(cuadro(x + lado, y, 0.03, alto, HIERRO), 0.07),
        ),
        correr(cuadro(x, y + alto / 2, ancho, 0.03, HIERRO), 0.075),
      ];
    }),
  ],
};

export const modelosDeLaCasaMosquera: Readonly<Record<string, Modelo>> = {
  'sotano-de-la-casa-mosquera': sotano,
};
export const objetosDeLaCasaMosquera: readonly Objeto[] = [
  {
    id: 'sotano-de-la-casa-mosquera',
    modelo: 'sotano-de-la-casa-mosquera',
    en: enElMuro(PIE, 0.01),
    giro: 109.2,
  },
];
