import type { Venta } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';

/** La línea completa por la que caminan quienes compran, para que los demás no pasen por ahí. */
export function vueltaDe({ vuelta, clientes }: Venta, proyeccion: Proyeccion) {
  const linea = vuelta.map(proyeccion.aMetros);
  return {
    linea: [...linea, ...linea.slice(0, 1)],
    descansos: clientes.map(({ descansa }) => proyeccion.aMetros(descansa)),
  };
}
