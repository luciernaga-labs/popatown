import type { Ciudad, Dia, HorasDeNegocio, Negocio } from '../ciudad/contrato.ts';
import type { Poste } from '../edificio/estorbos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { LLUVIA_FUERTE } from '../tiempo/tiempo.ts';

/** Un negocio de la ciudad con lo que estorba mientras está abierto. */
export interface NegocioPuesto extends Negocio {
  /** Clave en `Ciudad.negocios`. */
  readonly clave: string;
  readonly postes: readonly Poste[];
  /** Lo suyo que se ve pero no estorba siempre en el mismo sitio, como el recorrido de quien empuja un carrito. */
  readonly recorridos?: readonly Poste[];
}

/** Un poste que solo está mientras un negocio abre. Sin `negocio`, está siempre. */
export interface PosteDeNegocio extends Poste {
  readonly negocio?: string | undefined;
}

/** Reparte los postes entre los que están siempre y los de cada negocio. */
export function repartirPostes(
  negocios: Ciudad['negocios'] = {},
  postes: readonly PosteDeNegocio[],
  recorridos: readonly PosteDeNegocio[] = [],
): { readonly fijos: readonly Poste[]; readonly negocios: readonly NegocioPuesto[] } {
  return {
    fijos: postes.filter(({ negocio }) => negocio === undefined),
    negocios: Object.entries(negocios).map(([clave, negocio]) => ({
      ...negocio,
      clave,
      postes: postes.filter((poste) => poste.negocio === clave),
      recorridos: recorridos.filter((poste) => poste.negocio === clave),
    })),
  };
}

export interface Momento {
  readonly hora: number;
  /** Si faltan, no es domingo. */
  readonly hoy?: Dia;
  readonly ayer?: Dia;
}

/** Abre en punto y cierra en punto. La noche puede cruzar las 24, y sigue siendo del día en que abrió. */
export function enHorario(negocio: Negocio, { hora, hoy, ayer }: Momento): boolean {
  const suyas = (dia?: Dia): HorasDeNegocio | false =>
    dia === 'domingo' ? (negocio.domingos ?? negocio) : negocio;
  const [deHoy, deAnoche] = [suyas(hoy), suyas(ayer)];
  return (
    (deHoy !== false && hora >= deHoy.abre && (hora < deHoy.cierra || deHoy.cierra < deHoy.abre)) ||
    (deAnoche !== false && deAnoche.cierra < deAnoche.abre && hora < deAnoche.cierra)
  );
}

/**
 * Las claves de los que quedan abiertos. El que va a abrir espera a que no haya nadie en su sitio:
 * si no, lo encerraría entre sus cosas. Con `seVe`, nadie abre ni cierra mientras lo miran. Si nada cambia
 * devuelve la misma lista.
 */
export function abrirNegocios(
  negocios: readonly NegocioPuesto[],
  abiertos: readonly string[],
  momento: Momento,
  jugador: Punto & { readonly radio: number },
  seVe: (centro: Punto, radio: number) => boolean = () => false,
  lluvia = 0,
): readonly string[] {
  const loVen = ({ postes, recorridos = [] }: NegocioPuesto) => {
    const sitio = encerrar([...postes, ...recorridos]);
    return sitio !== undefined && seVe(sitio.centro, sitio.radio);
  };
  const nuevos = negocios
    .filter((negocio) => {
      const abierto = abiertos.includes(negocio.clave);
      const seMoja = negocio.alDescubierto === true && lluvia >= LLUVIA_FUERTE;
      const toca = enHorario(negocio, momento) && !seMoja;
      if (toca === abierto) return abierto;
      if (toca && ocupaElSitio(negocio.postes, jugador)) return false;
      return loVen(negocio) ? abierto : toca;
    })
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
  const sitio = encerrar(postes);
  if (!sitio) return false;
  return Math.hypot(x - sitio.centro.x, z - sitio.centro.z) < sitio.radio + radio;
}

/** Un círculo que cubre todos los postes. */
function encerrar(postes: readonly Poste[]): Poste | undefined {
  if (postes.length === 0) return undefined;
  const medio = (valores: readonly number[]) => (Math.min(...valores) + Math.max(...valores)) / 2;
  const centro = {
    x: medio(postes.map((poste) => poste.centro.x)),
    z: medio(postes.map((poste) => poste.centro.z)),
  };
  const radio = Math.max(
    ...postes.map(
      (poste) => Math.hypot(poste.centro.x - centro.x, poste.centro.z - centro.z) + poste.radio,
    ),
  );
  return { centro, radio };
}
