import {
  abrirVenta,
  avanzarVenta,
  lugarDeCliente,
  metrosEntre,
  type Punto,
  poblar,
  ponerVentas,
  sacarAmbulantes,
  trazarRutas,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';
import { estorbos } from './pruebas/calle.ts';
import { proyeccion, relieve } from './pruebas/ciudad.ts';

const ambulantes = sacarAmbulantes(popayan, relieve.partes, proyeccion);
const ventas = ponerVentas(popayan, relieve.partes, proyeccion, ambulantes);
const postes = [...estorbos.postes, ...estorbos.negocios.flatMap((uno) => uno.postes)];
const semilla = popayan.gente?.semilla ?? 0;
/** Los puntos por donde va alguien, cada medio metro. */
const camino = poblar(popayan, trazarRutas(popayan, relieve.partes, proyeccion), semilla).flatMap(
  ({ recorrido: { linea } }) => linea?.puntos ?? [],
);
const PASO = 1 / 10;
/** Metros. */
const LEJOS = 9;

test('les compran al de los raspados y al del tinto', () => {
  expect(ventas.map(({ negocio }) => negocio)).toEqual(['raspados-1', 'tinto']);
});

describe.each(ventas)('la venta de $id', (puesta) => {
  test('en una hora todos compran y nadie tropieza con nada', () => {
    const venta = abrirVenta(puesta);
    // Lo que queda a más de nueve metros de su vuelta no le quita el puesto a lo más cercano.
    const sitios = [...puesta.vuelta, ...puesta.clientes.map(({ descansa }) => descansa)];
    const cerca = (lejania: (en: Punto) => number) => sitios.some((en) => lejania(en) < LEJOS);
    const suyos = postes.filter(({ centro, radio }) =>
      cerca((en) => metrosEntre(en, centro) - radio),
    );
    const pasan = [...new Set(camino)].filter((punto) => cerca((en) => metrosEntre(en, punto)));
    let [entreEllos, aEstorbos, aCaminantes, desnivel] = [LEJOS, LEJOS, LEJOS, 0];
    for (let t = 0; t < 3600; t += PASO) {
      avanzarVenta(venta, PASO, { abierto: true, lluvia: 0, esta: () => true });
      const lugares = puesta.clientes.map((_, i) => lugarDeCliente(venta, i));
      for (const [i, a] of lugares.entries()) {
        for (const b of lugares.slice(i + 1)) entreEllos = Math.min(entreEllos, metrosEntre(a, b));
      }
      // Lo que no se mueve se mira cada segundo: entre uno y otro avanzan un metro.
      const a = lugares[Math.floor(t * 10) % lugares.length];
      if (!a) continue;
      const piso = relieve.alturaEn(a) - relieve.terrenoEn(a);
      desnivel = Math.max(desnivel, Math.abs(piso - a.y));
      for (const { centro, radio } of suyos)
        aEstorbos = Math.min(aEstorbos, metrosEntre(centro, a) - radio);
      for (const punto of pasan) aCaminantes = Math.min(aCaminantes, metrosEntre(a, punto));
    }
    const compras = venta.clientes.map((uno) => uno.compras);
    expect(Math.min(...compras)).toBeGreaterThan(4);
    expect(entreEllos).toBeGreaterThan(0.6);
    expect(desnivel).toBeLessThan(0.03);
    expect(aEstorbos).toBeGreaterThan(0.15);
    expect(aCaminantes).toBeGreaterThan(0.5);
  });
});
