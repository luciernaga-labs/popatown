import type { Punto, Suelo } from '@popatown/core';
import { circulo, pieza } from './baldosas.ts';
import type { EnLaCalle } from './pintura.ts';

/** El azul de las rampas de silla de ruedas, ya asoleado. */
export const AZUL = 0x3b7fa8;
const BLANCO = 0xc9cac4;

/** El dibujo de la silla de ruedas, de unos 80 cm. `poner` lleva de la derecha y arriba de la figura a la calle. */
export function sillaDeRuedas(
  id: string,
  en: (donde: EnLaCalle) => Punto,
  poner: (derecha: number, arriba: number) => EnLaCalle,
): Suelo[] {
  const arco = [0.27, 0.19].flatMap((radio, i) => {
    const puntas = Array.from({ length: 9 }, (_, k) => {
      const angulo = Math.PI * (0.65 + (k / 8) * 1.2);
      return poner(Math.cos(angulo) * radio, Math.sin(angulo) * radio - 0.1);
    });
    return i ? puntas.toReversed() : puntas;
  });
  const cuerpo = [
    poner(-0.09, 0.3),
    poner(0.01, 0.3),
    poner(0.01, 0.06),
    poner(0.22, 0.06),
    poner(0.3, -0.28),
    poner(0.21, -0.3),
    poner(0.14, -0.03),
    poner(-0.09, -0.03),
  ];
  const cabeza = circulo([0, 0], 0.075, 8).map(([x, z]) => poner(x - 0.04, z + 0.41));
  return [arco, cuerpo, cabeza].map((puntas, i) => pieza(`${id}-${i + 1}`, en, puntas, BLANCO));
}
