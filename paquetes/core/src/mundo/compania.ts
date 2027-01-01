import type { Calle } from '../animales/companero.ts';
import { type Bulto, lejosDelBulto } from '../mapa/bulto.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Circulacion } from '../transito/avanzar.ts';
import type { Calles } from '../transito/calles.ts';
import { bultosCerca, rodear } from '../transito/esquivar.ts';
import { metrosAlCarril, type Parqueado, parqueadosCerca } from '../transito/parqueados.ts';

/** Metros a los que se mira si un carro le estorba, y a los que se le busca puesto. */
const JUNTO = 3;
const ALREDEDOR = 14;

/** Los carros que andan y los parqueados, como le estorban a quien va con el jugador. */
export function verCalle(
  circulacion: Circulacion | undefined,
  parqueados: readonly Parqueado[],
  calles: Calles,
  centro: Punto,
): Calle {
  const carrosEn = (en: Punto, metros: number): Bulto[] => [
    ...(circulacion ? bultosCerca(circulacion, calles, en, metros) : []),
    ...parqueadosCerca(parqueados, calles.vehiculos, en, metros),
  ];
  // Se buscan solo si hacen falta: casi ningún paso los necesita.
  let cercanos: readonly Bulto[] | undefined;
  let junto: { readonly a: Punto; readonly carros: readonly Bulto[] } | undefined;
  return {
    rodear(desde, hacia, radio) {
      if (junto?.a !== desde) junto = { a: desde, carros: carrosEn(desde, JUNTO) };
      return rodear(desde, hacia, radio, junto.carros);
    },
    libre(en, margen) {
      cercanos ??= carrosEn(centro, ALREDEDOR);
      return cercanos.every((carro) => lejosDelBulto(en, carro) > margen);
    },
    alCarril: (en) => metrosAlCarril(calles.red, en),
  };
}
