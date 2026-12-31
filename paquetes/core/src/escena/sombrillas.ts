import { Malla } from '../malla/malla.ts';
import { crearCopias } from './copias.ts';
import { aGeometria, crearMaterial } from './geometria.ts';

/** Metros. */
const RADIO = 0.52;
/** De la mano a la tela, en el borde y en la punta. */
const ALTO = { borde: 0.6, punta: 0.8 };
const VARILLAS = 8;
/** Se multiplica por el color de cada una. Por debajo le llega menos luz. */
const [TELA, POR_DEBAJO, MANGO] = [0xffffff, 0x9a9a9a, 0x8a8a8a];

/** Las sombrillas abiertas, en un solo dibujo. El origen es la mano, y miden lo que miden en metros. */
export function crearSombrillas(cupo: number) {
  const malla = new Malla();
  const cima = ALTO.punta - 0.06;
  malla.revolucion(
    [0, 0, 0],
    [
      [RADIO, ALTO.borde],
      [RADIO * 0.55, cima],
      [0, ALTO.punta],
    ],
    VARILLAS,
    TELA,
  );
  // Por debajo, otra cara: con un material de dos lados habría que armar otro programa.
  malla.revolucion(
    [0, 0, 0],
    [
      [0, cima - 0.02],
      [RADIO * 0.98, ALTO.borde],
    ],
    VARILLAS,
    POR_DEBAJO,
  );
  malla.revolucion(
    [0, 0, 0],
    [
      [0.009, -0.09],
      [0.009, cima],
    ],
    3,
    MANGO,
  );
  return crearCopias(aGeometria(malla), crearMaterial(), { cupo, conRasgos: false });
}
