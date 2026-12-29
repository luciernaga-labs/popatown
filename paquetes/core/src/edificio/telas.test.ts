import { expect, test } from 'vitest';
import type { Edificio, Estilo, Medida, Pieza } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { ponerEdificio } from './edificio.ts';
import { ponerTelas } from './telas.ts';

const estilo: Estilo = {
  pisosPorDefecto: 1,
  alturaPiso: 3,
  colores: {
    cielo: 0,
    suelo: 0,
    via: 0,
    muro: 0,
    techo: 0,
    carpinteria: 0,
    hierro: 0,
    piedra: 0,
  },
};
const proyeccion = crearProyeccion([0, 0]);
const esquina = (x: number, z: number) => proyeccion.aCoordenada({ x, z });

const FILAS: readonly (readonly Medida[])[] = [2, 1.5, 1].map((alto, i) => [
  [0, alto, 1],
  [0.5, alto - 0.2 * i, 1.2],
  [1, alto - 0.3 * i, 1],
]);
const franja = (i: number, alViento: boolean): Pieza => ({
  forma: 'lamina',
  filas: FILAS.slice(i, i + 2),
  alViento,
  color: 0xff0000 >> (i * 8),
});

const casa = (alViento: boolean): Edificio => ({
  id: 'casa',
  contorno: [esquina(0, 0), esquina(10, 0), esquina(10, 8), esquina(0, 8)],
  fachada: {
    techo: 'plano',
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          {
            tipo: 'adorno',
            en: [-2, 2],
            base: 1,
            piezas: [franja(0, alViento), franja(1, alViento)],
          },
        ],
      },
    ],
  },
});

function levantar(edificio: Edificio) {
  const muros = new Malla();
  const telas = { malla: new Malla(), suelto: [], afuera: [] };
  ponerEdificio(muros, edificio, estilo, proyeccion);
  ponerTelas(telas, edificio, estilo, proyeccion);
  return { muros: muros.posiciones, telas };
}

test('la tela al viento sale del muro y queda en el mismo sitio', () => {
  const [quieta, suelta] = [levantar(casa(false)), levantar(casa(true))];
  const puntos = (posiciones: readonly number[]) =>
    Array.from({ length: posiciones.length / 3 }, (_, i) =>
      posiciones
        .slice(i * 3, i * 3 + 3)
        .map((metros) => metros.toFixed(6))
        .join(),
    ).sort();
  expect(quieta.telas.suelto).toEqual([]);
  expect(suelta.telas.suelto.length).toBeGreaterThan(0);
  expect(puntos([...suelta.muros, ...suelta.telas.malla.posiciones])).toEqual(puntos(quieta.muros));
});

test('la orilla cosida no se mueve y las franjas no se separan', () => {
  const { malla, suelto, afuera } = levantar(casa(true)).telas;
  const medidas = new Map<string, Set<number>>();
  for (const [i, metros] of suelto.entries()) {
    const punto = `${malla.posiciones.slice(i * 3, i * 3 + 3)}`;
    medidas.set(punto, (medidas.get(punto) ?? new Set()).add(metros));
  }
  // Tres filas de tres puntos en cada una de las dos copias.
  expect(medidas.size).toBe(18);
  expect([...medidas.values()].every(({ size }) => size === 1)).toBe(true);
  expect([...medidas.values()].filter((metros) => metros.has(0))).toHaveLength(6);
  expect(afuera).toHaveLength(suelto.length * 2);
  expect(afuera.filter((_, i) => i % 2 === 1).every((z) => z > 0.99)).toBe(true);
});
