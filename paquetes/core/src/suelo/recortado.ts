import type { Ciudad, PisoRecortado } from '../ciudad/contrato.ts';
import type { Anillo } from '../malla/poligonos.ts';
import { escribirCifras, escribirPartidas, leerCifras, leerPartidas } from '../mapa/cifras.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { aspectoDe, NIVEL_CALZADA, type ParteDeSuelo, repartirSuelo, ubicar } from './repartir.ts';

/** En metros. Así, multiplicando, salen los mismos números que entrega el recorte de polígonos. */
const MILIMETRO = 0.001;

/** Reparte el piso y lo deja listo para guardar. Es lo lento: se hace una vez, antes de publicar. */
export function recortarPiso(ciudad: Ciudad, proyeccion: Proyeccion): PisoRecortado {
  const partes = repartirSuelo(ciudad, proyeccion);
  const puestos = new Map<string, number>();
  const anillos: number[] = [];
  const puntos: number[] = [];
  let [puesto, antesX, antesZ] = [0, 0, 0];
  for (const anillo of partes.flatMap(({ anillos }) => anillos)) {
    anillos.push(anillo.length);
    for (const punto of anillo) {
      const [x, z] = [enMilimetros(punto.x), enMilimetros(punto.z)];
      const clave = `${x},${z}`;
      const visto = puestos.get(clave);
      // Cero quiere decir "nueva": si un anillo empieza donde acabó el anterior, la punta se guarda otra vez.
      const yaEsta = visto === puesto ? undefined : visto;
      const suyo = yaEsta ?? puntos.length / 2;
      anillos.push(yaEsta === undefined ? 0 : suyo - puesto);
      if (yaEsta === undefined) {
        puestos.set(clave, suyo);
        puntos.push(x - antesX, z - antesZ);
        [antesX, antesZ] = [x, z];
      }
      puesto = suyo;
    }
  }
  return {
    partes: partes.map(({ de, anillos }) => [de, anillos.length]),
    anillos: escribirCifras(anillos),
    puntos: escribirPartidas(puntos),
  };
}

/** Las mismas partes que `repartirSuelo`, sin repartir nada. */
export function abrirPiso(
  piso: PisoRecortado,
  ciudad: Ciudad,
  proyeccion: Proyeccion,
): ParteDeSuelo[] {
  const anillos = leerAnillos(piso);
  let siguiente = 0;
  return piso.partes.map(([de, cuantos]) => {
    const suyos = { de, anillos: anillos.slice(siguiente, siguiente + cuantos) };
    siguiente += cuantos;
    const zona = typeof de === 'number' ? ciudad.suelos?.[de] : undefined;
    if (zona) return ubicar({ ...suyos, ...aspectoDe(zona) }, proyeccion);
    if (de === 'baldios' && ciudad.baldios) {
      return ubicar({ ...suyos, ...ciudad.baldios, nivel: 0 }, proyeccion);
    }
    if (typeof de === 'number' || de === 'baldios') {
      throw new Error(`El piso recortado es de otra ciudad o es viejo: pide la zona ${de}`);
    }
    return { ...suyos, superficie: de, nivel: de === 'calzada' ? NIVEL_CALZADA : 0 };
  });
}

const enMilimetros = (metros: number) => Math.round(metros / MILIMETRO);

function leerAnillos(piso: PisoRecortado): Anillo[] {
  const anillos = leerCifras(piso.anillos);
  const puntos = leerPartidas(piso.puntos);
  const leidos: Punto[] = [];
  let [x, z] = [0, 0];
  for (let i = 0; i < puntos.length; i += 2) {
    x += puntos[i] ?? 0;
    z += puntos[i + 1] ?? 0;
    leidos.push({ x: x * MILIMETRO, z: z * MILIMETRO });
  }
  const todos: Anillo[] = [];
  let [puesto, nuevos] = [0, 0];
  for (let i = 0; i < anillos.length; ) {
    const hasta = i + 1 + (anillos[i] ?? 0);
    const anillo: Punto[] = [];
    for (i++; i < hasta; i++) {
      const corre = anillos[i] ?? 0;
      puesto = corre === 0 ? nuevos++ : puesto + corre;
      const punto = leidos[puesto];
      if (punto) anillo.push(punto);
    }
    todos.push(anillo);
  }
  return todos;
}
