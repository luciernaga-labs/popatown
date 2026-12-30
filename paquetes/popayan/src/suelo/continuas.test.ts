import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { medirCalles } from './medir.ts';

const { cuadras, empalmes } = medirCalles(popayan);
/** Metros desde el parque. Más lejos las calles dan curvas de verdad y casi nadie llega a pie. */
const CENTRO = 400;
const delCentro = ({ x, z }: { x: number; z: number }) => Math.hypot(x, z) < CENTRO;

/** Metros. Con menos ya no se camina derecho: toca bajarse a la calzada. */
const ANDEN_MINIMO = 0.5;
/** Una punta de casa en la esquina no quita el paso. */
const PUNTA = 1;
/** Metros que puede moverse el bordillo de un metro al siguiente. */
const DIENTE = 0.35;
/** Grados que puede doblar una cuadra frente a la anterior. Por debajo no se nota a pie. */
const GIRO = 4.5;
/** Metros que se puede correr la calle dentro de un cruce. */
const CORRIDO = 3.3;
/** Metros por metro que puede cambiar la pendiente junto a un cruce: lo mismo que en `rectas.test.ts`. */
const PENDIENTE = 0.06;

/**
 * Dónde la casa del mapa no deja andén: los metros que se admiten y por qué. Las casas no se mueven y la
 * calzada ya está en lo mínimo para que pase un carro. Si alguna se arregla, hay que quitarla de aquí.
 */
const SIN_CAMPO: Readonly<Record<string, readonly [metros: number, motivo: string]>> = {
  'Calle 2, Carrera 4 a Carrera 5: edificio-746024519': [9, 'Hay 4,7 m entre las dos casas.'],
  'Carrera 9, Calle 6 a Calle 7: edificio-754717496': [
    18,
    'Se sale 1,3 m de la línea de sus vecinas.',
  ],
  'Carrera 9, Calle 6 a Calle 7: edificio-750591151': [
    11,
    'Es la del frente de la casa que se sale.',
  ],
  'Calle 6, Carrera 8 a Carrera 9: edificio-750591151': [5, 'Hay 4,7 m entre las dos casas.'],
};
/** Donde el bordillo sí da un salto, con su motivo. */
const CON_DIENTE: Readonly<Record<string, string>> = {
  'Carrera 9, Calle 6 a Calle 7': 'Termina la casa que se sale.',
  'Carrera 6, Calle 6 a Calle 5': 'Empieza la piedra del parque, que va a ras.',
  'Calle 2, Carrera 5 a sin cruce': 'Es ciega: termina en el camino de piedra del Humilladero.',
  'Calle 1, sin cruce a Carrera 6': 'Le llegan entradas sin nombre.',
  'Carrera 6, Calle 1 a Calle 1N': 'Le llegan entradas sin nombre.',
  'Calle 1A, Carrera 4 a sin cruce': 'Da una curva de verdad.',
  'Calle 1A, sin cruce a Carrera 4A': 'Da una curva de verdad.',
};
const CORRIDOS: Readonly<Record<string, string>> = {
  'Calle 6 en 291, 253':
    'Las casas de la carrera 3 a la 2 van 4 m más al norte que las de la 3 a la 4.',
};
const DOBLAN: Readonly<Record<string, string>> = {
  'Calle 1A en 301, -226': 'Da una curva de verdad.',
  'Carrera 7 en 58, -331': 'Da la curva hacia el río.',
};

const llamar = ({ nombre, entre }: (typeof cuadras)[number]) => `${nombre}, ${entre.join(' a ')}`;
const lados = ['izquierda', 'derecha'] as const;

test('mide de verdad las calles del centro', () => {
  expect(cuadras.filter(({ a, b }) => delCentro(a) && delCentro(b)).length).toBeGreaterThan(55);
  expect(empalmes.filter(({ en }) => delCentro(en)).length).toBeGreaterThan(40);
});

test('por todos los andenes del centro cabe una persona, menos donde una casa se sale', () => {
  const metros = new Map<string, number>();
  for (const cuadra of cuadras) {
    for (const parada of cuadra.paradas.filter(({ en }) => delCentro(en))) {
      for (const lado of lados) {
        const { anden, casa } = parada[lado] ?? {};
        if (anden === undefined || anden >= ANDEN_MINIMO) continue;
        const clave = `${llamar(cuadra)}: ${casa ?? 'sin casa'}`;
        metros.set(clave, (metros.get(clave) ?? 0) + 1);
      }
    }
  }
  const angostos = [...metros].filter(([, cuantos]) => cuantos > PUNTA);
  expect(angostos.filter(([clave, cuantos]) => cuantos > (SIN_CAMPO[clave]?.[0] ?? PUNTA))).toEqual(
    [],
  );
  // Una excepción que ya no hace falta taparía la próxima falla.
  expect(angostos.map(([clave]) => clave).sort()).toEqual(Object.keys(SIN_CAMPO).sort());
});

test('en el centro el bordillo va parejo, sin dientes', () => {
  const dientes = cuadras.flatMap((cuadra) =>
    cuadra.paradas.flatMap((parada, i) =>
      lados.flatMap((lado) => {
        const [aqui, sigue] = [parada[lado], cuadra.paradas[i + 1]?.[lado]];
        if (!aqui || !sigue || !delCentro(parada.en)) return [];
        return Math.abs(aqui.borde - sigue.borde) > DIENTE ? [llamar(cuadra)] : [];
      }),
    ),
  );
  expect([...new Set(dientes)].sort()).toEqual(Object.keys(CON_DIENTE).sort());
});

test('en el centro cada calle sigue derecho al pasar un cruce', () => {
  const sitio = ({ nombre, en }: (typeof empalmes)[number]) =>
    `${nombre} en ${en.x.toFixed(0)}, ${en.z.toFixed(0)}`;
  const cerca = empalmes.filter(({ en }) => delCentro(en));
  expect(cerca.filter(({ giro }) => giro > GIRO).map(sitio)).toEqual(Object.keys(DOBLAN).reverse());
  expect(cerca.filter(({ corrido }) => corrido > CORRIDO).map(sitio)).toEqual(
    Object.keys(CORRIDOS),
  );
  expect(cerca.filter(({ pendiente }) => pendiente > PENDIENTE).map(sitio)).toEqual([]);
});
