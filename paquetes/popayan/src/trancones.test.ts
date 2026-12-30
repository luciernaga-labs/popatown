import {
  avanzarTrafico,
  crearCalles,
  crearCirculacion,
  crearProyeccion,
  dondeVa,
  type Pose,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

// Va aparte de `transito.test.ts` porque cada archivo corre en su propio hilo, y esta es la prueba más lenta.

const calles = crearCalles(popayan, crearProyeccion(popayan.origen));
if (!calles || !popayan.trafico) throw new Error('Faltan las calles');
const { red, vehiculos, tapa } = calles;
const { trafico } = popayan;

/** Metros del parque, y cuántos vehículos deben pasarle cerca a quien se queda ahí diez minutos. */
test.each([
  { sitio: 'la carrera 7 junto al teatro', x: -15, z: -110, pasan: 80 },
  { sitio: 'la carrera 6 con calle 4', x: 75, z: -30, pasan: 120 },
  { sitio: 'la carrera 4 con calle 4', x: 262, z: 30, pasan: 160 },
  { sitio: 'la calle 5, a media cuadra', x: 172, z: 102, pasan: 120 },
  { sitio: 'la calle 3 con carrera 3', x: 388, z: -41, pasan: 160 },
])(
  'diez minutos en $sitio, con carros siempre a la vista, sin trancones ni encimados',
  ({ x, z, pasan }) => {
    const foco = { x, z };
    const problemas = new Set<string>();
    const cerca = new Set<string>();
    let [motos, todos] = [0, 0];
    let actual = crearCirculacion(calles, trafico, foco);
    expect(actual.carros.filter(({ espera }) => espera <= 0).length).toBeGreaterThan(60);
    for (let paso = 0; paso < 10 * 60 * 30; paso++) {
      actual = avanzarTrafico(actual, calles, { foco }, 1 / 30);
      for (const { id, quieto } of actual.carros) if (quieto > 30) problemas.add(`${id}: trancado`);
      if (paso % 10 !== 0) continue;
      const enLaCalle = actual.carros
        .filter(({ espera }) => espera <= 0)
        .map(({ id, viaje, vehiculo, ruta, avance }) => {
          const { largo = 0, ancho = 0, adelanta } = vehiculos[vehiculo] ?? {};
          return { quien: `${id}-${viaje}`, largo, ancho, ...dondeVa(red, ruta, avance, adelanta) };
        });
      const seVe = enLaCalle.some(
        (uno) => Math.hypot(uno.x - x, uno.z - z) < 120 && !tapa?.(foco, uno),
      );
      if (!seVe) problemas.add('no se ve ninguno');
      todos += enLaCalle.length;
      motos += enLaCalle.filter(({ ancho }) => ancho < 1).length;
      for (const [i, uno] of enLaCalle.entries()) {
        if (Math.hypot(uno.x - x, uno.z - z) < 12) cerca.add(uno.quien);
        for (const otro of enLaCalle.slice(i + 1)) {
          if (seTocan(uno, otro)) problemas.add(`${uno.quien} y ${otro.quien}: encimados`);
        }
      }
    }
    expect([...problemas]).toEqual([]);
    expect(cerca.size).toBeGreaterThan(pasan);
    expect(motos / todos).toBeGreaterThan(0.6);
  },
);

interface Caja extends Pose {
  readonly largo: number;
  readonly ancho: number;
}

/** Si dos rectángulos girados se montan: no hay ningún eje que los separe. */
function seTocan(a: Caja, b: Caja): boolean {
  if (Math.hypot(a.x - b.x, a.z - b.z) > (a.largo + b.largo) / 2 + 1) return false;
  return [a.rumbo, a.rumbo + Math.PI / 2, b.rumbo, b.rumbo + Math.PI / 2].every((rumbo) => {
    const alcance = (caja: Caja) =>
      (caja.largo * Math.abs(Math.cos(caja.rumbo - rumbo)) +
        caja.ancho * Math.abs(Math.sin(caja.rumbo - rumbo))) /
      2;
    const distancia = (a.x - b.x) * Math.sin(rumbo) - (a.z - b.z) * Math.cos(rumbo);
    return Math.abs(distancia) <= alcance(a) + alcance(b);
  });
}
