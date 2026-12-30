import { Mesh } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { ponerSuelo } from '../suelo/suelo.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { pintarPisos } from './pisos.ts';
import { compartirPuntas } from './puntas.ts';

/** Parte del trabajo que se va en armar la malla. Lo demás es pintar los dibujos. */
const ARMADO = 0.5;

/** Arma el piso y pinta sus dibujos. Entre un paso y otro llama a `ceder`, con la parte que lleva. */
export async function crearSuelo(
  relieve: Relieve,
  { estilo, dibujos = {} }: Ciudad,
  ceder: (parte: number) => Promise<void>,
): Promise<Mesh> {
  const malla = new Malla();
  const tendido = ponerSuelo(malla, relieve.partes, estilo, dibujos, relieve, relieve.puentes);
  await ceder(ARMADO);
  const [geometria, material] = [aGeometria(malla), crearMaterial()];
  await pintarPisos(geometria, material, tendido, Object.values(dibujos), (parte) =>
    ceder(ARMADO + (1 - ARMADO) * parte),
  );
  return new Mesh(compartirPuntas(geometria), material);
}
