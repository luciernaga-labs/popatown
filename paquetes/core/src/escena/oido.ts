import type { Aves, EstadoDeAves } from '../animales/aves.ts';
import { posarCruce } from '../animales/cruce.ts';
import type { Animales } from '../animales/manada.ts';
import type { Superficie } from '../ciudad/contrato.ts';
import type { CarroOido, Oido } from '../sonido/oido.ts';
import { parteEn } from '../suelo/nivel.ts';
import type { Relieve } from '../suelo/relieve.ts';
import type { Calles } from '../transito/calles.ts';
import { dondeVa } from '../transito/carro.ts';
import type { GenteEnEscena } from './gente.ts';
import type { Paseo } from './paseo.ts';

interface Alrededor {
  readonly paseo: Omit<Paseo, 'seguir'>;
  readonly relieve: Pick<Relieve, 'partes'>;
  readonly aves: Aves;
  readonly animales: Animales;
  readonly calles?: Calles | undefined;
  readonly gente: Pick<GenteEnEscena, 'susto'>;
}

/** Junta en un solo dato lo que suena alrededor de quien juega. `bailando` son los segundos que lleva la gente. */
export function crearOido(
  { paseo, relieve, aves, animales, calles, gente }: Alrededor,
  bailando: () => number,
): () => Oido {
  const pisoEn = (): Superficie => {
    if (paseo.arriba) return 'piedra';
    const superficie = parteEn(relieve.partes, paseo.en)?.superficie;
    if (superficie === 'bordillo') return 'anden';
    return superficie === undefined || superficie === 'agua' || superficie === 'base'
      ? 'pasto'
      : superficie;
  };
  const carros = (): CarroOido[] => {
    const circulacion = paseo.circulacion?.ahora;
    if (!circulacion || !calles) return [];
    const { red, vehiculos } = calles;
    return circulacion.carros.flatMap(({ id, viaje, vehiculo, ruta, avance, marcha, espera }) => {
      if (espera > 0) return [];
      const { x, z } = dondeVa(red, ruta, avance, vehiculos[vehiculo]?.adelanta);
      return [{ clave: `${id}-${viaje}`, vehiculo, x, z, rapidez: marcha }];
    });
  };
  return () => {
    const { carro, montura, companero, tiempo } = paseo;
    const { x, z } = paseo.en;
    return {
      en: { x, z },
      mira: paseo.mira,
      hora: paseo.hora,
      piso: pisoEn(),
      va: carro ? 'carro' : montura ? 'monopatin' : 'pie',
      rapidez: carro?.rapidez ?? montura?.rapidez ?? 0,
      ...(carro && { vehiculo: carro.vehiculo }),
      partes: paseo.partes,
      ...(tiempo && { tiempo }),
      abiertos: paseo.abiertos,
      carros: carros(),
      aves: ubicarAves(aves, paseo.aves),
      palomas: animales.bandadas.flatMap(({ id, sitio }) => {
        const vuelo = paseo.animales[id]?.vuelo ?? 0;
        return sitio ? [{ id, x: sitio.centro.x, z: sitio.centro.z, vuelan: vuelo > 0 }] : [];
      }),
      ...(companero && {
        companero: {
          x: companero.x,
          z: companero.z,
          rapidez: companero.rapidez,
          subido: companero.subido === true,
        },
      }),
      ...(gente.susto && { susto: gente.susto }),
      bailando: bailando(),
    };
  };
}

/** Las posadas, en la parada de donde salieron; las que cruzan el cielo, donde va la primera. */
function ubicarAves({ cielo, posadas }: Aves, estados: EstadoDeAves): Oido['aves'] {
  return [
    ...posadas.flatMap(({ id, rutina: { paradas } }) => {
      const parada = paradas[(estados[id]?.numero ?? 0) % paradas.length];
      return (parada?.puestos ?? []).map(({ x, z }) => ({ id, x, z }));
    }),
    ...cielo.flatMap((cruzan) => {
      const estado = estados[cruzan.id];
      const [primera] = estado ? posarCruce(cruzan, estado) : [];
      return primera ? [{ id: cruzan.id, x: primera.x, z: primera.z }] : [];
    }),
  ];
}
