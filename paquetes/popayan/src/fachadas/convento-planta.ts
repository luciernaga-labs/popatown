import { type Coordenada, crearProyeccion, crearTerreno } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { terreno } from '../terreno.ts';
import { enSanFrancisco, lote } from './san-francisco-planta.ts';

// Medidas que comparten las partes del antiguo convento de San Francisco. El borde es el de OpenStreetMap. El retiro
// del segundo piso, el zaguán y los corredores del claustro no están en el mapa: se calcularon en fotos.

/** Metros hacia el occidente, desde el frente de la iglesia, hasta el eje de la puerta del hotel. */
const EJE = 80.7;
/** Metros al norte de la calle 4: donde van los arcos, y el muro que queda detrás del corredor. */
export const FRENTE = 11.6;
export const RETIRO = 2.8;
export const MURO = FRENTE + RETIRO;
export const LARGO = 39.2;

/** Metros al norte de la calle 4, y al oriente del eje de la puerta. */
export const enElHotel = (norte: number, oriente: number): Coordenada =>
  enSanFrancisco(norte, EJE - oriente);
/** Un rectángulo, de sur a norte y de occidente a oriente. */
export const cuadroDelHotel = (
  [sur, norte]: readonly [number, number],
  [occidente, oriente]: readonly [number, number],
): Coordenada[] => [
  enElHotel(sur, oriente),
  enElHotel(norte, oriente),
  enElHotel(norte, occidente),
  enElHotel(sur, occidente),
];

/** Medio ancho del zaguán. Más ancho, los aleros de los dos lados no se tocan y el techo se parte. */
export const MEDIO_ZAGUAN = 0.85;

/** Entre dos pilares del claustro. */
export const PASO = 2.3;
/** Lo que miden de fondo los corredores. */
export const CORREDOR = 2.4;
/** El patio, a cielo abierto: diez arcos de ancho y once de fondo, con uno de ellos en el eje de la puerta. */
export const PATIO = {
  sur: 23.35,
  norte: 23.35 + PASO * 11,
  occidente: -PASO * 4.5,
  oriente: PASO * 5.5,
} as const;
const [SUR, NORTE] = [PATIO.sur - CORREDOR, PATIO.norte + CORREDOR];
const [ESTE, OESTE] = [PATIO.oriente + CORREDOR, PATIO.occidente - CORREDOR];
export const FONDO_DEL_ZAGUAN = SUR;

/** El cuerpo bajo que sigue a la reja. Va como edificio aparte porque está a la altura del andén. Contado como en `enSanFrancisco`. */
export const PORTADA = { sur: 0.5, norte: 11.6, oriente: 100.3, occidente: 110.82 } as const;

/** El zaguán abre el contorno hasta el patio: así se puede entrar. */
export const CONTORNO: readonly Coordenada[] = [
  ...lote([
    [MURO, 100.32],
    // El mapa sigue hasta 4 m sobre el andén. En el video esa parte es la portada blanca, en línea con la reja.
    [PORTADA.norte, PORTADA.oriente],
    [11.6, 110.84],
    [24.66, 110.86],
    [24.66, 103.7],
    [42.99, 103.72],
    [42.98, 109.62],
    [59.36, 109.64],
    [59.37, 101.36],
    [89.54, 101.4],
    [89.53, 110.99],
    [99.48, 111.01],
    [99.49, 101.38],
    [114.36, 101.4],
    [114.39, 77.14],
    [105.18, 77.12],
    [105.18, 82.99],
    [97.12, 82.98],
    [97.12, 84.75],
    [69.94, 84.71],
    [65.24, 84.71],
    [65.25, 67.24],
    [65.3, 34.55],
    [52.11, 34.53],
    [52.12, 24.57],
    [52.14, 12.85],
    [37.15, 12.82],
    [37.11, 33.67],
    [33.46, 33.66],
    [33.44, 48.74],
    [51.4, 48.76],
    [51.39, 56.68],
    [33.46, 56.66],
    [33.45, 61.14],
    [MURO, 61.11],
  ]),
  enElHotel(MURO, MEDIO_ZAGUAN),
  enElHotel(SUR, MEDIO_ZAGUAN),
  enElHotel(SUR, ESTE),
  enElHotel(NORTE, ESTE),
  enElHotel(NORTE, OESTE),
  enElHotel(SUR, OESTE),
  enElHotel(SUR, -MEDIO_ZAGUAN),
  enElHotel(MURO, -MEDIO_ZAGUAN),
];

export const ROSADO = 0xddd1c3;
export const BLANCO = 0xf6f4ef;
export const ROJO = 0x8f2f25;
export const ROJO_OSCURO = 0x4a1a14;
/** El de las barandas, la reja y el letrero. */
export const AZUL_NOCHE = 0x1f2a42;
/** Hasta donde suben los muros. Después sigue la teja. */
export const ALTO = 8;
/**
 * Metros sobre el origen a los que queda el piso de adentro: los de la calle frente a la puerta. Es donde se para el
 * edificio. El terreno sigue bajando hasta el fondo del patio, y con él los arcos quedarían en escalera.
 */
const proyeccion = crearProyeccion(ORIGEN);
export const PISO = crearTerreno(terreno, proyeccion).terrenoEn(
  proyeccion.aMetros(enElHotel(MURO - 0.9, MEDIO_ZAGUAN)),
);
