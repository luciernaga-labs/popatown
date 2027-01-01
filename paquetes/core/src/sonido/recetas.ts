import type { Ciudad } from '../ciudad/contrato.ts';
import { agua, calle, grillos, hojas, lluvia, murmullo } from './fondos.ts';
import {
  aleteo,
  arrullo,
  campana,
  canto,
  jadeo,
  ladrido,
  PISADAS,
  type PisoSonoro,
  paso,
  ritmo,
  unas,
  uy,
} from './golpes.ts';
import { monopatin, motor, pito, rodadura } from './motores.ts';
import { MOTOS, sonarMoto } from './motos.ts';
import type { Onda } from './ondas.ts';

export type Recetas = ReadonlyMap<string, () => Onda>;

const PISOS: readonly PisoSonoro[] = ['duro', 'pasto', 'tierra'];

/** Cómo se fabrica cada onda, por su nombre. No fabrica ninguna. */
export function crearRecetas({ sonidos = {}, gente }: Pick<Ciudad, 'sonidos' | 'gente'>): Recetas {
  const { campanas = [], cantos = {}, ritmos = {} } = sonidos;
  return new Map<string, () => Onda>([
    ...Object.entries({ murmullo, agua, hojas, lluvia, grillos, calle, rodadura, monopatin, pito }),
    ...Object.entries({ unas, jadeo, ladrido, arrullo, aleteo, uy }),
    ...(['moto', 'automatica'] as const).flatMap((cual) =>
      (['ralenti', 'gas', 'suelta'] as const).map(
        (estado) => [`${cual}-${estado}`, () => sonarMoto(MOTOS[cual], cual, estado)] as const,
      ),
    ),
    ...(['carro', 'diesel'] as const).flatMap((cual) =>
      (['ralenti', 'marcha'] as const).map(
        (como) => [`${cual}-${como}`, () => motor(cual, como)] as const,
      ),
    ),
    ...PISOS.flatMap((piso) =>
      Array.from(
        { length: PISADAS },
        (_, i) => [`paso-${piso}-${i}`, () => paso(piso, i)] as const,
      ),
    ),
    ...campanas.map(({ id, tono }) => [`campana-${id}`, () => campana(tono)] as const),
    ...Object.entries(cantos).map(([id, uno]) => [`canto-${id}`, () => canto(uno)] as const),
    ...(gente?.bailes ?? []).flatMap(({ id, pulso }) => {
      const compases = ritmos[id];
      return compases ? [[`ritmo-${id}`, () => ritmo(compases, pulso)] as const] : [];
    }),
  ]);
}
