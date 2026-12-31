import { crearProyeccion, crearTerreno, type Punto, type Suelo } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { terreno } from '../terreno.ts';

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);
const { terrenoEn } = crearTerreno(terreno, crearProyeccion(ORIGEN));

/** Metros. Una punta en plena recta se borra al repartir el piso; corrida esto, se queda y no se nota. */
const CORRIDA = 0.004;
/** Metros entre dos miradas al buscar un cruce. */
const PASO = 0.1;

const alturaDe = (cota: NonNullable<Suelo['cota']>): ((en: Punto) => number) => {
  if (typeof cota === 'number') return () => cota;
  const [a, b] = [aMetros(cota.desde.en), aMetros(cota.hasta.en)];
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const sube = (cota.hasta.altura - cota.desde.altura) / (dx * dx + dz * dz);
  return ({ x, z }) => cota.desde.altura + ((x - a.x) * dx + (z - a.z) * dz) * sube;
};

/**
 * Le pone una punta a cada borde donde el piso cruza el terreno. Sin ella, el costado de ese pedazo va recto desde el
 * terreno de una punta hasta el piso de la otra, y asoma como una cuña por encima de lo que queda hundido.
 */
export function partirDondeCruza(suelo: Suelo): Suelo {
  const { cota, contorno } = suelo;
  if (cota === undefined) return suelo;
  const altura = alturaDe(cota);
  const sobra = (en: Punto) => altura(en) - terrenoEn(en);
  const puntas = contorno.map(aMetros);
  const lados = puntas.map((a, i) => [a, puntas[(i + 1) % puntas.length] ?? a] as const);
  // Hacia afuera, para montarse en el vecino y no dejar una rendija.
  const afuera = Math.sign(lados.reduce((suma, [a, b]) => suma + a.x * b.z - b.x * a.z, 0));
  return {
    ...suelo,
    contorno: lados.flatMap(([a, b], lado) => {
      const largo = Math.hypot(b.x - a.x, b.z - a.z);
      const pasos = Math.max(Math.ceil(largo / PASO), 1);
      const en = (parte: number, corrida = 0): Punto => ({
        x: a.x + (b.x - a.x) * parte + ((b.z - a.z) / largo) * corrida,
        z: a.z + (b.z - a.z) * parte - ((b.x - a.x) / largo) * corrida,
      });
      const cruces = Array.from({ length: pasos }, (_, i) => {
        const [antes, despues] = [sobra(en(i / pasos)), sobra(en((i + 1) / pasos))];
        if (antes * despues >= 0) return [];
        return [aCoordenada(en((i + antes / (antes - despues)) / pasos, CORRIDA * afuera))];
      }).flat();
      return [...contorno.slice(lado, lado + 1), ...cruces];
    }),
  };
}
