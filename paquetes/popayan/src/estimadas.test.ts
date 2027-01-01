import {
  apoyarCasas,
  crearProyeccion,
  crearTerreno,
  type Edificio,
  estimarFachadas,
  Malla,
  partir,
  ponerEdificio,
  revisarCiudad,
  tramoDe,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { cuadras, TOPE } from './fachadas/cuadras.ts';
import { popayan } from './index.ts';

const { estilo } = popayan;
const proyeccion = crearProyeccion(popayan.origen);
const { terrenoEn } = crearTerreno(popayan.terreno, proyeccion);
const estimada = estimarFachadas(popayan, proyeccion, terrenoEn);
const parejas = popayan.edificios.flatMap((antes, i) => {
  const despues = estimada.edificios[i];
  return despues && despues !== antes ? [{ antes, despues }] : [];
});

const triangulosDe = (edificio: Edificio) => {
  const malla = new Malla();
  ponerEdificio(malla, edificio, estilo, proyeccion);
  return malla.posiciones.length / 9;
};

test('la ciudad con fachadas estimadas cumple el contrato del core', () => {
  expect(revisarCiudad(estimada)).toEqual([]);
});

test('casi todas las casas que dan a la calle quedan con puerta', () => {
  const nuevas = parejas.filter(({ antes }) => !antes.fachada);
  expect(nuevas.length).toBeGreaterThan(250);
  const conPuerta = nuevas.filter(({ despues }) =>
    despues.fachada?.frentes.some(({ detalles = [] }) =>
      detalles.some((detalle) => detalle.tipo === 'vano' && detalle.base === 0),
    ),
  );
  expect(conPuerta.length / nuevas.length).toBeGreaterThan(0.95);
});

test('las recetas quedan como estaban, y a la misma altura', () => {
  const [antes, despues] = [popayan, estimada].map((ciudad) =>
    apoyarCasas(ciudad, proyeccion, terrenoEn),
  );
  const conReceta = new Set(cuadras.flatMap((cuadra) => Object.keys(cuadra)));
  for (const [i, { id, fachada }] of popayan.edificios.entries()) {
    if (!conReceta.has(id)) continue;
    const frentes = estimada.edificios[i]?.fachada?.frentes ?? [];
    expect(
      frentes.filter(({ estimado }) => !estimado),
      id,
    ).toEqual(fachada?.frentes);
    // Si la receta no trae puertas, las estimadas son las que dicen a qué altura se para.
    if (!fachada?.frentes.length) continue;
    expect(despues?.(id), id).toEqual(antes?.(id));
  }
});

test('ninguna puerta estimada queda en el aire', () => {
  const apoyos = apoyarCasas(estimada, proyeccion, terrenoEn);
  const lejos = parejas.flatMap(({ despues }) => {
    const { base, pie } = apoyos(despues.id);
    if (base === pie) return [];
    return partir(despues, estilo, proyeccion).flatMap((parte) =>
      (parte.acabado?.frentes ?? []).flatMap((frente) => {
        const tramo = tramoDe(parte, frente);
        if (!frente.estimado || !tramo) return [];
        const { origen, u, largo } = tramo;
        return (frente.detalles ?? []).flatMap((detalle) => {
          if (detalle.tipo !== 'vano' || detalle.base > 0) return [];
          return detalle.en.flatMap((en) => {
            const lejosDelOrigen = largo / 2 - en;
            const x = origen.x + u.x * lejosDelOrigen;
            const z = origen.z + u.z * lejosDelOrigen;
            const baja = base - terrenoEn({ x, z });
            return baja > 0.4 || baja < -0.1 ? [`${despues.id}: ${baja.toFixed(2)} m`] : [];
          });
        });
      }),
    );
  });
  expect(lejos).toEqual([]);
});

test('una fachada estimada no pesa más que una con receta', () => {
  const pesados = parejas
    .map(({ antes, despues }) => [despues.id, triangulosDe(despues) - triangulosDe(antes)] as const)
    .filter(([, triangulos]) => triangulos > TOPE);
  expect(pesados).toEqual([]);
});
