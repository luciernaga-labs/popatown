import { describe, expect, test } from 'vitest';
import { repartirSol } from '../luz/dia.ts';
import { metrosEntre } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { centrarSombra, type Relevo, relevar } from './sombra.ts';

const PARADAS = 720;
const ORIGEN = { x: 0, z: 0 };
const LEJOS = { x: 40, z: 0 };
const CUADRO = 1 / 60;

/** Pasa los cuadros y revisa en cada uno que ninguna sombra se rehaga mientras alumbra. */
function pasar(
  inicio: Relevo,
  cuadros: number,
  horaEn: (segundos: number) => number,
  centroEn: (segundos: number) => Punto,
  cuadro = CUADRO,
) {
  let relevo = inicio;
  let rehechas = 0;
  for (let i = 1; i <= cuadros; i++) {
    const antes = relevo;
    const [hora, centro] = [horaEn(i * cuadro), centroEn(i * cuadro)];
    relevo = relevar(antes, repartirSol(hora, PARADAS), centro, cuadro);
    const cambian = relevo.puestas.map((puesta, cual) => puesta !== antes.puestas[cual]);
    if (cambian[0]) expect(relevo.parte).toBe(0);
    if (cambian[1]) expect(relevo.parte).toBe(1);
    expect(Math.abs(relevo.parte - antes.parte)).toBeLessThanOrEqual(cuadro * 2 + 1e-9);
    rehechas += cambian.filter(Boolean).length;
  }
  return { relevo, rehechas };
}

const empezar = (hora: number, centro: Punto = ORIGEN) =>
  relevar(undefined, repartirSol(hora, PARADAS), centro, 0);

describe('centro de la sombra', () => {
  test('en el parque no se mueve, y al alejarse da un salto', () => {
    expect(centrarSombra(ORIGEN, { x: 28, z: -28 })).toBe(ORIGEN);
    expect(centrarSombra(ORIGEN, { x: 41, z: 3 })).toEqual(LEJOS);
  });

  test('quien va y viene en el límite no la hace ir y venir', () => {
    const centro = centrarSombra(ORIGEN, { x: 41, z: 0 });
    expect(centrarSombra(centro, { x: 39, z: 0 })).toBe(centro);
    expect(centrarSombra(centro, { x: 5, z: 0 })).toBe(centro);
  });

  test('después de un salto, quien mira queda bien adentro', () => {
    for (let x = 0; x < 400; x += 7) {
      const donde = { x, z: 170 - x / 3 };
      expect(metrosEntre(centrarSombra(ORIGEN, donde), donde)).toBeLessThanOrEqual(40);
    }
  });
});

describe('relevo de los soles', () => {
  test('sin moverse, la luz va con la hora', () => {
    const horaEn = (segundos: number) => 10 + segundos / 45;
    let relevo = empezar(10);
    for (let i = 1; i < 1200; i++) {
      const paradas = repartirSol(horaEn(i * CUADRO), PARADAS);
      relevo = relevar(relevo, paradas, ORIGEN, CUADRO);
      // Al rehacer una, la luz se queda en cero ese cuadro: menos de lo que se nota.
      expect(Math.abs(relevo.parte - paradas[0].parte)).toBeLessThan(0.02);
      expect(relevo.puestas.map(({ hora }) => hora)).toEqual(paradas.map(({ hora }) => hora));
    }
  });

  test('con la hora quieta corre las dos, una después de otra, y devuelve la luz', () => {
    const inicio = empezar(10.01);
    const { relevo, rehechas } = pasar(
      inicio,
      90,
      () => 10.01,
      () => LEJOS,
    );
    expect(rehechas).toBe(2);
    expect(relevo.puestas.map(({ centro }) => centro)).toEqual([LEJOS, LEJOS]);
    expect(relevo.parte).toBe(inicio.parte);
    expect(relevo.sigue).toBe(false);
  });

  test.each([1 / 60, 1 / 15, 1 / 10])(
    'con el día andando y de prisa, la sombra nunca salta: cuadros de %f s',
    (cuadro) => {
      const centroEn = (segundos: number) => ({ x: Math.floor(segundos / 3) * 40, z: 0 });
      const horaEn = (segundos: number) => 9 + segundos / 45;
      const { relevo } = pasar(empezar(9), 60 / cuadro, horaEn, centroEn, cuadro);
      expect(relevo.puestas.every(({ centro }) => centro.x >= 760)).toBe(true);
    },
  );

  test('al llegar a otro sitio o a otra hora las rehace de una vez', () => {
    const otro = { x: 400, z: 160 };
    const lejos = relevar(empezar(10), repartirSol(10, PARADAS), otro, CUADRO);
    expect(lejos.puestas.map(({ centro }) => centro)).toEqual([otro, otro]);
    const tarde = repartirSol(17.02, PARADAS);
    expect(relevar(empezar(10), tarde, ORIGEN, 0)).toMatchObject({ parte: tarde[0].parte });
  });
});
