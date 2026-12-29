import type { Arbol, Ciudad } from '../ciudad/contrato.ts';
import { type Estorbos, estorbosDe, type Poste } from '../edificio/estorbos.ts';
import { ocupar } from '../gente/sitio.ts';
import { ladosDe } from '../malla/planos.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { PIE } from '../objetos/portes.ts';
import { solidosDe } from '../objetos/solidos.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';

/** Metros. Un escalón más alto no se puede subir. */
export const SUBIDA_MAXIMA = 0.4;
/** Metros. Si las ramas empiezan más abajo, hay que rodear el árbol y no solo el tronco. */
const RAMAS_EN_LA_CARA = 2;
/** Parte de la copa de un árbol bajito que tiene ramas gruesas. */
const CENTRO_DE_LA_COPA = 0.45;
/** Metros que ocupa alguien quieto, y cuánto hacia adelante quedan sus rodillas si está sentado. */
const CUERPO = 0.3;
const RODILLAS = 0.25;

/** Todo lo que no deja pasar a pie en la ciudad. Quien camina no está: él es el que se corre. */
export function reunirEstorbos(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): Estorbos {
  const { edificios, estilo, arboles = [], gente, paseo } = ciudad;
  const deEdificios = edificios.map((edificio) => estorbosDe(edificio, estilo, proyeccion));
  const gradas = suelo.filter(({ nivel }) => nivel > SUBIDA_MAXIMA);
  const limite = paseo?.limite?.map(proyeccion.aMetros) ?? [];
  const quietos = gente ? ocupar(ciudad, suelo, proyeccion, gente.semilla) : [];
  return {
    muros: [
      ...deEdificios.flatMap(({ muros }) => muros),
      ...gradas.flatMap(({ anillos }) => anillos).flatMap(ladosDe),
      ...ladosDe(limite),
    ],
    postes: [
      ...deEdificios.flatMap(({ postes }) => postes),
      ...solidosDe(ciudad, proyeccion),
      ...arboles.map((arbol) => ({ centro: proyeccion.aMetros(arbol.en), radio: grosorDe(arbol) })),
      ...quietos.map(({ recorrido: { x, z, rumbo, asiento } }): Poste => {
        const adelante = asiento === undefined ? 0 : RODILLAS;
        const centro = { x: x + Math.sin(rumbo) * adelante, z: z - Math.cos(rumbo) * adelante };
        return { centro, radio: CUERPO };
      }),
    ],
  };
}

const grosorDe = ({ radioTronco, radioCopa, alturaLibre }: Arbol) =>
  Math.max(radioTronco * PIE, alturaLibre < RAMAS_EN_LA_CARA ? radioCopa * CENTRO_DE_LA_COPA : 0);
