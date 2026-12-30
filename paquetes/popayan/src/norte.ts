import { type Ciudad, crearProyeccion, type Edificio, type Frente } from '@popatown/core';
import datos from '../datos/norte.json' with { type: 'json' };
import { ORIGEN } from './origen.ts';

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias } = datos as unknown as Required<Pick<Ciudad, 'edificios' | 'vias'>>;

/** Como están en OpenStreetMap, con su sentido. */
export const viasDelNorte = vias;

/** Las calles que se alcanzan a ver desde el puente. Las demás siguen hasta donde ya no hay casas. */
const A_LA_VISTA = new Set(['via-65583235', 'via-172717191', 'via-1007193215', 'via-1007549378']);

const { aMetros } = crearProyeccion(ORIGEN);
/** Metros desde la punta norte del puente. Más lejos, las ventanas no se distinguen. */
const SE_DISTINGUE = 110;
const FIN_DEL_PUENTE = { x: 149, z: -347 };
/** Metros de muro por ventana. */
const POR_VENTANA = 4.5;

/** Ventanas parejas por los cuatro lados. Son estimadas: de estas casas solo se sabe el contorno. */
function conVentanas(edificio: Edificio): Edificio {
  const puntos = edificio.contorno.map(aMetros);
  const cerca = puntos.some(
    ({ x, z }) => Math.hypot(x - FIN_DEL_PUENTE.x, z - FIN_DEL_PUENTE.z) < SE_DISTINGUE,
  );
  if (!cerca) return edificio;
  const [xs, zs] = [puntos.map(({ x }) => x), puntos.map(({ z }) => z)];
  const [ancho, fondo] = [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)];
  const frente = (mira: Frente['mira'], largo: number): Frente => {
    const piso = {
      vano: 'ventana',
      cantidad: Math.max(1, Math.round(largo / POR_VENTANA)),
    } as const;
    return { mira, pisos: Array.from({ length: edificio.pisos ?? 2 }, () => piso) };
  };
  return {
    ...edificio,
    fachada: {
      techo: 'teja',
      frentes: [
        frente('norte', ancho),
        frente('sur', ancho),
        frente('oriente', fondo),
        frente('occidente', fondo),
      ],
    },
  };
}

/** El barrio Bolívar, al otro lado del río Molino. Solo se ve de lejos: no se camina ni entran carros. */
export const norte = {
  edificios: edificios.map(conVentanas),
  vias: vias.filter(({ id }) => A_LA_VISTA.has(id)).map(({ transito: _, ...via }) => via),
};
