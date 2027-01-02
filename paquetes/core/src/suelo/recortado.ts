import type { Ciudad, PisoRecortado } from '../ciudad/contrato.ts';
import type { Anillo } from '../malla/poligonos.ts';
import { escribirCifras, escribirPartidas, leerCifras, leerPartidas } from '../mapa/cifras.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import {
  ANCHO_ANDEN,
  ANCHO_BORDILLO,
  aspectoDe,
  NIVEL_CALZADA,
  type ParteDeSuelo,
  ubicar,
} from './parte.ts';
import { repartirSuelo } from './repartir.ts';

/** En metros. Así, multiplicando, salen los mismos números que entrega el recorte de polígonos. */
const MILIMETRO = 0.001;
/** Milímetros. Una punta que queda así de cerca de una conocida se guarda como ella y lo que le falta. */
const CERCA = 3;
/** Milímetros de lado. Para buscar las conocidas que hay cerca sin repasarlas todas. */
const CASILLA = 20;

/** Reparte el piso y lo deja listo para guardar. Es lo lento: se hace una vez, antes de publicar. */
export function recortarPiso(ciudad: Ciudad, proyeccion: Proyeccion): PisoRecortado {
  const partes = repartirSuelo(ciudad, proyeccion);
  const conocidas = crearBuscador(puntasDe(ciudad, proyeccion));
  const puestos = new Map<string, number>();
  const anillos: number[] = [];
  const nuevas: number[] = [];
  const ajustes: number[] = [];
  const puntos: number[] = [];
  let [puesto, ultima, antesX, antesZ] = [0, 0, 0, 0];
  for (const [i, parte] of partes.entries()) {
    if (parte.de === 'bordillo') conocidas.sumar(orillasDe(partes.slice(0, i)));
    for (const anillo of parte.anillos) {
      anillos.push(anillo.length);
      for (const punto of anillo) {
        const [x, z] = [enMilimetros(punto.x), enMilimetros(punto.z)];
        const clave = `${x},${z}`;
        const visto = puestos.get(clave);
        // Cero quiere decir "nueva": si un anillo empieza donde acabó el anterior, la punta se guarda otra vez.
        const yaEsta = visto === puesto ? undefined : visto;
        const suyo = yaEsta ?? nuevas.length;
        anillos.push(yaEsta === undefined ? 0 : suyo - puesto);
        puesto = suyo;
        if (yaEsta !== undefined) continue;
        puestos.set(clave, suyo);
        const cual = conocidas.buscar({ x, z }, ultima);
        nuevas.push(cual ? cual.puesto - ultima : 0);
        if (cual) {
          ajustes.push(x - cual.en.x, z - cual.en.z);
          ultima = cual.puesto;
        } else {
          puntos.push(x - antesX, z - antesZ);
        }
        [antesX, antesZ] = [x, z];
      }
    }
  }
  return {
    partes: partes.map(({ de, anillos }) => [de, anillos.length]),
    anillos: escribirCifras(anillos),
    nuevas: escribirCifras(nuevas),
    ajustes: escribirCifras(ajustes),
    puntos: escribirPartidas(puntos),
  };
}

/** Las mismas partes que `repartirSuelo`, sin repartir nada. */
export function abrirPiso(
  piso: PisoRecortado,
  ciudad: Ciudad,
  proyeccion: Proyeccion,
): ParteDeSuelo[] {
  const leerAnillo = crearLector(piso);
  const conocidas = puntasDe(ciudad, proyeccion);
  const partes: ParteDeSuelo[] = [];
  for (const [de, cuantos] of piso.partes) {
    const zona = typeof de === 'number' ? ciudad.suelos?.[de] : undefined;
    const lote = de === 'baldios' ? ciudad.baldios : undefined;
    if (!zona && !lote && (typeof de === 'number' || de === 'baldios')) {
      throw new Error(`El piso recortado es de otra ciudad o es viejo: pide la zona ${de}`);
    }
    if (de === 'bordillo') conocidas.push(...orillasDe(partes));
    const suyos = { de, anillos: Array.from({ length: cuantos }, () => leerAnillo(conocidas)) };
    if (zona) partes.push(ubicar({ ...suyos, ...aspectoDe(zona) }, proyeccion));
    else if (lote) partes.push(ubicar({ ...suyos, ...lote, nivel: 0 }, proyeccion));
    else if (typeof de !== 'number' && de !== 'baldios') {
      partes.push({ ...suyos, superficie: de, nivel: de === 'calzada' ? NIVEL_CALZADA : 0 });
    }
  }
  return partes;
}

const enMilimetros = (metros: number) => Math.round(metros / MILIMETRO);
const aMilimetros = ({ x, z }: Punto): Punto => ({ x: enMilimetros(x), z: enMilimetros(z) });

/**
 * Las puntas que ya trae la ciudad, en milímetros. Un tercio de las del piso son de una de sus zonas o casas: con decir
 * cuál, ocupan la quinta parte.
 */
function puntasDe({ suelos = [], edificios }: Ciudad, { aMetros }: Proyeccion): Punto[] {
  return [
    ...suelos.flatMap(({ contorno, huecos = [] }) => [contorno, ...huecos].flat()),
    ...edificios.flatMap(({ contorno }) => contorno),
  ].map((punta) => aMilimetros(aMetros(punta)));
}

/** Por dónde van el bordillo y el andén: las puntas de lo hundido, corridas hacia afuera. En milímetros. */
function orillasDe(partes: readonly ParteDeSuelo[]): Punto[] {
  const hondos = partes.filter(({ nivel }) => nivel < 0).flatMap(({ anillos }) => anillos);
  return [ANCHO_BORDILLO, ANCHO_BORDILLO + ANCHO_ANDEN].flatMap((metros) =>
    hondos.flatMap((anillo) => correr(anillo, metros).map(aMilimetros)),
  );
}

/** Corre cada lado hacia afuera y deja las esquinas en punta. Basta acercarse: lo que falte va en `ajustes`. */
const correr = (anillo: Anillo, metros: number): Anillo =>
  anillo.map((b, i) => {
    const [a, c] = [anillo.at(i - 1) ?? b, anillo[(i + 1) % anillo.length] ?? b];
    const [u, v] = [rumboDe(a, b), rumboDe(b, c)];
    const sale = metros / (1 + u.x * v.x + u.z * v.z);
    return { x: b.x + (u.z + v.z) * sale, z: b.z - (u.x + v.x) * sale };
  });

function rumboDe(a: Punto, b: Punto): Punto {
  const [x, z] = [b.x - a.x, b.z - a.z];
  // Sin `Math.hypot`: no todos los navegadores lo redondean igual.
  const largo = Math.sqrt(x * x + z * z);
  return { x: x / largo, z: z / largo };
}

/** Busca entre las puntas conocidas, al recortar. */
function crearBuscador(iniciales: readonly Punto[]) {
  const puntas: Punto[] = [];
  const casillas = new Map<string, number[]>();
  const casillaDe = ({ x, z }: Punto, i = 0, j = 0) =>
    `${Math.round(x / CASILLA) + i},${Math.round(z / CASILLA) + j}`;
  const sumar = (nuevas: readonly Punto[]) => {
    for (const punta of nuevas) {
      const casilla = casillaDe(punta);
      const suya = casillas.get(casilla) ?? [];
      casillas.set(casilla, suya);
      suya.push(puntas.push(punta) - 1);
    }
  };
  sumar(iniciales);
  return {
    sumar,
    /** La más cercana. Si empatan, la que siga más de cerca a la última que se usó: así el número es corto. */
    buscar(en: Punto, ultima: number) {
      const cerca = [-1, 0, 1].flatMap((i) =>
        [-1, 0, 1].flatMap((j) => casillas.get(casillaDe(en, i, j)) ?? []),
      );
      return cerca
        .flatMap((puesto) => {
          const punta = puntas[puesto];
          // El cero dice que no es ninguna: la misma dos veces seguidas no se puede escribir.
          if (!punta || puesto === ultima) return [];
          const falta = Math.max(Math.abs(punta.x - en.x), Math.abs(punta.z - en.z));
          return falta > CERCA ? [] : [{ puesto, en: punta, falta }];
        })
        .sort(
          (a, b) => a.falta - b.falta || Math.abs(a.puesto - ultima) - Math.abs(b.puesto - ultima),
        )[0];
    },
  };
}

/** Lee los anillos uno por uno. Mientras tanto pueden ir apareciendo más puntas conocidas. */
function crearLector(piso: PisoRecortado) {
  const anillos = leerCifras(piso.anillos);
  const nuevas = leerCifras(piso.nuevas);
  const ajustes = leerCifras(piso.ajustes);
  const puntos = leerPartidas(piso.puntos);
  const leidos: Punto[] = [];
  let [siguiente, puesto, ultima, ajuste, suelto, x, z] = [0, 0, 0, 0, 0, 0, 0];
  const leerNueva = (conocidas: readonly Punto[]) => {
    const corre = nuevas[leidos.length] ?? 0;
    if (corre === 0) {
      x += puntos[suelto++] ?? 0;
      z += puntos[suelto++] ?? 0;
    } else {
      ultima += corre;
      const punta = conocidas[ultima];
      if (!punta) throw new Error('El piso recortado es de otra ciudad o es viejo');
      x = punta.x + (ajustes[ajuste++] ?? 0);
      z = punta.z + (ajustes[ajuste++] ?? 0);
    }
    return leidos.push({ x: x * MILIMETRO, z: z * MILIMETRO }) - 1;
  };
  return (conocidas: readonly Punto[]): Anillo => {
    const largo = anillos[siguiente++] ?? 0;
    return Array.from({ length: largo }, () => {
      const corre = anillos[siguiente++] ?? 0;
      puesto = corre === 0 ? leerNueva(conocidas) : puesto + corre;
      const punto = leidos[puesto];
      if (!punto) throw new Error('El piso recortado está dañado');
      return punto;
    });
  };
}
