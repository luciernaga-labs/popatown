import type { Material } from 'three';
import type { Venta } from '../ciudad/contrato.ts';
import { armarParte, aro, envolver, escogerOpciones, pintar } from './arcilla.ts';
import { type Copia, crearCopia, crearCopias } from './copias.ts';

/** Metros: un vaso pequeño, agarrado por la mitad. */
const ALTO = { abajo: -0.045, arriba: 0.05 };
const RADIO = { abajo: 0.026, arriba: 0.038 };
const LADOS = 8;
/** Metros que sale el hielo por encima del borde. */
const COPETE = 0.05;

/** Los vasos que la gente lleva en la mano, en un solo dibujo. */
export function crearVasos(cupo: number, material: Material) {
  const vaso = envolver([aro(ALTO.abajo, RADIO.abajo), aro(ALTO.arriba, RADIO.arriba)], {
    lados: LADOS,
    cierraAbajo: true,
  });
  const raso = envolver([aro(ALTO.arriba - 0.014, 0.034), aro(ALTO.arriba - 0.012, 0.034)], {
    lados: LADOS,
    cierraArriba: true,
  });
  const colmado = envolver(
    [
      aro(ALTO.arriba - 0.005, 0.036),
      aro(ALTO.arriba + COPETE * 0.45, 0.035),
      aro(ALTO.arriba + COPETE * 0.85, 0.02),
      aro(ALTO.arriba + COPETE, 0.002),
    ],
    { lados: LADOS },
  );
  const parte = armarParte(pintar(vaso, 'primero'), {
    raso: pintar(raso, 'segundo'),
    colmado: pintar(colmado, 'segundo'),
  });
  return {
    copias: crearCopias(parte.malla, material, { cupo, conRasgos: true }),
    /** El de un cliente, con el sabor que le toca. */
    servir({ lleva: { forma, vaso: color, contenido } }: Venta, cual: number): Copia {
      const sabor = contenido[cual % contenido.length] ?? color;
      return crearCopia(1, [color, sabor, color], [escogerOpciones(parte, [forma]), 0, 0]);
    },
  };
}
