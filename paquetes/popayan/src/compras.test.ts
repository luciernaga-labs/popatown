import {
  abrirVenta,
  avanzarVenta,
  crearProyeccion,
  crearRelieve,
  lugarDeCliente,
  poblar,
  ponerVentas,
  reunirEstorbos,
  sacarAmbulantes,
  trazarRutas,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const ambulantes = sacarAmbulantes(popayan, relieve.partes, proyeccion);
const ventas = ponerVentas(popayan, relieve.partes, proyeccion, ambulantes);
const { postes, negocios } = reunirEstorbos(popayan, relieve, proyeccion);
const estorbos = [...postes, ...negocios.flatMap((uno) => uno.postes)];
const semilla = popayan.gente?.semilla ?? 0;
const rutas = poblar(popayan, trazarRutas(popayan, relieve.partes, proyeccion), semilla).map(
  ({ recorrido }) => recorrido,
);
const PASO = 1 / 10;

test('les compran al de los raspados y al del tinto', () => {
  expect(ventas.map(({ negocio }) => negocio)).toEqual(['raspados-1', 'tinto']);
});

describe.each(ventas)('la venta de $id', (puesta) => {
  test('en una hora todos compran y nadie tropieza con nada', () => {
    const venta = abrirVenta(puesta);
    let [entreEllos, aEstorbos, aCaminantes, desnivel] = [9, 9, 9, 0];
    for (let t = 0; t < 3600; t += PASO) {
      avanzarVenta(venta, PASO, { abierto: true, lluvia: 0, esta: () => true });
      const lugares = puesta.clientes.map((_, i) => lugarDeCliente(venta, i));
      for (const [i, a] of lugares.entries()) {
        for (const b of lugares.slice(i + 1))
          entreEllos = Math.min(entreEllos, Math.hypot(a.x - b.x, a.z - b.z));
      }
      // Lo que no se mueve se mira cada segundo: entre uno y otro avanzan un metro.
      const a = lugares[Math.floor(t * 10) % lugares.length];
      if (!a) continue;
      const piso = relieve.alturaEn(a) - relieve.terrenoEn(a);
      desnivel = Math.max(desnivel, Math.abs(piso - a.y));
      for (const { centro, radio } of estorbos)
        aEstorbos = Math.min(aEstorbos, Math.hypot(centro.x - a.x, centro.z - a.z) - radio);
      for (const { desde, hasta, largo } of rutas) {
        const [ux, uz] = [(hasta.x - desde.x) / largo, (hasta.z - desde.z) / largo];
        const avance = (a.x - desde.x) * ux + (a.z - desde.z) * uz;
        const s = Math.min(Math.max(avance, 0), largo);
        const lejos = Math.hypot(desde.x + ux * s - a.x, desde.z + uz * s - a.z);
        aCaminantes = Math.min(aCaminantes, lejos);
      }
    }
    const compras = venta.clientes.map((uno) => uno.compras);
    expect(Math.min(...compras)).toBeGreaterThan(4);
    expect(entreEllos).toBeGreaterThan(0.6);
    expect(desnivel).toBeLessThan(0.03);
    expect(aEstorbos).toBeGreaterThan(0.15);
    expect(aCaminantes).toBeGreaterThan(0.5);
  });
});
