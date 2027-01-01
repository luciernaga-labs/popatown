import { crearProyeccion, type Punto, rodea } from '@popatown/core';
import { expect, test } from 'vitest';
import centro from '../datos/centro.json' with { type: 'json' };
import nororiente from '../datos/nororiente.json' with { type: 'json' };
import mapa from '../datos/oriente.json' with { type: 'json' };
import { popayan } from './index.ts';
import { filas, oriente } from './oriente.ts';

const { aMetros } = crearProyeccion(popayan.origen);
const plantas = popayan.edificios.map(({ id, contorno }) => ({ id, borde: contorno.map(aMetros) }));
const estimadas = plantas.filter(({ id }) => id.startsWith('estimada-'));
const bordeDelPaseo = (popayan.paseo?.limite ?? []).map(aMetros);

test('la Ermita y la Licorera están en el mapa', () => {
  const nombres = popayan.edificios.map(({ nombre }) => nombre);
  expect(nombres).toContain('La Ermita');
  expect(nombres).toContain('Licorera del Cauca');
});

test('la zona nueva no repite nada del centro', () => {
  for (const lista of ['edificios', 'vias', 'suelos'] as const) {
    const viejos = new Set(centro[lista].map(({ id }) => id));
    expect(mapa[lista].filter(({ id }) => viejos.has(id))).toEqual([]);
  }
  const ids = [...popayan.edificios, ...popayan.vias].map(({ id }) => id);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

test('se puede caminar por la carrera 2 hasta el frente del Museo de Historia Natural', () => {
  const ruta = [
    [489, -10],
    [522, -105],
    [541, -156],
    [594, -141],
    [604, -134],
  ].map(([x = 0, z = 0]) => ({ x, z }));
  expect(ruta.filter((punto) => !rodea(bordeDelPaseo, punto))).toEqual([]);
  expect(ruta.filter((punto) => plantas.some(({ borde }) => rodea(borde, punto)))).toEqual([]);
  const calles = new Set(nororiente.vias.map(({ id }) => id));
  const conCarros = popayan.vias.filter(({ id, transito }) => calles.has(id) && transito);
  expect(conCarros).toEqual([]);
});

test('están todas las casas estimadas y ninguna se mete en otra', () => {
  const pedidas = Object.values(filas).reduce(
    (suma, { casas }) => suma + (typeof casas === 'number' ? casas : casas.length),
    0,
  );
  expect(estimadas).toHaveLength(pedidas);
  const metidas = estimadas.flatMap((casa) => {
    const adentro = muestra(casa.borde);
    const cerca = ({ borde }: (typeof plantas)[number]) =>
      borde.some(({ x, z }) => casa.borde.some((p) => Math.hypot(p.x - x, p.z - z) < 60));
    return plantas
      .filter((otra) => otra.id !== casa.id && cerca(otra))
      .filter(({ borde }) => adentro.some((punto) => rodea(borde, punto)))
      .map(({ id }) => `${casa.id} en ${id}`);
  });
  expect(metidas).toEqual([]);
});

test('se puede caminar del parque a la Ermita y a la Licorera', () => {
  const calles = [...oriente.vias, ...centro.vias].filter(({ id }) =>
    ['via-350309002', 'via-51366232', 'via-566815061', 'via-1598012300'].includes(id),
  );
  expect(calles).toHaveLength(4);
  const puntos = calles.flatMap(({ trazado }) =>
    trazado.map(([longitud = 0, latitud = 0]) => aMetros([longitud, latitud])),
  );
  expect(puntos.filter((punto) => !rodea(bordeDelPaseo, punto))).toEqual([]);
  expect(puntos.filter((punto) => plantas.some(({ borde }) => rodea(borde, punto)))).toEqual([]);
});

/** Puntos repartidos por dentro de una casa de cuatro esquinas o más. */
function muestra(borde: readonly Punto[]): Punto[] {
  const [xs, zs] = [borde.map(({ x }) => x), borde.map(({ z }) => z)];
  const puntos: Punto[] = [];
  for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x += 1) {
    for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs); z += 1) {
      if (rodea(borde, { x, z })) puntos.push({ x, z });
    }
  }
  return puntos;
}
