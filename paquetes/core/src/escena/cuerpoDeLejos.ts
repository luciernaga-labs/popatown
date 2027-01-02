import { CUERPO } from '../gente/andar.ts';
import { armarParte, aro, bola, envolver, juntar, LADOS, pintar, tender } from './arcilla.ts';
import {
  ALA,
  CABEZA,
  COLA,
  COPA,
  cuelloDe,
  gorra,
  LINEA_CORTA,
  melena,
  OJO,
  ovalo,
  parejo,
  pelo,
} from './cabeza.ts';
import { falda, SUELA } from './cuerpo.ts';
import { CAMBIOS, cinta, sobreElTronco, TRONCO } from './torso.ts';

const { tobillo } = CUERPO;

/** El morral, el bolso y el delantal de lejos: cuatro caras y su tira. */
const cargasDeLejos = () => ({
  morral: juntar(
    pintar(
      envolver([aro(0.09, 0.072, 0.034, 0.05, -0.1), aro(0.28, 0.06, 0.03, 0.036, -0.094)], {
        lados: 4,
        cuadrada: 9,
        cierraArriba: true,
      }),
      'tercero',
    ),
    ...LADOS.map((lado) =>
      pintar(
        cinta(
          [
            sobreElTronco(lado * 0.06, 0.16, 0.007),
            sobreElTronco(lado * 0.056, 0.29, 0.007),
            [lado * 0.055, 0.342, 0],
          ],
          [0.0105, 0],
        ),
        'tercero',
        0xc8c8c8,
      ),
    ),
  ),
  bolso: juntar(
    pintar(
      envolver(
        [
          aro(-0.052, 0.045, 0.016, 0.014, 0.08, -0.072),
          aro(0.022, 0.041, 0.012, 0.01, 0.08, -0.072),
        ],
        { lados: 4, cuadrada: 9, cierraArriba: true },
      ),
      'tercero',
    ),
    pintar(
      cinta(
        [
          sobreElTronco(-0.062, 0.05, 0.008),
          sobreElTronco(0.004, 0.22, 0.008),
          [0.057, 0.342, 0],
          sobreElTronco(0.012, 0.22, 0.008, true),
          sobreElTronco(-0.07, 0.03, 0.008, true),
        ],
        [0.0085, -0.005],
      ),
      'tercero',
      0xd0d0d0,
    ),
  ),
  delantal: pintar(
    tender(
      [
        [-0.045, 0.078],
        [0.115, 0.07],
        [0.262, 0.05],
      ].map(([y = 0, medio = 0]) =>
        [-1, 0, 1].map((lado) => sobreElTronco(lado * medio, y, 0.009)),
      ),
    ),
    'tercero',
  ),
});

/** Lo mismo con lo justo para reconocer a cada quien de lejos: la silueta, los colores y dos ojos. */
export const crearPartesDeLejos = () => ({
  tronco: armarParte(
    pintar(
      envolver(
        [0, 3, 5, 7, 9, 11].flatMap((i) => TRONCO[i] ?? []),
        { lados: 8 },
      ),
      'primero',
    ),
    {
      ...cargasDeLejos(),
      chaqueta: pintar(
        cinta(
          [-0.015, 0.105, 0.256, 0.331].map((y) => sobreElTronco(0, y, 0.006)),
          [0.026, 0],
        ),
        'propio',
        0xe4e1d8,
      ),
    },
    CAMBIOS,
  ),
  cabeza: armarParte(
    juntar(
      pintar(
        envolver(
          [0, 2, 4, 7, 9].flatMap((i) => CABEZA[i] ?? []),
          { lados: 7 },
        ),
        'primero',
      ),
      cuelloDe(5),
      ...LADOS.map((lado) =>
        pintar(ovalo([lado * OJO.x, OJO.y], [0.007, 0.0058], 0.003, 3), 'propio', 0x35241b),
      ),
    ),
    {
      corto: pelo(LINEA_CORTA, parejo(0.009), { lados: 8, filas: 3 }),
      largo: melena(-0.05, 1, 6, 3),
      cola: pintar(
        envolver(
          [0, 2, 4].flatMap((i) => COLA[i] ?? []),
          { lados: 4 },
        ),
        'segundo',
      ),
      mono: pintar(bola([0.026, 0.024, 0.024], [0, 0.146, -0.062], 5, 3), 'segundo'),
      gorra: gorra(8, 2),
      sombrero: juntar(
        pintar(
          envolver(
            [0, 2].flatMap((i) => COPA[i] ?? []),
            { lados: 6, cierraArriba: true },
          ),
          'tercero',
        ),
        pintar(
          envolver(
            [0, 2].flatMap((i) => ALA[i] ?? []),
            { lados: 6 },
          ),
          'tercero',
          0xe6e6e6,
        ),
      ),
    },
  ),
  falda: armarParte(falda(8, false), {}, CAMBIOS),
  // Un tubo de largo 1 que sirve para muslos, piernas y brazos: cada hueso lo estira a su medida.
  miembro: armarParte(
    juntar(
      pintar(
        envolver([aro(-0.72, 0.86), aro(-0.02, 1), aro(0.1, 0.4)], {
          lados: 5,
          cierraArriba: true,
        }),
        'primero',
      ),
      pintar(
        envolver([aro(-1.06, 0.62), aro(-0.7, 0.84)], { lados: 5, cierraAbajo: true }),
        'segundo',
      ),
    ),
    {},
  ),
  pie: armarParte(
    pintar(
      envolver(
        [
          aro(-tobillo, 0.0245, SUELA.medio, SUELA.medio, SUELA.z),
          aro(-0.022, 0.0235, 0.064, 0.071, SUELA.z),
          aro(0.006, 0.0195, 0.012, 0.05, SUELA.z - 0.018),
        ],
        { lados: 6, cierraAbajo: true },
      ),
      'primero',
    ),
    {},
  ),
});
