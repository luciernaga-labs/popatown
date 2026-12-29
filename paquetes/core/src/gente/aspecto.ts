import { crearAzar } from '../azar/azar.ts';
import type { Gente } from '../ciudad/contrato.ts';
import type { Cuerpo } from './andar.ts';
import type { Persona } from './persona.ts';

export interface Aspecto extends Cuerpo {
  /** Cuánto se ensancha el cuerpo sin cambiar la altura: 1 es lo normal. */
  readonly grosor: number;
  readonly piel: number;
  readonly pelo: number;
  readonly arriba: number;
  readonly abajo: number;
  readonly peloLargo: boolean;
  readonly falda: boolean;
  readonly sombrero?: number;
}

/** Metros: desde más lejos no se nota que dos personas llevan la misma ropa. */
const CERCA = 6;
const INTENTOS = 24;

/** Escoge cuerpo y ropa para cada quien. Quienes pueden cruzarse no salen vestidos igual. */
export function vestir({ personajes, semilla }: Gente, personas: readonly Persona[]): Aspecto[] {
  const vestidas: { readonly persona: Persona; readonly aspecto: Aspecto }[] = [];
  for (const persona of personas) {
    const personaje = personajes[persona.personaje];
    if (!personaje) throw new Error(`No existe el personaje ${persona.personaje}`);
    const { altura, colores, sombrero, falda = false, peloLargo = false } = personaje;
    const entre = (uso: string, minimo: number, maximo: number) =>
      minimo + crearAzar(semilla, uso, persona.id)() * (maximo - minimo);
    const cuerpo = {
      altura: altura * entre('altura', 0.96, 1.04),
      grosor: entre('grosor', 0.92, 1.14),
      soltura: entre('soltura', 0.95, 1.05),
      braceo: entre('braceo', 0.88, 1.1),
      peloLargo,
      falda,
      ...(sombrero === undefined ? {} : { sombrero }),
    };
    const vecinas = vestidas.filter((otra) => puedenCruzarse(otra.persona, persona));
    const elegir = (intento: number): Aspecto => {
      const de = (uso: keyof typeof colores) => {
        const opciones = colores[uso];
        const azar = crearAzar(semilla, `${uso} ${intento}`, persona.id)();
        const color = opciones[Math.floor(azar * opciones.length)];
        if (color === undefined) throw new Error(`${persona.personaje} no tiene colores de ${uso}`);
        return color;
      };
      return {
        ...cuerpo,
        piel: de('piel'),
        pelo: de('pelo'),
        arriba: de('arriba'),
        abajo: de('abajo'),
      };
    };
    let aspecto = elegir(0);
    for (let i = 1; i < INTENTOS; i++) {
      if (!vecinas.some((otra) => mismaRopa(otra.aspecto, aspecto))) break;
      aspecto = elegir(i);
    }
    vestidas.push({ persona, aspecto });
  }
  return vestidas.map(({ aspecto }) => aspecto);
}

const mismaRopa = (a: Aspecto, b: Aspecto) => a.arriba === b.arriba && a.abajo === b.abajo;

/** Mira solo el centro y el alcance de cada quien: a veces dice que sí de más, nunca de menos. */
function puedenCruzarse({ recorrido: a }: Persona, { recorrido: b }: Persona): boolean {
  const [una, otra] = [abarcar(a), abarcar(b)];
  return Math.hypot(una.x - otra.x, una.z - otra.z) < una.radio + otra.radio + CERCA;
}

function abarcar(recorrido: Persona['recorrido']) {
  if (recorrido.tipo === 'sitio') return { x: recorrido.x, z: recorrido.z, radio: 0 };
  const { desde, hasta, largo } = recorrido;
  return { x: (desde.x + hasta.x) / 2, z: (desde.z + hasta.z) / 2, radio: largo / 2 };
}
