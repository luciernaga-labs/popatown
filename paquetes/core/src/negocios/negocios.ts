import type { Ciudad, Negocio } from '../ciudad/contrato.ts';
import type { Poste } from '../edificio/estorbos.ts';
import { entreHoras } from '../luz/horas.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Un negocio de la ciudad con lo que estorba mientras está abierto. */
export interface NegocioPuesto extends Negocio {
  /** Clave en `Ciudad.negocios`. */
  readonly clave: string;
  readonly postes: readonly Poste[];
}

/** Un poste que solo está mientras un negocio abre. Sin `negocio`, está siempre. */
export interface PosteDeNegocio extends Poste {
  readonly negocio?: string | undefined;
}

/** Reparte los postes entre los que están siempre y los de cada negocio. */
export function repartirPostes(
  negocios: Ciudad['negocios'] = {},
  postes: readonly PosteDeNegocio[],
): { readonly fijos: readonly Poste[]; readonly negocios: readonly NegocioPuesto[] } {
  return {
    fijos: postes.filter(({ negocio }) => negocio === undefined),
    negocios: Object.entries(negocios).map(([clave, negocio]) => ({
      ...negocio,
      clave,
      postes: postes.filter((poste) => poste.negocio === clave),
    })),
  };
}

/** Abre en punto y cierra en punto. La noche puede cruzar las 24. */
export function enHorario({ abre, cierra }: Negocio, hora: number): boolean {
  const abrir = { hora: abre, abierto: true };
  const cerrar = { hora: cierra, abierto: false };
  return entreHoras(abre < cierra ? [abrir, cerrar] : [cerrar, abrir], hora).antes.abierto;
}

/**
 * Las claves de los que quedan abiertos. El que va a abrir espera a que no haya nadie en su sitio:
 * si no, lo encerraría entre sus cosas. Si nada cambia devuelve la misma lista.
 */
export function abrirNegocios(
  negocios: readonly NegocioPuesto[],
  abiertos: readonly string[],
  hora: number,
  jugador: Punto & { readonly radio: number },
): readonly string[] {
  const nuevos = negocios
    .filter(
      (negocio) =>
        enHorario(negocio, hora) &&
        (abiertos.includes(negocio.clave) || !ocupaElSitio(negocio.postes, jugador)),
    )
    .map(({ clave }) => clave);
  const iguales =
    nuevos.length === abiertos.length && nuevos.every((clave, i) => clave === abiertos[i]);
  return iguales ? abiertos : nuevos;
}

/** Los postes de los que están abiertos. */
export const postesAbiertos = (
  negocios: readonly NegocioPuesto[],
  abiertos: readonly string[],
): Poste[] =>
  negocios.flatMap(({ clave, postes }) => (abiertos.includes(clave) ? [...postes] : []));

/** Si toca el círculo que cubre todos los postes, también entre uno y otro. */
function ocupaElSitio(postes: readonly Poste[], { x, z, radio }: Punto & { radio: number }) {
  if (postes.length === 0) return false;
  const medio = (valores: readonly number[]) => (Math.min(...valores) + Math.max(...valores)) / 2;
  const centro = {
    x: medio(postes.map((poste) => poste.centro.x)),
    z: medio(postes.map((poste) => poste.centro.z)),
  };
  const cubre = Math.max(
    ...postes.map(
      (poste) => Math.hypot(poste.centro.x - centro.x, poste.centro.z - centro.z) + poste.radio,
    ),
  );
  return Math.hypot(x - centro.x, z - centro.z) < cubre + radio;
}
