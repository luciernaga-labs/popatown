import { crearAzar } from '../azar/azar.ts';
import { cruz, sumar, type Vector } from '../malla/malla.ts';
import { CUERPO, doblar, type Hueso, type Postura, unir } from './andar.ts';
import type { Caminante } from './persona.ts';
import type { Ocupante } from './sitio.ts';

export interface Sombrilla {
  /** Con cuánta lluvia la abre, de 0 a 1. */
  readonly desde: number;
  readonly color: number;
}

/** Qué parte de quienes caminan lleva una. Los demás se mojan. Es estimado. */
const LLEVAN = 0.6;
/** Con la primera llovizna la abren unos, y los demás esperan a que apriete. */
const ESPERAN = 0.3;
/** Cuánta lluvia más hace falta para que quede abierta del todo: así no aparece de golpe. */
const SE_ABRE = 0.06;
/** La mayoría son negras o azules oscuras. */
const COLORES = [0x24262b, 0x24262b, 0x24262b, 0x2b3a5c, 0x2b3a5c, 0x8c2f36, 0x3e6b57, 0xc9b24a];

/** La que lleva alguien, si lleva. Quien empuja un carrito tiene las dos manos ocupadas. */
export function llevaSombrilla(
  persona: Caminante | Ocupante,
  semilla: number,
): Sombrilla | undefined {
  if (!('velocidad' in persona) || persona.empuja !== undefined) return undefined;
  const azar = crearAzar(semilla, 'sombrilla', persona.id);
  if (azar() >= LLEVAN) return undefined;
  const desde = 0.02 + azar() * ESPERAN;
  return { desde, color: COLORES[Math.floor(azar() * COLORES.length)] ?? 0x24262b };
}

/** De 0, cerrada y sin dibujarse, a 1. */
export const cuantoAbre = ({ desde }: Sombrilla, lluvia: number): number =>
  Math.min(Math.max((lluvia - desde) / SE_ABRE, 0), 1);

/** Dónde va la mano desde el hombro derecho, en partes de la altura. */
const MANO = { adelante: 0.19, abajo: 0.1, adentro: 0.05 };
const ARRIBA: Vector = [0, 1, 0];

/** Sube la mano derecha para sostenerla, y dice dónde queda. El mango sale de la mano, derecho hacia arriba. */
export function sostener(
  postura: Postura,
  altura: number,
  abre: number,
): { readonly postura: Postura; readonly mano: Hueso } {
  const { frente } = postura.tronco;
  const [brazo, antebrazo] = [postura.brazos[1], postura.antebrazos[1]];
  const derecha = cruz(frente, ARRIBA);
  const hombro = brazo.origen;
  const colgando = sumar(antebrazo.origen, antebrazo.arriba, -CUERPO.antebrazo * altura);
  const alzada = sumar(
    sumar(sumar(hombro, frente, MANO.adelante * altura), ARRIBA, -MANO.abajo * altura),
    derecha,
    -MANO.adentro * altura,
  );
  const hasta = sumar(colgando, sumar(alzada, colgando, -1), abre);
  const { medio, fin } = doblar(
    hombro,
    hasta,
    sumar([0, -1, 0], derecha, 0.4),
    CUERPO.brazo * altura,
    CUERPO.antebrazo * altura,
  );
  const [arribaDelBrazo, arribaDelOtro] = [unir(medio, hombro), unir(fin, medio)];
  return {
    postura: {
      ...postura,
      brazos: [
        postura.brazos[0],
        { origen: hombro, arriba: arribaDelBrazo, frente: cruz(arribaDelBrazo, derecha) },
      ],
      antebrazos: [
        postura.antebrazos[0],
        { origen: medio, arriba: arribaDelOtro, frente: cruz(arribaDelOtro, derecha) },
      ],
    },
    mano: { origen: fin, arriba: ARRIBA, frente },
  };
}
