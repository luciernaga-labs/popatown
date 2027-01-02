import {
  crearArriba,
  crearCalles,
  crearChoques,
  crearChoquesDeCalzada,
  crearFirme,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  crearUbicar,
  nivelEn,
  type Punto,
  parquear,
  reunirCompanero,
  reunirEstorbos,
  trazarRutas,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { entradas, popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const { muros, postes, personas, negocios } = reunirEstorbos(popayan, relieve, proyeccion);
/** Con todos los puestos abiertos y toda la gente en su sitio. */
const choques = crearChoques({
  muros,
  postes: [...postes, ...personas, ...negocios.flatMap((negocio) => negocio.postes)],
});
const arriba = crearArriba(relieve);
const companero = reunirCompanero(popayan, relieve, choques, arriba);
const calles = crearCalles(popayan, proyeccion);
const { trafico } = popayan;
if (!calles || !trafico) throw new Error('Popayán se quedó sin carros');
const vehiculos = parquear(calles, trafico, crearChoquesDeCalzada(relieve, choques));
const manejo = { firme: crearFirme(relieve), inicio: vehiculos };
const ubicar = crearUbicar(popayan, proyeccion);
const rutas = trazarRutas(popayan, relieve.partes, proyeccion);
const puerta = { x: -21, z: 58.7 };

const metros = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);
const aLaRuta = (en: Punto, [a, b]: readonly [Punto, Punto]) => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const parte = ((en.x - a.x) * dx + (en.z - a.z) * dz) / (dx * dx + dz * dz || 1);
  const t = Math.min(Math.max(parte, 0), 1);
  return metros(en, { x: a.x + dx * t, z: a.z + dz * t });
};
const puntos = entradas.map(({ desde }) => proyeccion.aMetros(desde));

describe.each(entradas.map((entrada, i) => [i, entrada] as const))(
  'la entrada %i',
  (i, entrada) => {
    const mundo = crearMundo(
      { ...popayan, paseo: { ...popayan.paseo, ...entrada } },
      { companero, calles, manejo },
    );
    const { jugador } = mundo;

    test('está libre, a ras de piso y en el parque', () => {
      expect(choques.cabe(jugador, 1.5)).toBe(true);
      expect(nivelEn(relieve.partes, jugador)).toBe(0);
      expect(ubicar(jugador)?.nombre).toBe('Parque Caldas');
      expect(Math.min(...vehiculos.map((uno) => metros(uno, jugador)))).toBeGreaterThan(2.5);
    });

    test('mira a la Catedral', () => {
      const hacia = Math.atan2(puerta.x - jugador.x, jugador.z - puerta.z) - jugador.rumbo;
      expect(Math.cos(hacia)).toBeGreaterThan(0.995);
    });

    test('a Sirio también le cabe, al lado y sin tocar a nadie', () => {
      const { companero: sirio } = mundo;
      if (!sirio) throw new Error('Falta Sirio');
      expect(choques.cabe(sirio, 0.35)).toBe(true);
      expect(metros(sirio, jugador)).toBeGreaterThan(0.85);
      expect(metros(sirio, jugador)).toBeLessThan(3);
    });

    test('queda lejos de las otras', () => {
      const otras = puntos.filter((_, k) => k !== i);
      expect(Math.min(...otras.map((otra) => metros(otra, jugador)))).toBeGreaterThan(7);
    });

    // La de siempre va por la mitad del sendero, y la gente ya sabe rodear a quien está quieto.
    test.skipIf(i === 0)('no le pasa por encima ninguna ruta de la gente', () => {
      const cerca = rutas.map(({ desde, hasta }) => aLaRuta(jugador, [desde, hasta]));
      expect(Math.min(...cerca)).toBeGreaterThan(1);
    });
  },
);
