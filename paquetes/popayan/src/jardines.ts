import { type Azar, crearAzar, crearProyeccion, type Objeto, rodea } from '@popatown/core';
import { arboles } from './arboles/parque-caldas.ts';
import { objetos } from './objetos/parque-caldas.ts';
import { ORIGEN } from './origen.ts';
import { jardineras } from './suelo/parque-caldas.ts';

/**
 * Azaleas sueltas y matas bajas de hoja rayada. Un video del 31-12-2026 muestra las azaleas por el borde
 * occidental, las matas contra el bordillo y una palma joven en la punta noroccidental. Cuántas son, su
 * sitio exacto y lo que va en las otras jardineras es estimado.
 */

type Metros = { readonly x: number; readonly z: number };

/** Metros entre el borde del césped y el centro de la mata. */
const ADENTRO = 0.6;
/** Las dos del borde occidental: llevan azaleas de punta a punta. */
const DEL_VIDEO: readonly string[] = ['parque-zona-verde-4', 'parque-zona-verde-13'];
/** Metros libres en la punta norte, donde están la palma y el farol. */
const DESPEJE = 5;
/** Parte de los lados largos que lleva azaleas en las demás. */
const CON_AZALEAS = 0.4;
const LADO_LARGO = 8;
/** Una mata de hoja larga por cada tantos metros cuadrados. */
const CESPED_POR_MATA = 28;
const AZALEAS = ['azalea', 'azalea-blanca', 'azalea', 'azalea-lila'] as const;
const PALMA: Metros = { x: -23.1, z: -40.5 };

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);
const estorbos = [
  ...arboles.map(({ en, radioTronco }) => ({ ...aMetros(en), radio: radioTronco * 1.45 })),
  ...objetos.map(({ en }) => ({ ...aMetros(en), radio: 0.4 })),
  { ...PALMA, radio: 0.4 },
];
const lejania = (a: Metros, b: Metros) => Math.hypot(a.x - b.x, a.z - b.z);
const libre = (punto: Metros, holgura: number) =>
  estorbos.every((estorbo) => lejania(punto, estorbo) > estorbo.radio + holgura);

const ladosDe = (contorno: readonly Metros[]) =>
  contorno.map((a, i) => {
    const b = contorno[(i + 1) % contorno.length] ?? a;
    const largo = lejania(a, b);
    return { a, largo, hacia: { x: (b.x - a.x) / largo, z: (b.z - a.z) / largo } };
  });

/** Una detrás de otra junto al borde, a distancias desiguales, desde y hasta esos metros del lado. */
function alBorde(
  contorno: readonly Metros[],
  { a, hacia, largo }: ReturnType<typeof ladosDe>[number],
  tramo: { readonly desde: number; readonly hasta: number },
  paso: () => number,
): Metros[] {
  // El lado de adentro depende de cómo gire el contorno.
  const centro = { x: a.x + (hacia.x * largo) / 2, z: a.z + (hacia.z * largo) / 2 };
  const mano = rodea(contorno, { x: centro.x - hacia.z * 0.1, z: centro.z + hacia.x * 0.1 })
    ? ADENTRO
    : -ADENTRO;
  const puntos: Metros[] = [];
  for (let avance = tramo.desde; avance < tramo.hasta; avance += paso()) {
    puntos.push({
      x: a.x + hacia.x * avance - hacia.z * mano,
      z: a.z + hacia.z * avance + hacia.x * mano,
    });
  }
  return puntos;
}

function ponerBordes(id: string, contorno: readonly Metros[], azar: Azar): Objeto[] {
  const lados = ladosDe(contorno);
  const masLargo = Math.max(...lados.map(({ largo }) => largo));
  const delVideo = DEL_VIDEO.includes(id);
  return lados.flatMap((lado, cual) => {
    const { largo } = lado;
    if (largo < LADO_LARGO) return [];
    // Las del borde son angostas: solo cabe una fila, la de la calle.
    if (delVideo && largo < masLargo) return [];
    if (!delVideo && azar() > CON_AZALEAS) {
      return alBorde(
        contorno,
        lado,
        { desde: 1 + azar(), hasta: largo - 1 },
        () => 1.6 + azar() * 3.4,
      )
        .filter((punto) => libre(punto, 0.3))
        .map((punto, i) => ({
          id: `mata-rayada-${id}-${cual}-${i}`,
          modelo: 'mata-rayada',
          en: aCoordenada(punto),
          giro: azar() * 360,
          escala: 0.8 + azar() * 0.5,
        }));
    }
    const mide = 4 + azar() * 4;
    const desde = 1 + azar() * (largo - 2 - Math.min(mide, largo - 2));
    const tramo = delVideo
      ? { desde: DESPEJE, hasta: largo - 1 }
      : { desde, hasta: Math.min(desde + mide, largo - 1) };
    // De vez en cuando falta una.
    return alBorde(contorno, lado, tramo, () => 1 + azar() * 0.5 + (azar() < 0.18 ? 1.3 : 0))
      .filter((punto) => libre(punto, 0.5))
      .map((punto, i) => ({
        id: `azalea-${id}-${cual}-${i}`,
        modelo: AZALEAS[Math.floor(azar() * AZALEAS.length)] ?? AZALEAS[0],
        en: aCoordenada(punto),
        giro: azar() * 360,
        escala: 0.65 + azar() * 0.5,
      }));
  });
}

function ponerMatas(id: string, contorno: readonly Metros[], azar: Azar): Objeto[] {
  const [xs, zs] = [contorno.map(({ x }) => x), contorno.map(({ z }) => z)];
  const [oeste, norte] = [Math.min(...xs), Math.min(...zs)];
  const [ancho, fondo] = [Math.max(...xs) - oeste, Math.max(...zs) - norte];
  // Se tira sobre el rectángulo que encierra la jardinera; lo que cae por fuera se descarta.
  return Array.from({ length: Math.round((ancho * fondo) / CESPED_POR_MATA) }, (_, i) => ({
    i,
    punto: { x: oeste + azar() * ancho, z: norte + azar() * fondo },
    giro: azar() * 360,
  }))
    .filter(
      ({ punto }) =>
        libre(punto, 0.5) &&
        [0, 1, 2, 3].every((cuarto) =>
          rodea(contorno, {
            x: punto.x + Math.cos((cuarto * Math.PI) / 2) * ADENTRO,
            z: punto.z + Math.sin((cuarto * Math.PI) / 2) * ADENTRO,
          }),
        ),
    )
    .map(({ i, punto, giro }) => ({
      id: `mata-${id}-${i}`,
      modelo: 'mata',
      en: aCoordenada(punto),
      giro,
    }));
}

export const objetosDeJardin: readonly Objeto[] = [
  { id: 'palma-joven-1', modelo: 'palma-joven', en: aCoordenada(PALMA), giro: 30 },
  ...jardineras.flatMap(({ id, contorno }) => {
    const puntos = contorno.map(aMetros);
    return [
      ...ponerBordes(id, puntos, crearAzar(1, 'azaleas', id)),
      ...ponerMatas(id, puntos, crearAzar(1, 'matas', id)),
    ];
  }),
];
