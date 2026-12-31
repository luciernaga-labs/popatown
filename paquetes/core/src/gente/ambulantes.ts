import { crearAzar } from '../azar/azar.ts';
import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { nivelEn } from '../suelo/nivel.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import type { Caminante } from './persona.ts';

/** Metros. Hasta dónde llega la punta del carrito mientras da la vuelta alrededor de quien lo empuja. */
export const GIRO_DE_CARRITO = 1.45;
/** Metros. */
export const ANCHO_DE_CARRITO = 0.8;
/** En metros por segundo: más despacio que quien camina con las manos libres. */
const VELOCIDAD = 0.85;

/** Quienes van y vienen empujando un carrito. Las rutas de los demás los rodean. */
export function sacarAmbulantes(
  { gente }: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): Caminante[] {
  if (!gente) return [];
  return (gente.ambulantes ?? []).map(({ id, personaje, modelo, desde: a, hasta: b, negocio }) => {
    const [desde, hasta] = [proyeccion.aMetros(a), proyeccion.aMetros(b)];
    const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
    return {
      id,
      personaje,
      recorrido: { tipo: 'ruta', desde, hasta, largo, nivel: nivelEn(suelo, desde) },
      velocidad: VELOCIDAD,
      fase: crearAzar(gente.semilla, 'fase', id)() * 2,
      empuja: modelo,
      ...(negocio === undefined ? {} : { negocio, atiende: true as const }),
    };
  });
}
