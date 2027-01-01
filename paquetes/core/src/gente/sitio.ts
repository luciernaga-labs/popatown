import { crearAzar } from '../azar/azar.ts';
import type { Baile, Ciudad, Paso } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { ponerEn } from '../objetos/solidos.ts';
import { nivelEn } from '../suelo/nivel.ts';
import type { Relieve } from '../suelo/relieve.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { sacarCompradores } from './compra.ts';
import { formar } from './formacion.ts';
import { escoger, type Persona } from './persona.ts';

/** Un lugar donde alguien se queda. */
export interface Sitio extends Punto {
  readonly tipo: 'sitio';
  /** Altura del piso, en metros. */
  readonly nivel: number;
  /** En radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
  /** Metros del piso al asiento. Si falta, está de pie. */
  readonly asiento?: number;
}

/** Quien se queda en un sitio. */
export interface Ocupante extends Persona {
  readonly recorrido: Sitio;
  readonly rutina?: readonly Paso[];
  readonly charla?: Charla;
  /** Lo que baila con su grupo. */
  readonly baile?: Baile;
  /** A quién le compra, y cuál de sus clientes es. Entre una compra y otra se queda en su sitio. */
  readonly compra?: { readonly venta: string; readonly cual: number };
  /** Clave en `Ciudad.negocios`: solo está mientras abre. */
  readonly negocio?: string;
  /** Trabaja ahí o acompaña a quien trabaja: está siempre que su negocio abra, haya la gente que haya. */
  readonly atiende?: true;
}

/** Una conversación vista por uno de los que están en ella. */
export interface Charla {
  readonly grupo: string;
  /** Dónde está cada uno, en el mismo orden para todos. */
  readonly lugares: readonly Punto[];
  /** Cuál de los lugares es el suyo. */
  readonly propio: number;
}

/** Metros. Un asiento más cerca que esto de un puesto ya está ocupado. */
const JUNTO = 0.4;

/** Metros de la cadera a los pies de quien está sentado. */
export const A_LOS_PIES = 0.4;

/**
 * A quien está de pie le da la altura de su piso, contada desde el terreno: una zona con `cota` no lo sigue. Se
 * calcula una vez, al poblar. El `asiento` de quien está sentado ya se cuenta desde el terreno, y quien baila sigue
 * el nivel de su pista.
 */
export function pararEnSuPiso(
  { alturaEn, terrenoEn }: Pick<Relieve, 'alturaEn' | 'terrenoEn'>,
  ocupantes: readonly Ocupante[],
): Ocupante[] {
  return ocupantes.map((ocupante) => {
    const { recorrido, baile } = ocupante;
    if (baile || recorrido.asiento !== undefined) return ocupante;
    const nivel = alturaEn(recorrido) - terrenoEn(recorrido);
    return { ...ocupante, recorrido: { ...recorrido, nivel } };
  });
}

/** Pone a quienes atienden los puestos, sienta gente en parte de los asientos libres y forma a quienes bailan. */
export function ocupar(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  semilla: number,
): Ocupante[] {
  const { gente } = ciudad;
  if (!gente) return [];
  const { puestos = [], bailes = [], ocupacion = 0, personajes, alcance } = gente;
  const fijos = puestos.map(
    ({ id, en, giro, personaje, asiento, rutina, grupo, negocio, atiende }) => {
      const punto = proyeccion.aMetros(en);
      const rumbo = (giro * Math.PI) / 180;
      // Sentado en un bordillo, el piso que cuenta es el de los pies.
      const pies = {
        x: punto.x + Math.sin(rumbo) * A_LOS_PIES,
        z: punto.z - Math.cos(rumbo) * A_LOS_PIES,
      };
      const recorrido: Sitio = {
        tipo: 'sitio',
        ...punto,
        nivel: nivelEn(suelo, asiento === undefined ? punto : pies),
        rumbo,
        ...(asiento === undefined ? {} : { asiento }),
      };
      return {
        id,
        personaje,
        recorrido,
        grupo,
        ...(rutina ? { rutina } : {}),
        ...(negocio === undefined ? {} : { negocio }),
        ...(atiende ? { atiende } : {}),
      };
    },
  );
  const sentados = (ciudad.objetos ?? []).flatMap((objeto) => {
    const pie = proyeccion.aMetros(objeto.en);
    if (Math.hypot(pie.x, pie.z) > alcance) return [];
    // La suerte del objeto pesa más que la de cada asiento: así la gente se sienta junta.
    if (crearAzar(semilla, 'objeto ocupado', objeto.id)() >= ocupacion ** 0.75) return [];
    const nivel = nivelEn(suelo, pie);
    return (ciudad.modelos?.[objeto.modelo]?.asientos ?? []).flatMap(([x, asiento, z], i) => {
      const id = `asiento-${objeto.id}-${i}`;
      if (crearAzar(semilla, 'asiento ocupado', id)() >= ocupacion ** 0.25) return [];
      const punto = ponerEn(pie, objeto.giro, [x, z]);
      const tomado = fijos.some(
        ({ recorrido: otro }) => Math.hypot(otro.x - punto.x, otro.z - punto.z) < JUNTO,
      );
      if (tomado) return [];
      const rumbo = ((objeto.giro ?? 0) * Math.PI) / 180;
      const recorrido: Sitio = { tipo: 'sitio', ...punto, nivel, rumbo, asiento };
      const { negocio } = objeto;
      return [
        {
          id,
          personaje: escoger(personajes, semilla, id),
          recorrido,
          grupo: objeto.id,
          ...(negocio === undefined ? {} : { negocio }),
        },
      ];
    });
  });

  const bailan = bailes.flatMap((baile) =>
    formar(baile, proyeccion).map(({ id, personaje, ...lugar }): Ocupante => {
      const recorrido: Sitio = { tipo: 'sitio', ...lugar, nivel: nivelEn(suelo, lugar) };
      const { negocio } = baile;
      // Su horario ya dice cuándo ensayan.
      const suyo = negocio === undefined ? {} : { negocio, atiende: true as const };
      return { id, personaje, recorrido, baile, ...suyo };
    }),
  );
  const todos: (Ocupante & { readonly grupo: string | undefined })[] = [...fijos, ...sentados];
  const quietos = todos.map(({ grupo, ...persona }): Ocupante => {
    const grupos = grupo === undefined ? [] : todos.filter((otro) => otro.grupo === grupo);
    if (grupo === undefined || grupos.length < 2) return persona;
    const lugares = grupos.map(({ recorrido: { x, z } }) => ({ x, z }));
    const propio = grupos.findIndex(({ id }) => id === persona.id);
    const atiende = grupos.some((uno) => uno.atiende) ? { atiende: true as const } : {};
    return { ...persona, ...atiende, charla: { grupo, lugares, propio } };
  });
  return [...quietos, ...bailan, ...sacarCompradores(ciudad, suelo, proyeccion)];
}
