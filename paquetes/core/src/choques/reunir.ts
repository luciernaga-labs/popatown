import type { Arbol, Ciudad } from '../ciudad/contrato.ts';
import { type Estorbos, estorbosDe } from '../edificio/estorbos.ts';
import { GIRO_DE_CARRITO } from '../gente/ambulantes.ts';
import { AL_BAILAR } from '../gente/formacion.ts';
import { ocupar } from '../gente/sitio.ts';
import { vueltaDe } from '../gente/vuelta.ts';
import { type Lado, ladosDe } from '../malla/planos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { type NegocioPuesto, type PosteDeNegocio, repartirPostes } from '../negocios/negocios.ts';
import { PIE } from '../objetos/portes.ts';
import { solidosDe } from '../objetos/solidos.ts';
import type { Relieve } from '../suelo/relieve.ts';

/** Metros. Un escalón más alto no se puede subir. */
export const SUBIDA_MAXIMA = 0.4;
/** Metros. Si las ramas empiezan más abajo, hay que rodear el árbol y no solo el tronco. */
const RAMAS_EN_LA_CARA = 2;
/** Parte de la copa de un árbol bajito que tiene ramas gruesas. */
const CENTRO_DE_LA_COPA = 0.45;
/** Metros. Cada cuánto se mide el salto en el borde de una grada, y a qué distancia del borde. */
const CADA_SALTO = 0.5;
const ORILLA = 0.03;
/** Metros que ocupa alguien quieto, y cuánto hacia adelante quedan sus rodillas si está sentado. */
const CUERPO = 0.3;
const RODILLAS = 0.25;

/** Los estorbos que nunca cambian y, aparte, los de cada negocio. */
export interface EstorbosDeCiudad extends Estorbos {
  readonly negocios: readonly NegocioPuesto[];
  /** Los de la gente quieta que llega y se va, por la hora o por la lluvia. Si nada la mueve, va con los que nunca cambian. */
  readonly personas: readonly PersonaQuieta[];
}

/** Lo que ocupa alguien que se queda en un sitio. */
export interface PersonaQuieta extends PosteDeNegocio {
  readonly id: string;
}

/** Todo lo que no deja pasar a pie en la ciudad. Quien camina no está: él es el que se corre. */
export function reunirEstorbos(
  ciudad: Ciudad,
  relieve: Pick<Relieve, 'partes' | 'puentes' | 'alturaEn'>,
  proyeccion: Proyeccion,
  /** Si puede llover: entonces la gente quieta también se va. */
  conClima = false,
): EstorbosDeCiudad {
  const { edificios, estilo, arboles = [], gente, paseo } = ciudad;
  const { partes: suelo, puentes } = relieve;
  const deEdificios = edificios.map((edificio) => estorbosDe(edificio, estilo, proyeccion));
  const gradas = suelo.filter(({ nivel }) => nivel > SUBIDA_MAXIMA);
  const limite = paseo?.limite?.map(proyeccion.aMetros) ?? [];
  const todos = gente ? ocupar(ciudad, suelo, proyeccion, gente.semilla) : [];
  // Quien compra va y viene: se corre él, como los demás que caminan.
  const quietos = todos.filter(({ compra }) => !compra);
  const deGente = quietos.map(({ id, recorrido, negocio, baile, atiende = false }) => {
    const { x, z, rumbo, asiento } = recorrido;
    const adelante = asiento === undefined ? 0 : RODILLAS;
    const centro = { x: x + Math.sin(rumbo) * adelante, z: z - Math.cos(rumbo) * adelante };
    return { id, centro, radio: CUERPO + (baile ? AL_BAILAR : 0), negocio, atiende };
  });
  const varia = ({ atiende }: (typeof deGente)[number]) =>
    (conClima || ciudad.afluencia !== undefined) && !atiende;
  const paseos = (gente?.ambulantes ?? []).flatMap(({ desde, hasta, negocio }) =>
    [desde, hasta].map((punta) => ({
      centro: proyeccion.aMetros(punta),
      radio: GIRO_DE_CARRITO,
      negocio,
    })),
  );
  const deCompras = (gente?.ventas ?? []).flatMap((venta) => {
    const { linea, descansos } = vueltaDe(venta, proyeccion);
    return [...linea, ...descansos].map((centro) => ({
      centro,
      radio: CUERPO,
      negocio: venta.negocio,
    }));
  });
  const { fijos, negocios } = repartirPostes(
    ciudad.negocios,
    [...solidosDe(ciudad, proyeccion), ...deGente.filter((uno) => !varia(uno))],
    [...paseos, ...deCompras, ...deGente.filter(varia)],
  );
  return {
    muros: [
      ...deEdificios.flatMap(({ muros }) => muros),
      ...gradas.flatMap(({ anillos }) => anillos).flatMap(ladosDe),
      ...saltosDe(relieve),
      ...suelo
        .filter(({ superficie }) => superficie === 'agua')
        .flatMap(({ anillos }) => anillos.flatMap(ladosDe)),
      ...puentes.flatMap(({ apoyos }) => apoyos.flatMap(ladosDe)),
      ...ladosDe(limite),
    ],
    postes: [
      ...deEdificios.flatMap(({ postes }) => postes),
      ...fijos,
      ...arboles.map((arbol) => ({ centro: proyeccion.aMetros(arbol.en), radio: grosorDe(arbol) })),
    ],
    negocios,
    personas: deGente.filter(varia),
  };
}

/** Los bordes de las zonas de altura fija por donde no se puede subir ni bajar. */
function saltosDe({ partes, alturaEn }: Pick<Relieve, 'partes' | 'alturaEn'>): Lado[] {
  return partes
    .filter(({ cota }) => cota)
    .flatMap(({ anillos }) => anillos.flatMap(ladosDe))
    .flatMap(([a, b]): Lado[] => {
      const largo = Math.hypot(b.x - a.x, b.z - a.z);
      const cuantos = Math.ceil(largo / CADA_SALTO);
      // Hacia afuera, como en `ponerMuro`.
      const [nx, nz] = [((b.z - a.z) / largo) * ORILLA, ((a.x - b.x) / largo) * ORILLA];
      const en = (i: number) => ({
        x: a.x + ((b.x - a.x) * i) / cuantos,
        z: a.z + ((b.z - a.z) * i) / cuantos,
      });
      return Array.from({ length: cuantos }, (_, i): Lado => [en(i), en(i + 1)]).filter(
        ([desde, hasta]) => {
          const [x, z] = [(desde.x + hasta.x) / 2, (desde.z + hasta.z) / 2];
          const adentro = alturaEn({ x: x - nx, z: z - nz });
          return adentro - alturaEn({ x: x + nx, z: z + nz }) > SUBIDA_MAXIMA;
        },
      );
    });
}

const grosorDe = ({ radioTronco, radioCopa, alturaLibre }: Arbol) =>
  Math.max(radioTronco * PIE, alturaLibre < RAMAS_EN_LA_CARA ? radioCopa * CENTRO_DE_LA_COPA : 0);
