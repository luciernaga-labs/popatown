import type { Choques } from '../choques/choques.ts';
import { giroCorto, metrosEntre, rumboA } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Mirada } from './detras.ts';

/** La parte de la pantalla que nada tapa, de 0 a 1 desde arriba a la izquierda. */
export interface Libre {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

export interface Vista extends Punto, Mirada {
  readonly y: number;
}

/** Una vista, y cuánto se corre la imagen para que su centro quede en la parte libre, en partes de la pantalla. */
export interface VistaCorrida extends Vista {
  readonly corre: { readonly x: number; readonly y: number };
}

/** Metros que tienen que caber: de alto, con aire sobre la cabeza y bajo los pies, y de ancho. */
const CABE = { alto: 2.1, ancho: 1.1 };
/** Metros del piso a la mitad del cuerpo. */
const A_LA_MITAD = 0.86;
/** Metros con los que se busca un lado despejado, y los que tiene que ganar por cada radián que se aparte. */
const BUSCA = 3;
const CUESTA = 0.6;
const LADOS = 12;
const AL_MURO = 0.25;
const AL_PISO = 0.4;
/** Segundos que tarda en llegar. */
const TARDA = 0.6;

export interface Vitrina {
  /** Radianes: hacia dónde queda la cámara, y por eso la cara. Falta si no se está mostrando a nadie. */
  readonly cara: number | undefined;
  /** De 0, la cámara de siempre, a 1. */
  readonly parte: number;
  /** Empieza a mostrarlo, o cambia la parte libre. `cerca` es el lado desde el que mejor se vería. */
  abrir(en: Punto, libre: Libre, cerca: number): void;
  cerrar(): void;
  /** Pasan esos segundos. Dice si la cámara sigue en camino. */
  avanzar(segundos: number): boolean;
  /** Entre la vista de siempre y la de frente. `campo` son los grados de alto que abarca. */
  mirar(en: Punto, piso: number, normal: Vista, campo: number, aspecto: number): VistaCorrida;
}

/** Muestra a alguien de frente y entero, en la parte de la pantalla que una ventana deja libre. */
export function crearVitrina(
  { alcance }: Pick<Choques, 'alcance'>,
  alturaEn: (punto: Punto) => number,
): Vitrina {
  let libre: Libre | undefined;
  let cara = 0;
  let va = 0;
  /** La última parte libre: al cerrar todavía se ve mientras vuelve. */
  let deAntes: Libre = { x: 0, y: 0, ancho: 1, alto: 1 };
  const hacia = (en: Punto, rumbo: number, metros: number) => ({
    x: en.x + Math.sin(rumbo) * metros,
    z: en.z - Math.cos(rumbo) * metros,
  });
  const suave = () => va * va * (3 - 2 * va);
  return {
    get cara() {
      return libre || va > 0 ? cara : undefined;
    },
    get parte() {
      return suave();
    },
    abrir(en, nueva, cerca) {
      if (!libre) {
        let gana = Number.NEGATIVE_INFINITY;
        for (let i = 0; i < LADOS; i++) {
          const aparta = giroCorto((i / LADOS) * Math.PI * 2);
          const hay = alcance(en, hacia(en, cerca + aparta, BUSCA), AL_MURO);
          const vale = hay - Math.abs(aparta) * CUESTA;
          if (vale > gana) [cara, gana] = [cerca + aparta, vale];
        }
      }
      libre = nueva;
      deAntes = nueva;
    },
    cerrar() {
      libre = undefined;
    },
    avanzar(segundos) {
      const antes = va;
      va = Math.min(Math.max(va + (libre ? segundos : -segundos) / TARDA, 0), 1);
      return va !== antes;
    },
    mirar(en, piso, normal, campo, aspecto) {
      const { x, y, ancho, alto } = deAntes;
      const abarca = Math.tan((campo * Math.PI) / 360) * 2;
      const quiere = Math.max(CABE.alto / (alto * abarca), CABE.ancho / (ancho * abarca * aspecto));
      const metros = Math.min(quiere, alcance(en, hacia(en, cara, quiere), AL_MURO));
      const parte = suave();
      const entre = (a: number, b: number) => a + (b - a) * parte;
      const estaba = metrosEntre(en, normal);
      // Rodea el cuerpo: derecho, lo atravesaría.
      const lado = estaba > AL_MURO ? rumboA(en, normal) : cara;
      const rodea = giroCorto(cara - lado);
      const sitio = hacia(en, lado + rodea * parte, entre(estaba, metros));
      const voltea = rodea + giroCorto(cara + Math.PI - normal.rumbo - rodea);
      const suelo = alturaEn(hacia(en, cara, metros));
      return {
        ...sitio,
        y: entre(normal.y, Math.max(piso + A_LA_MITAD, suelo + AL_PISO)),
        rumbo: normal.rumbo + voltea * parte,
        inclinacion: entre(normal.inclinacion, 0),
        corre: { x: entre(0, x + ancho / 2 - 0.5), y: entre(0, y + alto / 2 - 0.5) },
      };
    },
  };
}
