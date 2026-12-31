import { expect, test } from 'vitest';
import type { Via } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { avanzarTrafico, crearCirculacion } from './avanzar.ts';
import { dondeVa, quedaLejos } from './carro.ts';
import { bultosCerca } from './esquivar.ts';
import { crearRed } from './red.ts';

const proyeccion = crearProyeccion([10, 45]);
/** De a dos puntos por punta: por una se entra al mapa y por la otra se sale. */
const PEDAZOS = [
  { nombre: 'entrada', puntos: [-240, -160], sentido: 'ida' },
  { nombre: 'centro', puntos: [-160, -80, 0, 80, 160], sentido: 'ambos' },
  { nombre: 'salida', puntos: [160, 240], sentido: 'ida' },
] as const;
/** Cuadras torcidas con calles anchas de dos sentidos: ahí el carril va lejos del eje. */
const red = crearRed(
  {
    vias: [-80, 0, 80].flatMap((en) =>
      PEDAZOS.flatMap(({ nombre, puntos, sentido }): Via[] => {
        const calle = (id: string, aPunto: (a: number) => { x: number; z: number }): Via => ({
          id: `${id} ${en}, ${nombre}`,
          ancho: 14,
          trazado: puntos.map((a) => proyeccion.aCoordenada(aPunto(a))),
          transito: { sentido, velocidad: 8 },
        });
        return [
          calle('calle', (x) => ({ x, z: en + x * 0.3 })),
          calle('carrera', (z) => ({ x: en - z * 0.3, z })),
        ];
      }),
    ),
  },
  proyeccion,
);
const vehiculos = {
  carro: { largo: 4, ancho: 1.7, velocidad: 9, aceleracion: 3.6, frenado: 7.8, peso: 1 },
  moto: { largo: 2, ancho: 0.8, velocidad: 11, aceleracion: 4, frenado: 8, peso: 1 },
};

test.each([1, 2, 3])(
  'descartar los lejanos no cambia cuáles están cerca (semilla %i)',
  (semilla) => {
    const METROS = 24;
    let actual = crearCirculacion({ red, vehiculos }, { densidad: 30, semilla }, { x: 90, z: 0 });
    let [cerca, descartados] = [0, 0];
    for (let paso = 0; paso < 60 * 30; paso++) {
      const jugador = { x: Math.cos(paso / 200) * 90, z: Math.sin(paso / 200) * 90 };
      actual = avanzarTrafico(
        actual,
        { red, vehiculos },
        { foco: jugador, estorbos: [jugador] },
        1 / 30,
      );
      if (paso % 5 !== 0) continue;
      // Uno por uno y sin descartar a nadie.
      const deVerdad = actual.carros.flatMap(({ vehiculo, ruta, avance, espera }) => {
        if (espera > 0) return [];
        const { largo, ancho } = vehiculos[vehiculo === 'moto' ? 'moto' : 'carro'];
        const pose = dondeVa(red, ruta, avance);
        const lejos = Math.hypot(pose.x - jugador.x, pose.z - jugador.z);
        if (quedaLejos(red, ruta, avance, jugador, METROS)) descartados++;
        return lejos > METROS + largo / 2 ? [] : [{ ...pose, largo, ancho }];
      });
      expect(bultosCerca(actual, { red, vehiculos }, jugador, METROS)).toEqual(deVerdad);
      cerca += deVerdad.length;
    }
    expect(red.carrilMayor).toBe(1.5);
    expect(cerca).toBeGreaterThan(100);
    expect(descartados).toBeGreaterThan(actual.carros.length * 360 * 0.35);
  },
);
