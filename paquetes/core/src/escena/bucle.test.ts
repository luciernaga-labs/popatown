import { describe, expect, test } from 'vitest';
import { type Cuadro, crearBucle } from './bucle.ts';

/** Una pantalla de mentira que avisa `porSegundo` veces. */
function crearPantalla(porSegundo: number) {
  let instante = 0;
  let id = 0;
  let avisos = new Map<number, (instante: number) => void>();
  return {
    requestAnimationFrame(aviso: (instante: number) => void) {
      avisos.set(++id, aviso);
      return id;
    },
    cancelAnimationFrame: (cual: number) => void avisos.delete(cual),
    correr(segundos: number, enCada = () => {}) {
      for (let i = 0; i < segundos * porSegundo; i++) {
        instante += 1000 / porSegundo;
        const ahora = avisos;
        avisos = new Map();
        for (const aviso of ahora.values()) aviso(instante);
        enCada();
      }
    },
    espera: () => avisos.size > 0,
  };
}

const armar = (
  porSegundo: number,
  tope: number,
  sigue: () => boolean,
  topeAlPedir = Number.POSITIVE_INFINITY,
) => armarCon(porSegundo, () => (sigue() ? tope : 0), topeAlPedir);

const armarCon = (porSegundo: number, seguir: () => number, topeAlPedir: number) => {
  const pantalla = crearPantalla(porSegundo);
  const cuadros: Cuadro[] = [];
  const bucle = crearBucle(
    topeAlPedir,
    (cuadro) => {
      cuadros.push(cuadro);
      return seguir();
    },
    pantalla,
  );
  return { pantalla, cuadros, bucle };
};

describe('bucle', () => {
  test('si nada se mueve, pinta una vez y se detiene', () => {
    const { pantalla, cuadros, bucle } = armar(60, 30, () => false);
    bucle.pedir();
    bucle.pedir();
    pantalla.correr(1);
    expect(cuadros).toEqual([{ objetivo: 60 }]);
    expect(pantalla.espera()).toBe(false);
  });

  test.each([
    [60, 30, 30],
    [90, 30, 30],
    [120, 30, 30],
    [60, 60, 60],
    [75, 60, 75],
    [120, 60, 60],
  ])('en una pantalla de %d con tope de %d pinta %d por segundo', (pantallas, tope, esperados) => {
    const { pantalla, cuadros, bucle } = armar(pantallas, tope, () => true);
    bucle.pedir();
    pantalla.correr(10);
    expect(cuadros.length / 10).toBeCloseTo(esperados, 0);
  });

  test('mientras la cámara se mueve no hay tope', () => {
    const { pantalla, cuadros, bucle } = armar(60, 30, () => true);
    bucle.pedir();
    pantalla.correr(1, bucle.pedir);
    expect(cuadros).toHaveLength(60);
    expect(cuadros.at(-1)?.objetivo).toBe(60);
    pantalla.correr(1);
    expect(cuadros.length).toBeLessThanOrEqual(91);
    expect(cuadros.at(-1)?.objetivo).toBe(30);
  });

  test('el tope puede cambiar en cada cuadro, como al empezar a andar', () => {
    let tope = 30;
    const { pantalla, cuadros, bucle } = armarCon(60, () => tope, 60);
    const contar = () => {
      const antes = cuadros.length;
      pantalla.correr(2);
      return (cuadros.length - antes) / 2;
    };
    bucle.pedir();
    expect(contar()).toBeCloseTo(30, -0.5);
    tope = 60;
    expect(contar()).toBeGreaterThan(58);
    tope = 30;
    expect(contar()).toBeLessThan(32);
  });

  test('en una pantalla de 120 un celular mira a 60, y el último pedido no se pierde', () => {
    const { pantalla, cuadros, bucle } = armar(120, 60, () => false, 60);
    bucle.pedir();
    pantalla.correr(1, bucle.pedir);
    expect(cuadros.length).toBeGreaterThan(58);
    expect(cuadros.length).toBeLessThan(62);
    const antes = cuadros.length;
    pantalla.correr(1);
    expect(cuadros.length).toBe(antes + 1);
  });

  test('se detiene cuando ya no hay nada a la vista, y la pausa no cuenta como un cuadro largo', () => {
    let gente = true;
    const { pantalla, cuadros, bucle } = armar(60, 60, () => gente);
    bucle.pedir();
    pantalla.correr(1);
    gente = false;
    pantalla.correr(5);
    expect(cuadros).toHaveLength(61);
    expect(pantalla.espera()).toBe(false);
    bucle.pedir();
    pantalla.correr(1);
    expect(cuadros.at(-1)).toEqual({ objetivo: 60 });
  });

  test('parar corta el cuadro que venía y pedir lo despierta', () => {
    const { pantalla, cuadros, bucle } = armar(60, 60, () => true);
    bucle.pedir();
    pantalla.correr(1);
    bucle.parar();
    pantalla.correr(1);
    expect(cuadros).toHaveLength(60);
    bucle.pedir();
    pantalla.correr(1);
    expect(cuadros).toHaveLength(120);
    expect(cuadros[60]).toEqual({ objetivo: 60 });
  });
});
