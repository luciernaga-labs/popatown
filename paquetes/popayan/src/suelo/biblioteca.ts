import { type Coordenada, crearProyeccion, type Suelo } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { desdeElMuro } from './sitio.ts';

// La plataforma de la biblioteca. En las fotos se ve su piso de granito, sus dos tramos de gradas hacia la
// carrera 6 y las dos huellas largas de la calle 3. La altura y las medidas son estimadas: de verdad la
// plazoleta baja hacia el norte y allá las gradas son más.

const { aCoordenada } = crearProyeccion(ORIGEN);

/** Lo que cubre el techo, según OpenStreetMap. */
export const PLANTA: readonly Coordenada[] = [
  [-76.6057566, 2.4432076],
  [-76.6054521, 2.4431153],
  [-76.6053009, 2.4435471],
  [-76.6056175, 2.4436582],
];

const GRANITO = 0xb4b1a9;
const CANTO = 0x9d9b95;

export const PISO_DE_LA_BIBLIOTECA = 0.6;
const HUELLA = 0.35;

const alOriente = desdeElMuro([-76.6054521, 2.4431153], [-76.6053009, 2.4435471], 1);
const alSur = desdeElMuro([-76.6054521, 2.4431153], [-76.6057566, 2.4432076], -1);

/** Metros al norte desde la esquina de la calle 3. Entre los dos tramos, la plataforma sale hasta el pie de las gradas. */
const TRAMOS = [
  [4, 20.5],
  [30.5, 47],
] as const;

const franja = (
  id: string,
  sitio: typeof alSur,
  [cerca, lejos]: readonly [number, number],
  [desde, hasta]: readonly [number, number],
  cota: number,
  color: number,
): Suelo => ({
  id: `biblioteca-${id}`,
  superficie: 'piedra',
  contorno: [
    sitio(cerca, desde),
    sitio(lejos, desde),
    sitio(lejos, hasta),
    sitio(cerca, hasta),
  ].map(aCoordenada),
  cota,
  color,
});

/** Se mete un poco bajo la plataforma: los costados no son paralelos del todo. */
const SOLAPE = 0.05;

/** Donde dos se cruzan gana la última. */
export const plataformaDeLaBiblioteca: readonly Suelo[] = [
  {
    id: 'biblioteca-plataforma',
    superficie: 'piedra',
    contorno: PLANTA,
    cota: PISO_DE_LA_BIBLIOTECA,
    color: GRANITO,
  },
  franja(
    'saliente',
    alOriente,
    [-SOLAPE, HUELLA * 3],
    [TRAMOS[0][1], TRAMOS[1][0]],
    PISO_DE_LA_BIBLIOTECA,
    GRANITO,
  ),
  ...TRAMOS.flatMap((tramo, cual) =>
    [0.45, 0.3, 0.15].map((cota, i) =>
      franja(
        `grada-${cual + 1}-${i + 1}`,
        alOriente,
        [HUELLA * i - (i === 0 ? SOLAPE : 0), HUELLA * (i + 1)],
        tramo,
        cota,
        i % 2 ? GRANITO : CANTO,
      ),
    ),
  ),
  // Por la calle 3 las gradas van dentro de la planta: el andén es angosto.
  franja('huella-1', alSur, [-0.6, -0.25], [0, 35.39], 0.4, CANTO),
  franja('huella-2', alSur, [-0.25, 0.1], [0, 35.39], 0.2, GRANITO),
];
