import { cruz, sumar, type Vector } from '../malla/malla.ts';
import { CUERPO, doblar, type Hueso, type Par, type Postura, unir } from './andar.ts';

const ARRIBA: Vector = [0, 1, 0];

/** Un punto frente al hombro derecho, en partes de la altura. */
export interface FrenteAlHombro {
  readonly adelante: number;
  readonly abajo: number;
  readonly adentro: number;
}

export function delHombro(
  { tronco: { frente }, brazos: [, brazo] }: Postura,
  altura: number,
  { adelante, abajo, adentro }: FrenteAlHombro,
): Vector {
  const alFrente = sumar(brazo.origen, frente, adelante * altura);
  return sumar(sumar(alFrente, ARRIBA, -abajo * altura), cruz(frente, ARRIBA), -adentro * altura);
}

/** Lleva la mano derecha hacia ese punto, de 0 a 1, y dice dónde queda. Lo que sostiene va derecho hacia arriba. */
export function alzarMano(
  postura: Postura,
  altura: number,
  cuanto: number,
  punto: Vector,
): { readonly postura: Postura; readonly mano: Hueso } {
  const { frente } = postura.tronco;
  const [brazo, antebrazo] = [postura.brazos[1], postura.antebrazos[1]];
  const derecha = cruz(frente, ARRIBA);
  const hombro = brazo.origen;
  const colgando = sumar(antebrazo.origen, antebrazo.arriba, -CUERPO.antebrazo * altura);
  const hasta = acercar(colgando, punto, cuanto);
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

export const acercar = (a: Vector, b: Vector, parte: number): Vector =>
  sumar(a, sumar(b, a, -1), parte);

/** Pasa de una postura a otra parecida, como de dar el último paso a quedarse de pie. */
export function mezclarPosturas(a: Postura, b: Postura, parte: number): Postura {
  if (parte <= 0) return a;
  if (parte >= 1) return b;
  const hueso = (uno: Hueso, otro: Hueso): Hueso => ({
    origen: acercar(uno.origen, otro.origen, parte),
    arriba: unir([0, 0, 0], acercar(uno.arriba, otro.arriba, parte)),
    frente: unir([0, 0, 0], acercar(uno.frente, otro.frente, parte)),
  });
  const par = (unos: Par, otros: Par): Par => [hueso(unos[0], otros[0]), hueso(unos[1], otros[1])];
  return {
    sentada: b.sentada,
    tronco: hueso(a.tronco, b.tronco),
    cabeza: hueso(a.cabeza, b.cabeza),
    muslos: par(a.muslos, b.muslos),
    piernas: par(a.piernas, b.piernas),
    pies: par(a.pies, b.pies),
    brazos: par(a.brazos, b.brazos),
    antebrazos: par(a.antebrazos, b.antebrazos),
  };
}
