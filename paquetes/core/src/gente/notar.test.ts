import { describe, expect, it } from 'vitest';
import { type Atencion, atender, crearAtencion, desatender, notar } from './notar.ts';

const CUADRO = 1 / 30;
const ADULTO = { altura: 1.65, distraido: false };
const OJOS = { x: 0, y: 1.5, z: 0 };
const gente = (cuantos: number, como = ADULTO) =>
  Array.from({ length: cuantos }, (_, i) => crearAtencion({ id: `alguien-${i}`, ...como }));
const libre = () => ({ desde: 0 });
const al = (x: number, z: number, y = 1.6) => ({ x, y, z });

/** Alguien quieto que mira al norte, y quien juega plantado ahí. Cuenta cuántas veces voltea. */
function plantarse(
  atencion: Atencion,
  segundos: number,
  jugador: ReturnType<typeof al> | undefined,
  companero?: ReturnType<typeof al>,
) {
  let veces = 0;
  let mirando = 0;
  const turno = libre();
  for (let t = 0; t < segundos; t += CUADRO) {
    const antes = atencion.mirando;
    notar(atencion, t, CUADRO, OJOS, 0, jugador, companero, turno);
    if (atencion.mirando && !antes) veces++;
    if (atencion.mirando) mirando += CUADRO;
  }
  return { veces, mirando };
}

describe('voltear a mirar', () => {
  it('voltean algunos, no todos', () => {
    const voltean = gente(300).filter((uno) => plantarse(uno, 10, al(1, -1.5)).veces > 0).length;
    expect(voltean).toBeGreaterThan(300 * 0.2);
    expect(voltean).toBeLessThan(300 * 0.5);
  });

  it('miran un momento y descansan, aunque uno se quede ahí', () => {
    for (const uno of gente(80)) {
      const { veces, mirando } = plantarse(uno, 120, al(1, -1.5));
      expect(veces).toBeLessThanOrEqual(6);
      expect(mirando).toBeLessThan(6 * 2.4);
      if (veces > 0) expect(mirando / veces).toBeGreaterThan(1);
    }
  });

  it('nadie se fija de lejos ni en quien tiene a la espalda', () => {
    for (const uno of gente(80)) expect(plantarse(uno, 5, al(0, -7)).veces).toBe(0);
    for (const uno of gente(80)) expect(plantarse(uno, 5, al(0, 2)).veces).toBe(0);
    for (const uno of gente(80)) expect(plantarse(uno, 5, undefined).veces).toBe(0);
  });

  it('de cerca se fijan más que de lejos', () => {
    const cuantos = (metros: number) =>
      gente(300).filter((uno) => plantarse(uno, 5, al(0, -metros)).veces > 0).length;
    expect(cuantos(2)).toBeGreaterThan(cuantos(5) * 1.5);
  });

  it('no voltean todos al tiempo', () => {
    const todos = gente(60);
    const turno = libre();
    let alTiempo = 0;
    for (let t = 0; t < 40; t += CUADRO) {
      for (const uno of todos) notar(uno, t, CUADRO, OJOS, 0, al(1, -1.5), undefined, turno);
      alTiempo = Math.max(alTiempo, todos.filter(({ mirando }) => mirando).length);
    }
    expect(alTiempo).toBeGreaterThan(0);
    expect(alTiempo).toBeLessThanOrEqual(2);
  });

  it('quien va pendiente del celular voltea menos', () => {
    const cuantos = (distraido: boolean) =>
      gente(300, { ...ADULTO, distraido }).filter((uno) => plantarse(uno, 5, al(0, -2)).veces > 0)
        .length;
    expect(cuantos(true)).toBeLessThan(cuantos(false) * 0.7);
  });

  it('los niños miran al perro', () => {
    const perro = al(-1.5, -1.5, 0.45);
    for (const uno of gente(60, { altura: 1.15, distraido: false })) {
      notar(uno, 0, CUADRO, OJOS, 0, al(1.5, -1.5), perro, libre());
      if (!uno.mirando) continue;
      expect(uno.giro).toBeCloseTo(-Math.PI / 4);
      expect(uno.baja).toBeGreaterThan(0.3);
    }
  });

  it('sin perro miran a quien juega', () => {
    const miran = gente(60).filter((uno) => plantarse(uno, 0.3, al(1.5, -1.5)).veces > 0);
    expect(miran.length).toBeGreaterThan(0);
    for (const { giro } of miran) expect(giro).toBeCloseTo(Math.PI / 4);
  });

  it('la cabeza gira sin saltos ni pasa de lo que da el cuello', () => {
    for (const uno of gente(60)) {
      const turno = libre();
      let antes = 0;
      for (let t = 0; t < 8; t += CUADRO) {
        // Le pasa corriendo por el lado.
        notar(uno, t, CUADRO, OJOS, 0, al(1, -8 + t * 5.25), undefined, turno);
        const mirada = atender(0, uno.giro, uno);
        expect(Math.abs(mirada - antes)).toBeLessThan(0.3);
        expect(Math.abs(mirada)).toBeLessThanOrEqual(1.1);
        antes = mirada;
      }
      expect(atender(0.2, uno.giro, uno)).toBeCloseTo(0.2);
    }
  });

  it('al dejar de verlo vuelve a lo suyo', () => {
    const uno = gente(60).find((otro) => plantarse(otro, 0.6, al(0, -2)).veces > 0);
    if (!uno) throw new Error('Nadie volteó');
    desatender(uno, 1);
    expect(uno).toMatchObject({ mirando: false, parte: 0 });
    notar(uno, 2, CUADRO, OJOS, 0, al(0, -2), undefined, libre());
    expect(uno.mirando).toBe(false);
  });

  it('dos ciudades iguales miran igual', () => {
    const [unos, otros] = [gente(40), gente(40)];
    for (const lista of [unos, otros]) for (const uno of lista) plantarse(uno, 60, al(1, -2));
    expect(unos).toEqual(otros);
  });
});
