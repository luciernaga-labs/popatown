import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import type { ParteDelCuerpo } from './arcilla.ts';
import { crearModelos } from './piezas.ts';

/** Lo que aguanta la tarjeta por persona, sin contar la mancha. De cerca nunca hay más de 20 a la vez. */
const TOPE = { lejos: 780, cerca: 4200 } as const;
/** Lo más pesado que alguien puede llevar puesto. */
const PUESTAS = [
  'corto',
  'largo',
  'gorra',
  'gafas',
  'barba',
  'morral',
  'saco',
  'puno',
  'descubierta',
];

const modelos = crearModelos();
const partesDe = (nivel: keyof typeof TOPE) => Object.entries(modelos[nivel].partes);

test.each(['lejos', 'cerca'] as const)('de %s, nadie pasa de su tope de triángulos', (nivel) => {
  const { partes, piezas } = modelos[nivel];
  const total = piezas.reduce((suma, { parte, par, huesos: _, ...resto }) => {
    const suya: ParteDelCuerpo | undefined = partes[parte];
    if (!suya) throw new Error(`Falta ${parte}`);
    return suma + suya.triangulos(resto.opciones ? PUESTAS : []) * (par ? 2 : 1);
  }, 0);
  expect(total).toBeLessThanOrEqual(TOPE[nivel]);
});

test.each(['lejos', 'cerca'] as const)('de %s, todo lo que se pinta tiene luz', (nivel) => {
  for (const [nombre, { malla }] of partesDe(nivel)) {
    const puntos = malla.getAttribute('position');
    const luces = malla.getAttribute('normal');
    const esquinas = Array.from(malla.getIndex()?.array ?? []);
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    for (let i = 0; i < esquinas.length; i += 3) {
      const trio = esquinas.slice(i, i + 3);
      for (const [n, punto] of [a, b, c].entries()) punto.fromBufferAttribute(puntos, trio[n] ?? 0);
      for (const punto of [a, b, c]) expect(punto.length(), nombre).toBeLessThan(1.5);
      // En las puntas de un ojo o de una boca hay triángulos sin área: no se pintan.
      if (b.sub(a).cross(c.sub(a)).length() < 1e-9) continue;
      for (const n of trio) {
        const luz = Math.hypot(luces.getX(n), luces.getY(n), luces.getZ(n));
        expect(luz, `${nombre}, punto ${n}`).toBeGreaterThan(0.9);
      }
    }
  }
});

test('el hombro nace dentro del tronco: el brazo nunca queda suelto', () => {
  const { tronco, brazo } = modelos.cerca.partes;
  if (!tronco || !brazo) throw new Error('Faltan partes');
  const anchoEn = (malla: ParteDelCuerpo['malla'], desde: number, hasta: number) => {
    const puntos = malla.getAttribute('position');
    return Math.max(
      ...Array.from({ length: puntos.count }, (_, i) =>
        puntos.getY(i) > desde && puntos.getY(i) < hasta ? puntos.getX(i) : 0,
      ),
    );
  };
  // El hueso del brazo está a 0,107 del centro.
  expect(anchoEn(tronco.malla, 0.28, 0.3)).toBeGreaterThan(0.107 - anchoEn(brazo.malla, -0.05, 0));
});
