import { type Azar, crearAzar, crearProyeccion, type Objeto, rodea } from '@popatown/core';
import { arboles } from './arboles/parque-caldas.ts';
import { LARGO_SETO } from './objetos/jardines.ts';
import { objetos } from './objetos/parque-caldas.ts';
import { ORIGEN } from './origen.ts';
import { jardineras } from './suelo/parque-caldas.ts';

/**
 * Setos bajos y matas sueltas. Las fotos de diciembre de 2026 muestran que hay de los dos, pero solo
 * en unas jardineras: cuántos y en qué sitio son estimados.
 */

type Metros = { readonly x: number; readonly z: number };

/** Metros entre el borde del césped y el centro del seto o la mata. */
const ADENTRO = 0.6;
/** Parte de los lados largos que lleva seto. */
const CON_SETO = 0.4;
const LADO_LARGO = 8;
/** Una mata por cada tantos metros cuadrados. */
const CESPED_POR_MATA = 14;

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);
const estorbos = [
  ...arboles.map(({ en, radioTronco }) => ({ ...aMetros(en), radio: radioTronco * 1.45 })),
  ...objetos.map(({ en }) => ({ ...aMetros(en), radio: 0.4 })),
];
const lejania = (a: Metros, b: Metros) => Math.hypot(a.x - b.x, a.z - b.z);
const libre = (punto: Metros, holgura: number) =>
  estorbos.every((estorbo) => lejania(punto, estorbo) > estorbo.radio + holgura);

const ladosDe = (contorno: readonly Metros[]) =>
  contorno.map((a, i) => {
    const b = contorno[(i + 1) % contorno.length] ?? a;
    const largo = lejania(a, b);
    return { a, largo, hacia: { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo } };
  });

function ponerSetos(id: string, contorno: readonly Metros[], azar: Azar): Objeto[] {
  return ladosDe(contorno).flatMap(({ a, largo, hacia }, lado) => {
    if (largo < LADO_LARGO || azar() > CON_SETO) return [];
    const cuantos = 3 + Math.floor(azar() * 3);
    const comienzo = 1 + azar() * (largo - 2 - cuantos * LARGO_SETO);
    // El lado de adentro depende de cómo gire el contorno.
    const centro = { x: a.x + (hacia.x * largo) / 2, z: a.z + (hacia.z * largo) / 2 };
    const mano = rodea(contorno, { x: centro.x - hacia.z * 0.1, z: centro.z + hacia.x * 0.1 })
      ? ADENTRO
      : -ADENTRO;
    return Array.from({ length: cuantos }, (_, i) => {
      const avance = comienzo + (i + 0.5) * LARGO_SETO;
      return {
        x: a.x + hacia.x * avance - hacia.z * mano,
        z: a.z + hacia.z * avance + hacia.x * mano,
      };
    })
      .filter((punto) => libre(punto, LARGO_SETO / 2))
      .map((punto, i) => ({
        id: `seto-${id}-${lado}-${i}`,
        modelo: 'seto',
        en: aCoordenada(punto),
        giro: (Math.atan2(hacia.z, hacia.x) * 180) / Math.PI,
      }));
  });
}

function ponerMatas(id: string, contorno: readonly Metros[], azar: Azar): Objeto[] {
  const [xs, zs] = [contorno.map(({ x }) => x), contorno.map(({ z }) => z)];
  const [oeste, norte] = [Math.min(...xs), Math.min(...zs)];
  const [ancho, fondo] = [Math.max(...xs) - oeste, Math.max(...zs) - norte];
  // Se tira sobre el rectángulo que encierra la jardinera; lo que cae por fuera se descarta.
  return Array.from({ length: Math.round((ancho * fondo) / CESPED_POR_MATA) }, (_, i) => ({
    i,
    punto: { x: oeste + azar() * ancho, z: norte + azar() * fondo },
    giro: azar() * 360,
  }))
    .filter(
      ({ punto }) =>
        libre(punto, 0.5) &&
        [0, 1, 2, 3].every((cuarto) =>
          rodea(contorno, {
            x: punto.x + Math.cos((cuarto * Math.PI) / 2) * ADENTRO,
            z: punto.z + Math.sin((cuarto * Math.PI) / 2) * ADENTRO,
          }),
        ),
    )
    .map(({ i, punto, giro }) => ({
      id: `mata-${id}-${i}`,
      modelo: 'mata',
      en: aCoordenada(punto),
      giro,
    }));
}

export const objetosDeJardin: readonly Objeto[] = jardineras.flatMap(({ id, contorno }) => {
  const puntos = contorno.map(aMetros);
  return [
    ...ponerSetos(id, puntos, crearAzar(1, 'setos', id)),
    ...ponerMatas(id, puntos, crearAzar(1, 'matas', id)),
  ];
});
