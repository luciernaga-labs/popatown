import type { Campana, Sonidos } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from './proyeccion.ts';

export type CampanaPuesta = Campana & { readonly punto: Punto };

/** Horas. Un cambio más grande no es el paso del tiempo: alguien movió el reloj. */
const SALTO_DE_HORA = 0.2;

export const ubicarCampanas = (
  { campanas = [] }: Sonidos = {},
  { aMetros }: Pick<Proyeccion, 'aMetros'>,
): CampanaPuesta[] => campanas.map((una) => ({ ...una, punto: aMetros(una.en) }));

/** Los toques que empiezan al pasar de una hora a la otra. Al entrar y al mover el reloj, ninguno. */
export function toquesEntre(
  campanas: readonly CampanaPuesta[],
  antes: number,
  hora: number,
): { readonly campana: CampanaPuesta; readonly toque: Campana['toques'][number] }[] {
  const paso = (hora - antes + 24) % 24;
  const sonada = Math.floor(hora);
  if (paso === 0 || paso >= SALTO_DE_HORA || sonada === Math.floor(antes)) return [];
  return campanas.flatMap((campana) =>
    campana.toques
      .filter(({ horas }) => horas.includes(sonada))
      .map((toque) => ({ campana, toque })),
  );
}
